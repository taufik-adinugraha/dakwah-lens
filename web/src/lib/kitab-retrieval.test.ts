import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo } from "node:net";

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// A stand-in for Qdrant on a local port, so the real client is used, errors included.
const POINTS: Record<string, Array<Record<string, unknown>>> = {
  bukhari: [{ citation_en: "Sahih al-Bukhari 1469", hadithnumber: 1469, ar: "نص", en: "Give" }],
  muslim: [
    { citation_en: "Sahih Muslim 2564b", hadithnumber: 6220, ar: "ب", en: "b" },
    { citation_en: "Sahih Muslim 2564a", hadithnumber: 6219, ar: "ا", en: "a", id: "Janganlah saling mendengki", citation_id: "Sahih Muslim 2564a" },
    // The old running number of another hadith: a lookup by `hadithnumber` would bring this one.
    { citation_en: "Sahih Muslim 1067c", hadithnumber: 2564, ar: "غيره", en: "another" },
  ],
  quran: [
    { surah: 2, ayah: 283, arabic: "٢٨٣", id: "ayat 283", citation_id: "QS. Al-Baqara: 283" },
    { surah: 2, ayah: 282, arabic: "٢٨٢", id: "ayat 282", citation_id: "QS. Al-Baqara: 282" },
  ],
};
let down = new Set<string>();
const paid = vi.hoisted(() => ({ calls: 0, fail: false }));

type Must = { key: string; match?: { value?: unknown; any?: unknown[] }; range?: { gte: number; lte: number } };
const fits = (p: Record<string, unknown>, must: Must[]) =>
  must.every(({ key, match, range }) => {
    const v = p[key];
    if (range) return Number(v) >= range.gte && Number(v) <= range.lte;
    return match?.any ? match.any.includes(v) : v === match?.value;
  });

const server = createServer(async (req: IncomingMessage, res) => {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  const name = /^\/collections\/([^/]+)/.exec(req.url ?? "")?.[1] ?? "";
  const send = (status: number, body: unknown) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (down.has(name) || down.has("*")) return send(500, { status: { error: "down" } });
  const points = POINTS[name];
  if (!points) return send(404, { status: { error: "Not found" } });
  const body = raw ? JSON.parse(raw) : {};
  if (req.url?.includes("/points/scroll")) {
    return send(200, {
      result: { points: points.filter((p) => fits(p, body.filter.must)).map((payload, id) => ({ id, payload })), next_page_offset: null },
      status: "ok",
    });
  }
  if (/\/points(\?|$)/.test(req.url ?? "") && Array.isArray(body.ids)) {
    return send(200, { result: body.ids.flatMap((id: number) => (points[id] ? [{ id, payload: points[id] }] : [])), status: "ok" });
  }
  if (req.url?.includes("/points/search")) {
    return send(200, { result: points.map((payload, id) => ({ id, version: 1, score: 0.6, payload })), status: "ok" });
  }
  return send(200, { result: { points_count: points.length }, status: "ok" });
});

vi.mock("openai", () => ({
  default: class {
    embeddings = {
      create: async () => {
        paid.calls += 1;
        if (paid.fail) throw new Error("no credit");
        return { data: [{ embedding: [0.1, 0.2] }], usage: { total_tokens: 3 } };
      },
    };
  },
}));
vi.mock("@/lib/usage-log", () => ({ recordUsage: async () => {} }));
vi.mock("@/lib/claude", () => ({ CLAUDE_SMALL_MODEL: "x", claudeConfigured: () => false, callClaude: async () => ({ text: "" }) }));

let lib: typeof import("./kitab-retrieval");
beforeAll(async () => {
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.QDRANT_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.OPENAI_API_KEY = "test";
  lib = await import("./kitab-retrieval");
});
afterAll(() => {
  server.closeAllConnections();
  server.close();
});
beforeEach(() => {
  down = new Set();
  paid.calls = 0;
  paid.fail = false;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

const citations = (r: { hits: Array<{ citation: string }> }) => r.hits.map((h) => h.citation);
const search = (corpora: Parameters<typeof lib.searchKitabBrowse>[1]["corpora"]) =>
  lib.searchKitabBrowse("sabar", { corpora, locale: "id" });

describe("a passage by its number", () => {
  it("brings that hadith, and pays for nothing", async () => {
    const r = await lib.lookupReference({ corpus: "bukhari", number: 1469 }, "id");
    expect(r.state).toBe("ok");
    expect(citations(r)).toEqual(["Sahih al-Bukhari 1469"]);
    expect(paid.calls).toBe(0);
  });

  it("matches Muslim by the printed citation, not by the old running number", async () => {
    expect(citations(await lib.lookupReference({ corpus: "muslim", number: 2564, letter: "a" }, "id"))).toEqual(["Sahih Muslim 2564a"]);
    expect(citations(await lib.lookupReference({ corpus: "muslim", number: 2564 }, "id"))).toEqual(["Sahih Muslim 2564a", "Sahih Muslim 2564b"]);
  });

  it("brings ayat in order", async () => {
    const r = await lib.lookupReference({ corpus: "quran", surah: 2, from: 282, to: 283 }, "id");
    expect(citations(r)).toEqual(["QS. Al-Baqara: 282", "QS. Al-Baqara: 283"]);
  });

  it("tells a number we do not have from a database that does not answer", async () => {
    expect(await lib.lookupReference({ corpus: "bukhari", number: 99999 }, "id")).toEqual({ hits: [], state: "ok" });
    down.add("bukhari");
    expect(await lib.lookupReference({ corpus: "bukhari", number: 1469 }, "id")).toEqual({ hits: [], state: "broken" });
  });
});

describe("a passage by its key", () => {
  it("brings exactly that one, with its key, and pays for nothing", async () => {
    const { hits, state } = await lib.getPassage("muslim-1", "id");
    expect(state).toBe("ok");
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({ corpus: "muslim", id: 1, citation: "Sahih Muslim 2564a", translation: "Janganlah saling mendengki" });
    expect(paid.calls).toBe(0);
  });

  it("finds nothing under a key that makes no sense or is not there", async () => {
    for (const key of ["", "muslim", "muslim-99", "nobody-1", "constructor-1", "muslim-1 or 1", "../muslim-1"]) {
      expect(await lib.getPassage(key, "id"), key).toEqual({ hits: [], state: "ok" });
    }
  });

  it("says when the database does not answer", async () => {
    down.add("muslim");
    expect(await lib.getPassage("muslim-1", "id")).toEqual({ hits: [], state: "broken" });
  });

  it("every answer of a search can be opened again", async () => {
    const { hits } = await search(["muslim"]);
    for (const h of hits) expect((await lib.getPassage(`${h.corpus}-${h.id}`, "id")).hits[0].citation).toBe(h.citation);
  });
});

describe("a search that could not look does not say there is nothing", () => {
  it("is broken when the embedding fails or the database is down", async () => {
    paid.fail = true;
    expect(await search(["bukhari"])).toEqual({ hits: [], state: "broken" });
    paid.fail = false;
    down.add("*");
    expect(await search(["bukhari", "muslim"])).toEqual({ hits: [], state: "broken" });
  });

  it("says so when only some of the kitab answered", async () => {
    down.add("muslim");
    const r = await search(["bukhari", "muslim"]);
    expect(r.state).toBe("partial");
    expect(citations(r)).toEqual(["Sahih al-Bukhari 1469"]);
  });

  it("does not call a kitab broken that is simply not there yet", async () => {
    expect(await search(["bukhari", "umm"])).toMatchObject({ state: "ok" });
  });

  it("gives no count, rather than zero, for a kitab it cannot reach", async () => {
    down.add("muslim");
    expect(await lib.getKitabCounts()).toMatchObject({ bukhari: 1, umm: 0, muslim: null });
  });
});
