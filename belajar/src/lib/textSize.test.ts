import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { OLD_SIZE_KEY, SIZE_KEY, sizeOf, stepOf, TEXT_SIZES, TEXT_SIZE_SCRIPT } from "./textSize";

/** What the script in the head sets on <html> for these notes of the browser. */
function painted(notes: Record<string, string>) {
  const dataset: Record<string, string> = {};
  new Function("document", "localStorage", TEXT_SIZE_SCRIPT)(
    { documentElement: { dataset } },
    { getItem: (k: string) => notes[k] ?? null },
  );
  return dataset.textSize ?? "normal";
}

describe("one letter size for the reading pages and the module", () => {
  it("uses the key of the reading pages", () => {
    expect(readFileSync("../web/src/sky/reading/ukuran.js", "utf8")).toContain(`"${SIZE_KEY}"`);
  });

  it("finds its own size in the five steps of the reading pages, and writes one of them", () => {
    expect(["0", "1", "2", "3", "4"].map((step) => sizeOf(step, "besar"))).toEqual([
      "normal",
      "normal",
      "besar",
      "sangat-besar",
      "sangat-besar",
    ]);
    for (const size of TEXT_SIZES) expect(sizeOf(stepOf(size), null)).toBe(size);
  });

  it("keeps a size chosen before the two were one, until there is a new choice", () => {
    expect(sizeOf(null, "sangat-besar")).toBe("sangat-besar");
    expect(sizeOf("1", "sangat-besar")).toBe("normal");
    expect(sizeOf(null, "huge")).toBeNull();
    expect(sizeOf("9", null)).toBeNull();
  });

  it("paints the page with the same rule", () => {
    for (const step of [undefined, "0", "1", "2", "3", "4", "9"])
      for (const old of [undefined, "normal", "besar", "sangat-besar", "huge"]) {
        const notes = Object.fromEntries([[SIZE_KEY, step], [OLD_SIZE_KEY, old]].filter(([, v]) => v) as [string, string][]);
        expect(painted(notes), JSON.stringify(notes)).toBe(sizeOf(step ?? null, old ?? null) ?? "normal");
      }
  });
});
