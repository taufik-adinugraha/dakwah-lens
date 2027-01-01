import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, it } from "vitest";

import {
  FATIHAH_EXERCISES,
  KOSAKATA_BATCH_WORDS,
  KOSAKATA_LEVEL0_BATCHES,
  KOSAKATA_LEVELS,
  KOSAKATA_TOKENS,
  KOSAKATA_TOP,
  KOSAKATA_WORDS,
  wordVoice,
} from "./belajar";

const text = (file: string) => readFileSync(fileURLToPath(new URL(`../../../belajar/${file}`, import.meta.url)), "utf8");
const read = <T,>(file: string) => JSON.parse(text(`content/kosakata/${file}`)) as T;
const list = read<{ total_tokens: number; rows: Array<{ rank: number; ar: string; id: string; en: string; count: number; v?: string }> }>("index.json");
const path = read<{ levels: Array<{ n: number; from?: number; to?: number; batches: Array<Array<number | string>> }> }>("path.json");

it("says of the Belajar word list what the list says", () => {
  expect(list.rows).toHaveLength(KOSAKATA_WORDS);
  expect(list.total_tokens).toBe(KOSAKATA_TOKENS);
  const without = ({ ar: _, ...rest }: (typeof KOSAKATA_TOP)[number]) => rest;
  expect(
    list.rows.slice(0, 10).map((r) => ({ id: r.id.split("; ")[0], en: r.en.split("; ")[0], count: r.count, v: r.v })),
  ).toEqual(KOSAKATA_TOP.map(without));
});

it("writes each of the ten words as it stands in the Qur'an, at the place its voice is from", () => {
  const baqarah = read<{ ayat: Array<{ loc: string; ar: string }> }>("ayat-002.json").ayat;
  KOSAKATA_TOP.forEach((w, i) => {
    const [surah, ayah, word] = w.v.split(" ")[0].split(":");
    const verse = baqarah.find((a) => a.loc === `${surah}:${ayah}`);
    // the Name's last vowel changes with its place, so it stands as in the list
    const written = verse ? verse.ar.split(" ")[Number(word) - 1] : list.rows[i].ar;
    expect(w.ar.normalize(), w.v).toBe(written.normalize());
  });
});

it("finds the voice of a word where Belajar keeps it", () => {
  const code = text("src/lib/kosakata-core.ts");
  expect(code).toContain("return `/belajar/media/narration/quran-com/wbw/${s}_${a}_${w}.mp3`;");
  expect(wordVoice("2:4:8 405 1070")).toEqual({
    voice: "/belajar/media/narration/quran-com/wbw/002_004_008.mp3",
    from: 405,
    to: 1070,
  });
});

it("knows the learning path's levels and batches", () => {
  const [parts, ...levels] = path.levels;
  expect(parts.batches).toHaveLength(KOSAKATA_LEVEL0_BATCHES);
  expect(levels.flatMap((l) => l.batches).every((b) => b.length === KOSAKATA_BATCH_WORDS)).toBe(true);
  expect(
    levels.map((l) => ({
      n: l.n,
      from: l.from,
      to: l.to,
      tokens: l.batches.map((b) => b.reduce<number>((sum, rank) => sum + list.rows[Number(rank) - 1].count, 0)),
    })),
  ).toEqual(KOSAKATA_LEVELS);
});

it("knows the exercises of each ayah of Al-Fatihah, by the ids Belajar keeps", () => {
  const quiz = JSON.parse(text("content/quiz/al-fatihah.json")) as { ayat: Array<{ exercises: Array<{ key: string; questions: unknown[] }> }> };
  const code = text("src/lib/autoplay/exercises.ts");
  const table = code.slice(code.indexOf("const PROGRESS_SUFFIX"));
  const suffix = Object.fromEntries([...table.slice(0, table.indexOf("};")).matchAll(/"([a-z-]+)": "([a-z]+)"/g)].map((m) => [m[1], m[2]]));
  expect(quiz.ayat.map((a) => a.exercises.filter((e) => e.questions.length > 0).map((e) => suffix[e.key]))).toEqual(FATIHAH_EXERCISES);
});
