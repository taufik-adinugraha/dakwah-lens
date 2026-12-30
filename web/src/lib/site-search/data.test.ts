import { readFileSync } from "node:fs";
import path from "node:path";

import { expect, it } from "vitest";

import { lessons } from "../../../scripts/search-data.mjs";
import atlas from "@/data/search-atlas.json";
import kept from "@/data/search-lessons.json";

import { staticEntries } from "./static";

const belajar = (file: string) => readFileSync(path.join(import.meta.dirname, "../../../../belajar", file), "utf8");

// The course is another app; the search has a copy of its titles.
it("knows the lessons as the course has them (else: node scripts/search-data.mjs lessons)", () => {
  expect(JSON.stringify(kept)).toBe(JSON.stringify(lessons()));
});

it("knows only the surahs that stand open in the course", () => {
  const open = JSON.parse(belajar("src/lib/features.ts").match(/DEFAULT_SURAHS: readonly string\[\] = (\[[^\]]*\])/)![1]);
  expect(kept.surahs.map(([slug]) => slug)).toEqual(open);
});

it("knows each place, story and journey of the atlas by its name", () => {
  for (const rows of Object.values(atlas)) {
    expect(rows.length).toBeGreaterThan(20);
    for (const row of rows as (string | number)[][]) for (const value of row) expect(value, row.join()).not.toBeNull();
  }
});

it("leads nowhere twice under one name, and never to what is hidden or private", () => {
  const entries = staticEntries();
  const seen = new Set<string>();
  for (const { title, thing } of entries) {
    expect(thing.href).toMatch(/^\/(?!\/)/);
    expect(thing.href).not.toMatch(/^\/(admin|api|auth)|waris|faraid|\/en(\/|$)/);
    expect(seen.has(`${title}|${thing.href}|${thing.detail}`), thing.href).toBe(false);
    seen.add(`${title}|${thing.href}|${thing.detail}`);
  }
});
