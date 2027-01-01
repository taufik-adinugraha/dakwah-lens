import { mkdtemp, readdir, rm, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { flyerKey, keptFlyer } from "./keep";

let folder: string;
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "flyers-"));
});
afterEach(() => rm(folder, { recursive: true, force: true }));

const pictures = (name: string) => ({
  full: Buffer.from(`${name} full`),
  small: Buffer.from(`${name} small`),
});
const written = (n: number) => vi.waitFor(async () => expect(await readdir(folder)).toHaveLength(n));

describe("the kept flyers", () => {
  it("are drawn once, in both sizes, however many ask", async () => {
    const draw = vi.fn(async () => pictures("a"));
    const [one, two] = await Promise.all([
      keptFlyer("a", "full", draw, folder),
      keptFlyer("a", "small", draw, folder),
    ]);
    expect([`${one}`, `${two}`]).toEqual(["a full", "a small"]);
    await written(2);
    expect(`${await keptFlyer("a", "full", draw, folder)}`).toBe("a full");
    expect(draw).toHaveBeenCalledTimes(1);
  });

  it("are drawn one after another", async () => {
    let now = 0;
    let most = 0;
    const draw = (name: string) => async () => {
      most = Math.max(most, ++now);
      await new Promise((r) => setTimeout(r, 5));
      now--;
      return pictures(name);
    };
    await Promise.all(["a", "b", "c"].map((k) => keptFlyer(k, "small", draw(k), folder)));
    expect(most).toBe(1);
    await written(6);
  });

  it("pass on a failure, keep nothing of it, and go on with the next", async () => {
    const fails = keptFlyer("a", "full", () => Promise.reject(new Error("no such card")), folder);
    const next = keptFlyer("b", "full", async () => pictures("b"), folder);
    await expect(fails).rejects.toThrow("no such card");
    expect(`${await next}`).toBe("b full");
    await written(2);
    expect(`${await keptFlyer("a", "full", async () => pictures("a"), folder)}`).toBe("a full");
    await written(4);
  });

  it("are drawn again after a day, and the oldest make room", async () => {
    await writeFile(join(folder, "a.png"), "old");
    const yesterday = new Date(Date.now() - 25 * 3_600_000);
    await utimes(join(folder, "a.png"), yesterday, yesterday);
    for (let i = 0; i < 400; i++) await writeFile(join(folder, `${i}.png`), "x");
    expect(`${await keptFlyer("b", "full", async () => pictures("b"), folder)}`).toBe("b full");
    await vi.waitFor(async () => {
      const names = await readdir(folder);
      expect(names).toHaveLength(400);
      expect(names).not.toContain("a.png");
    });
    expect(`${await keptFlyer("a", "full", async () => pictures("new"), folder)}`).toBe("new full");
    await vi.waitFor(async () => {
      const names = await readdir(folder);
      expect(names).toContain("a.webp");
      expect(names).toHaveLength(400);
    });
  });

  it("have another name when the briefing changes", () => {
    expect(flyerKey({ body: "a" })).not.toBe(flyerKey({ body: "b" }));
    expect(flyerKey({ body: "a" })).toMatch(/^[0-9a-f]{32}$/);
  });
});
