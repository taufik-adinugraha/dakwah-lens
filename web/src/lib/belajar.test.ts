import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { expect, it } from "vitest";

import {
  KOSAKATA_BATCH_WORDS,
  KOSAKATA_LEVEL0_BATCHES,
  KOSAKATA_LEVELS,
  KOSAKATA_TOKENS,
  KOSAKATA_TOP,
  KOSAKATA_WORDS,
} from "./belajar";

const read = <T,>(file: string) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../../belajar/content/kosakata/${file}`, import.meta.url)), "utf8")) as T;
const list = read<{ total_tokens: number; rows: Array<{ rank: number; ar: string; id: string; en: string; count: number }> }>("index.json");
const path = read<{ levels: Array<{ n: number; from?: number; to?: number; batches: Array<Array<number | string>> }> }>("path.json");

it("says of the Belajar word list what the list says", () => {
  expect(list.rows).toHaveLength(KOSAKATA_WORDS);
  expect(list.total_tokens).toBe(KOSAKATA_TOKENS);
  expect(list.rows.slice(0, 10).map((r) => ({ ar: r.ar, id: r.id.split("; ")[0], en: r.en.split("; ")[0] }))).toEqual(KOSAKATA_TOP);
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
