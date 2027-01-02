import { mkdtemp, readdir, rm, stat, utimes } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const visitor = vi.hoisted(() => ({ ip: "10.0.0.1" }));
vi.mock("@/lib/rate-limit", async (original) => ({
  ...(await original<typeof import("./rate-limit")>()),
  getClientIp: async () => visitor.ip,
}));

import { keptPdf, NoPdf } from "./pdf-keep";

const PHONE = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36";
const META =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36 (compatible; meta-webindexer/1.1; +https://developers.facebook.com/docs/sharing/webmasters/crawler)";
const from = (agent = PHONE) => new Request("https://dakwah-lens.id/api/m/x/pdf", { headers: { "user-agent": agent } });
const sheet = async () => Buffer.from("%PDF");

let folder: string;
let n = 0;
beforeEach(async () => {
  visitor.ip = `10.0.0.${++n}`;
  folder = await mkdtemp(join(tmpdir(), "pdfs-"));
});
afterEach(() => rm(folder, { recursive: true, force: true }));
const written = (count: number, since = 0) =>
  vi.waitFor(async () => {
    const names = await readdir(folder);
    expect(names.filter((name) => name.endsWith(".new"))).toHaveLength(0);
    expect(names).toHaveLength(count);
    for (const name of names) expect((await stat(join(folder, name))).mtimeMs).toBeGreaterThan(since);
  });
const status = (wanted: Promise<unknown>) =>
  wanted.then(
    () => 200,
    (err: unknown) => (err instanceof NoPdf ? err.answer().status : String(err)),
  );

describe("the kept PDFs", () => {
  it("are drawn once for everybody, and again after an hour", async () => {
    const draw = vi.fn(sheet);
    await Promise.all([keptPdf(from(), "a", draw, folder), keptPdf(from(), "a", draw, folder)]);
    await written(1);
    expect(`${await keptPdf(from(), "a", draw, folder)}`).toBe("%PDF");
    expect(draw).toHaveBeenCalledTimes(1);
    const old = new Date(Date.now() - 61 * 60_000);
    await utimes(join(folder, "a.pdf"), old, old);
    await keptPdf(from(), "a", draw, folder);
    expect(draw).toHaveBeenCalledTimes(2);
    await written(1, old.getTime() + 1000);
  });

  it("are not drawn for a crawler, but for the app that shows a sent link", async () => {
    const draw = vi.fn(sheet);
    expect(await status(keptPdf(from(META), "a", draw, folder))).toBe(403);
    expect(await status(keptPdf(new Request("https://dakwah-lens.id/"), "a", draw, folder))).toBe(403);
    expect(draw).not.toHaveBeenCalled();
    expect(await status(keptPdf(from("WhatsApp/2.24.20.89 A"), "a", draw, folder))).toBe(200);
    await written(1);
  });

  it("are drawn one at a time, and a line that is too long says later", async () => {
    let now = 0;
    let most = 0;
    let open = () => {};
    const gate = new Promise<void>((done) => (open = done));
    const slow = async () => {
      most = Math.max(most, ++now);
      await gate;
      now--;
      return sheet();
    };
    const asked = Array.from({ length: 8 }, (_, i) => status(keptPdf(from(), `s${i}`, slow, folder)));
    await new Promise((done) => setTimeout(done, 20));
    open();
    expect((await Promise.all(asked)).sort()).toEqual([200, 200, 200, 200, 200, 200, 503, 503]);
    expect(most).toBe(1);
    await written(6);
  });

  it("stop for an address that asks for one new sheet after another; the kept ones stay open", async () => {
    for (let i = 0; i < 20; i++) expect(await status(keptPdf(from(), `n${i}`, sheet, folder))).toBe(200);
    await written(20);
    expect(await status(keptPdf(from(), "n20", sheet, folder))).toBe(429);
    expect(await status(keptPdf(from(), "n3", sheet, folder))).toBe(200);
    visitor.ip = "10.9.9.9";
    expect(await status(keptPdf(from(), "n20", sheet, folder))).toBe(200);
    await written(21);
  });
});
