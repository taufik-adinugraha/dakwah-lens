import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { DRAW_HEADER } from "@/lib/ready-page";
import { clearCache } from "@/lib/stale-while-revalidate";
import { GET } from "./route";

// The page server itself, played by a small one: it notes who asks and answers with a page that
// says whose cookie it saw.

let server: Server;
let asked: IncomingMessage[] = [];
let respond: (req: IncomingMessage, res: ServerResponse) => void;

const page = (req: IncomingMessage, res: ServerResponse) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.setHeader("set-cookie", "authjs.session-token=somebody");
  res.end(`<h1>nomor ${asked.length}, cookie: ${req.headers.cookie ?? "none"}</h1>`);
};

beforeAll(async () => {
  server = createServer((req, res) => {
    asked.push(req);
    respond(req, res);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  vi.stubEnv("PORT", String((server.address() as AddressInfo).port));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  server.close();
});
beforeEach(() => {
  asked = [];
  respond = page;
  clearCache();
});

const open = (path: string, headers: Record<string, string> = {}) =>
  GET(new Request(`https://dakwah-lens.id/api/ready-page${path}`, { headers }), {
    params: Promise.resolve({ path: path.split("/").slice(1) }),
  });

describe("a page kept ready", () => {
  it("is drawn once, without anybody's cookies, and gives nobody a cookie", async () => {
    const [a, b] = await Promise.all([
      open("/id/briefings", { cookie: "authjs.session-token=secret; dl_flash=Halo" }),
      open("/id/briefings"),
    ]);
    const c = await open("/id/briefings");
    expect(asked).toHaveLength(1);
    expect(asked[0].headers.cookie).toBeUndefined();
    expect(asked[0].headers[DRAW_HEADER]).toBe("1");
    for (const r of [a, b, c]) {
      expect(r.headers.get("set-cookie")).toBeNull();
      expect(r.headers.get("cache-control")).toBe("private, no-cache");
      expect(await r.text()).toBe("<h1>nomor 1, cookie: none</h1>");
    }
  });

  // Next compresses the answer. A body that is compressed here goes out compressed twice (2 January 2027).
  it("goes out plain also to a browser that reads gzip, and not at all when it has it", async () => {
    const plain = await open("/id", { "accept-encoding": "gzip, br" });
    expect(plain.headers.get("content-encoding")).toBeNull();
    expect(await plain.text()).toBe("<h1>nomor 1, cookie: none</h1>");
    const again = await open("/id", { "if-none-match": plain.headers.get("etag")! });
    expect(again.status).toBe(304);
    expect(await again.text()).toBe("");
  });

  it("does not keep a page that was not found or failed halfway, but shows it", async () => {
    respond = (_req, res) => res.end('<!--$!--><template data-dgst="NEXT_HTTP_ERROR_FALLBACK;404"></template>');
    expect((await open("/id/doa/tidak-ada")).status).toBe(200);
    respond = (_req, res) => res.writeHead(404).end("tidak ditemukan");
    expect((await open("/id/doa/tidak-ada")).status).toBe(404);
    respond = page;
    expect(await (await open("/id/doa/tidak-ada")).text()).toContain("nomor 3");
  });

  it("lets the visitor have a page of his own when the drawing breaks", async () => {
    respond = (_req, res) => res.writeHead(500).end("kaput");
    const r = await open("/id/radar");
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("/id/radar?fresh=1");
  });

  it("draws no page outside the list", async () => {
    expect((await open("/id/admin/users")).status).toBe(404);
    expect(asked).toHaveLength(0);
  });
});
