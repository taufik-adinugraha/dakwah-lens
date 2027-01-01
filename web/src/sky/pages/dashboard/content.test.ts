import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { FATIHAH_EXERCISES, KOSAKATA_LEVEL0_BATCHES, KOSAKATA_LEVELS } from "@/lib/belajar";
import places from "@/sky/places.json";

import content from "./content.json";

/* content.json and places.json are copies (scripts/progress-data.mjs). When Belajar or the atlas changes, this says so. */
const json = (file: string) => JSON.parse(readFileSync(file, "utf8"));
type Row = { ar: string; count: number; v: string; id: string; en: string };
const rows: Row[] = json("../belajar/content/kosakata/index.json").rows;
const { levels, parts }: { levels: { batches: number[][] }[]; parts: Row[] } = json(
  "../belajar/content/kosakata/path.json",
);
const again = "run scripts/progress-data.mjs again";

describe("the words on the ring", () => {
  it("are Belajar's own, letter by letter", () => {
    const first = levels[1].batches.flat().map((rank) => rows[rank - 1]);
    expect(content.words, again).toEqual(
      first.map(({ ar, count, v, id, en }) => [ar, count, v, id.split(";")[0], en.split(";")[0]]),
    );
    expect(content.first, again).toEqual(levels.slice(2).map((l) => l.batches.map((b) => rows[b[0] - 1].ar)));
    expect(content.parts, again).toEqual(levels[0].batches.map((b) => parts[b[0]].ar));
  });

  it("are as many as the levels say", () => {
    expect(content.parts).toHaveLength(KOSAKATA_LEVEL0_BATCHES);
    expect(content.words).toHaveLength(KOSAKATA_LEVELS[0].to);
    expect(content.first.map((l) => l.length)).toEqual(KOSAKATA_LEVELS.slice(1).map((l) => l.tokens.length));
  });

  it("have the ayahs of Al-Fatihah as Belajar shows them", () => {
    const { ayat }: { ayat: Row[] } = json("../belajar/content/al-fatihah.json");
    expect(content.ayahs, again).toEqual(ayat.map((a) => a.ar));
    expect(content.ayahs).toHaveLength(FATIHAH_EXERCISES.length);
  });
});

describe("the places one can enter", () => {
  it("have the names and coordinates of the atlas", () => {
    const { places: atlas }: { places: { i: string; n: string; c: number[] }[] } = json("public/atlas-globe/dunia.json");
    const there = new Map(atlas.map((p) => [p.i, [p.i, p.n, ...p.c]]));
    expect(places.length).toBeGreaterThan(200);
    for (const place of places) expect(place, again).toEqual(there.get(String(place[0])));
  });

  it("have the picture of the Earth beside them", () => {
    expect(existsSync("public/langit/bumi-atlas.webp")).toBe(true);
  });
});
