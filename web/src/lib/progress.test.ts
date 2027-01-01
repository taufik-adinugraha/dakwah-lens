import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { FATIHAH_EXERCISES } from "./belajar";
import { atlasVisits, FIRST_LEVEL, lessonProgress, PROGRESS_KEYS, wordProgress } from "./progress";

const pass = (...ids: string[]) =>
  JSON.stringify({ passed: Object.fromEntries(ids.map((id) => [id, { score: 9, total: 10, at: 1 }])), missed: {} });
const level1 = Array.from({ length: 10 }, (_, i) => `1-${i + 1}`);

describe("what the page reads", () => {
  it("uses the keys Belajar writes", () => {
    const hook = (f: string) => readFileSync(fileURLToPath(new URL(`../../../belajar/src/hooks/${f}`, import.meta.url)), "utf8");
    expect(hook("useKosakataProgress.ts")).toContain(`const KEY = "${PROGRESS_KEYS.words}"`);
    expect(hook("useProgress.ts")).toContain(`const KEY = "${PROGRESS_KEYS.lessons}"`);
  });
});

describe("wordProgress", () => {
  it("starts at Level 0", () => {
    expect(wordProgress(null)).toMatchObject({ words: 0, covered: 0, next: { level: 0, batch: 1 }, started: false });
  });

  it("counts words and their share of the Qur'an", () => {
    const p = wordProgress(pass("0-1", "0-2", ...level1));
    expect(p.words).toBe(100);
    expect(p.covered).toBeCloseTo(57.5, 1); // Belajar: "Level 1 mencakup 57,5% kata"
    expect(p.covered).toBeCloseTo(FIRST_LEVEL.covered);
    expect(p.levels[0]).toMatchObject({ words: 100, total: 100 });
    expect(p.next).toEqual({ level: 2, batch: 1 });
  });

  it("goes on from the first gap, as Belajar does", () => {
    expect(wordProgress(pass(...level1)).next).toEqual({ level: 0, batch: 1 });
  });

  it("counts Level 0 as a start, without words", () => {
    expect(wordProgress(pass("0-1"))).toMatchObject({ words: 0, started: true });
  });

  it.each(["", "no json", "[]", "null", "3", '{"passed":null}', '{"passed":"0-1"}'])("reads %j as no progress", (raw) => {
    expect(wordProgress(raw)).toMatchObject({ words: 0, started: false });
  });

  it("counts a batch read past its first card as begun", () => {
    const read = (cards: number[]) => wordProgress(JSON.stringify({ passed: {}, missed: {}, seen: { "0-1": cards } })).started;
    expect([read([0]), read([0, 1]), read([1, 0])]).toEqual([false, true, false]);
  });
});

describe("lessonProgress", () => {
  const read = (...ids: string[]) => lessonProgress(JSON.stringify(Object.fromEntries(ids.map((id) => [id, { score: 1, at: 1 }]))), "al-fatihah", FATIHAH_EXERCISES);

  it("does not call an ayah finished after one of its exercises", () => {
    expect(read("al-fatihah/2/kind")).toEqual({ ayahs: [], begun: [2], done: 1, total: 22 });
  });

  it("marks an ayah once all its exercises are finished", () => {
    expect(read("al-fatihah/1/tap", "al-fatihah/1/kind", "al-fatihah/3/tap")).toEqual({ ayahs: [1], begun: [3], done: 3, total: 22 });
    expect(read(...FATIHAH_EXERCISES.flatMap((keys, i) => keys.map((k) => `al-fatihah/${i + 1}/${k}`)))).toEqual({ ayahs: [1, 2, 3, 4, 5, 6, 7], begun: [], done: 22, total: 22 });
  });

  it("leaves out what the lessons do not have: an exercise that is gone, another surah, an ayah too many", () => {
    expect(read("al-fatihah/2/wazn", "al-ikhlas/2/tap", "al-fatihah/9/tap", "al-fatihah/2")).toEqual({ ayahs: [], begun: [], done: 0, total: 22 });
    expect(lessonProgress("{", "al-fatihah", FATIHAH_EXERCISES)).toEqual({ ayahs: [], begun: [], done: 0, total: 22 });
  });
});

describe("atlasVisits", () => {
  it("lists places newest first and drops what the atlas never writes", () => {
    const raw = JSON.stringify({
      "baghdad-3d": ["Baghdad", 10],
      "ruang-qibli": ["Masjid al-Qibli, al-Aqsa", 20],
      "javascript:alert(1)": ["x", 30],
      "kairo-3d": "Kairo",
      "fez-3d": ["", 5],
    });
    expect(atlasVisits(raw).map((v) => v.at)).toEqual(["ruang-qibli", "baghdad-3d"]);
  });
});
