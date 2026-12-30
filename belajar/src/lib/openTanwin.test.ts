import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { tallStack } from "./arabicInk";
import { openTanwin } from "./openTanwin";

const BELAJAR = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel: string) => readFileSync(join(BELAJAR, rel), "utf8");
/** The file's text with every letter written out, whether the file escapes it or not. */
const plain = (rel: string) => JSON.stringify(JSON.parse(read(rel)));
const jsonUnder = (dir: string): string[] =>
  readdirSync(join(BELAJAR, dir), { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".json"))
    .map((f) => join(dir, f));

const BA = "\u0628";
const OPEN_PAIRS = ["\u064B\u06ED", "\u064C\u06ED", "\u064D\u06E2"];
const COPY = "ar_quran_json";
const IQLAB_PAIRS = ["\u064B\u06E2", "\u064C\u06E2", "\u064D\u06ED"];

describe("openTanwin", () => {
  it("writes the open tanwin as itself, without a small meem", () => {
    expect(OPEN_PAIRS.map((p) => openTanwin(`${BA}${p} ${BA}`))).toEqual([`${BA}\u08F0 ${BA}`, `${BA}\u08F1 ${BA}`, `${BA}\u08F2 ${BA}`]);
  });

  it("leaves iqlab, a plain tanwin and a small meem on its own as they are", () => {
    for (const text of [...IQLAB_PAIRS.map((p) => BA + p), ...["\u064B", "\u064C", "\u064D", "\u06E2", "\u06ED"].map((m) => BA + m), "", "Al-Fatihah"]) {
      expect(openTanwin(text)).toBe(text);
    }
    expect(openTanwin(openTanwin(BA + OPEN_PAIRS[0]))).toBe(`${BA}\u08F0`);
  });

  it("repairs every such pair of a real passage, and changes nothing else in it", () => {
    // The inheritance records' second copy of the Qur'an text: the only file here that has the pairs.
    const before = jsonUnder("content/waris").map(plain).join("");
    const after = openTanwin(before);
    const count = (text: string, pairs: string[]) => pairs.map((p) => text.split(p).length - 1);
    expect(count(before, OPEN_PAIRS).every((n) => n > 0)).toBe(true);
    expect(count(after, OPEN_PAIRS)).toEqual([0, 0, 0]);
    expect(count(after, IQLAB_PAIRS)).toEqual(count(before, IQLAB_PAIRS));
    expect(count(after, ["\u08F0", "\u08F1", "\u08F2"])).toEqual(count(before, OPEN_PAIRS));
  });

  it("no text the module draws has such a pair (if this fails, draw that text through openTanwin)", () => {
    const files = [...jsonUnder("content"), ...jsonUnder("messages")];
    expect(files.length).toBeGreaterThan(100);
    // `ar_quran_json` is kept to compare with, and read by no page.
    const drawn = (rel: string) => JSON.stringify(JSON.parse(read(rel), (key, value) => (key === COPY ? undefined : value)));
    expect(files.filter((f) => { const text = drawn(f); return openTanwin(text) !== text; })).toEqual([]);
    const code = (readdirSync(join(BELAJAR, "src"), { recursive: true, encoding: "utf8" }) as string[]).filter((f) => /\.tsx?$/.test(f) && !f.includes("openTanwin"));
    expect(code.filter((f) => read(join("src", f)).includes(COPY))).toEqual([]);
  });

  it("is what the inheritance pages draw their Arabic through", () => {
    for (const f of ["report/Dalil.tsx", "report/Cetak.tsx", "questionnaire/RuleList.tsx"]) {
      const src = read(`src/components/waris/${f}`);
      expect(src.match(/lang="ar"/g)?.length, f).toBe(src.match(/\{(?:keepPauses\()?openTanwin\(/g)?.length);
    }
  });

  it("counts as the tanwin it stands for where a tall stack of marks is looked for (arabicInk)", () => {
    const SHADDAH = "\u0651";
    for (const [pair, tall] of [["\u064B\u06ED", true], ["\u064C\u06ED", true], ["\u064D\u06E2", false]] as const) {
      expect(tallStack(openTanwin(BA + SHADDAH + pair)), pair).toBe(tall);
      expect(tallStack(openTanwin(BA + pair)), pair).toBe(false);
    }
    expect(tallStack(openTanwin("\u0623\u064C\u06ED"))).toBe(true);
  });
});
