import { describe, expect, it } from "vitest";

import { newestEdition, withoutOlderEditions } from "./briefing-edition";

const THEMES = [
  "Hukum & Keadilan",
  "Sosial & Keluarga",
  "Ekonomi & Bisnis",
  "Aqidah & Ibadah",
  "Pendidikan & SDM",
  "Kesehatan & Kehidupan",
  "Lingkungan & Bencana",
  "Pemerintahan & Kebijakan",
  "Patologi Sosial Digital",
  "Teknologi & AI",
  "Pekerja & Pertanian Rakyat",
  "Konflik & Geopolitik",
  "Inspirasi & Kisah Pribadi",
  "Toleransi & Lintas-Iman",
];

const row = (themeGroup: string | null, wib: string, occasionSlug: string | null = null) => ({
  themeGroup,
  generatedAt: new Date(`${wib}+07:00`),
  occasionSlug,
});
const names = (rows: Array<{ themeGroup: string | null }>) => rows.map((r) => r.themeGroup);

/** 24 December: all 14 themes, saved within two hours. */
const FULL = THEMES.map((t, i) => row(t, `2026-12-24T0${5 + Math.floor(i / 7)}:${10 + (i % 7)}:00`));
const FIVE = [
  row("Hukum & Keadilan", "2026-12-31T05:20:00"),
  row("Lingkungan & Bencana", "2026-12-31T05:40:00"),
  row("Ekonomi & Bisnis", "2026-12-31T06:10:00"),
  row("Sosial & Keluarga", "2026-12-31T06:40:00"),
  row("Aqidah & Ibadah", "2026-12-31T07:05:00"),
];

describe("newestEdition", () => {
  it("is every theme while the newest batch still has all 14", () => {
    expect(new Set(names(newestEdition(FULL, THEMES)))).toEqual(new Set(THEMES));
  });

  it("is this week's five only, although last week's briefings are still there", () => {
    expect(names(newestEdition([...FULL, ...FIVE], THEMES))).toEqual([
      "Aqidah & Ibadah",
      "Sosial & Keluarga",
      "Ekonomi & Bisnis",
      "Lingkungan & Bencana",
      "Hukum & Keadilan",
    ]);
  });

  it("holds a batch that finishes after midnight together, up to 96 hours", () => {
    const late = [
      row("Hukum & Keadilan", "2026-12-31T21:30:00"),
      row("Ekonomi & Bisnis", "2027-01-01T00:40:00"),
    ];
    expect(newestEdition(late, THEMES)).toHaveLength(2);

    const newest = row("Ekonomi & Bisnis", "2027-01-04T00:00:00");
    const at96h = row("Hukum & Keadilan", "2026-12-31T00:00:00");
    const before = row("Teknologi & AI", "2026-12-30T23:59:59");
    expect(names(newestEdition([before, at96h, newest], THEMES))).toEqual([
      "Ekonomi & Bisnis",
      "Hukum & Keadilan",
    ]);
  });

  it("keeps the five together when one theme is repaired two days later", () => {
    const repaired = row("Hukum & Keadilan", "2027-01-02T10:00:00");
    const edition = newestEdition([...FULL, ...FIVE, repaired], THEMES);
    expect(edition).toHaveLength(5);
    expect(edition[0]).toBe(repaired);
  });

  it("ignores Fiqh, Tafsir, occasion and legacy rows, also when they are newer", () => {
    const others = [
      row("Fiqh Pekan Ini", "2027-01-03T09:00:00"),
      row("Tafsir Pekan Ini", "2027-01-03T09:30:00"),
      row("Acara Kalender Islam", "2027-01-04T09:00:00", "isra-miraj-1448"),
      row("Acara Nasional", "2027-01-05T09:00:00", "hari-x-2027"),
      row(null, "2027-01-05T10:00:00"),
    ];
    expect(newestEdition([...others, ...FIVE], THEMES)).toHaveLength(5);
    expect(newestEdition(others, THEMES)).toEqual([]);
  });

  it("keeps one row per theme, the newest, and leaves its input alone", () => {
    const again = row("Hukum & Keadilan", "2026-12-31T09:00:00");
    const input = [...FIVE, again];
    const copy = [...input];
    const edition = newestEdition(input, THEMES);
    expect(edition).toHaveLength(5);
    expect(edition[0]).toBe(again);
    expect(input).toEqual(copy);
  });

  it("is empty without briefings", () => {
    expect(newestEdition([], THEMES)).toEqual([]);
  });
});

describe("withoutOlderEditions", () => {
  it("drops last week's themes and keeps the other tracks, in the given order", () => {
    const fiqh = row("Fiqh Pekan Ini", "2026-12-24T08:00:00");
    const occasion = row("Acara Kalender Islam", "2026-12-28T08:00:00", "isra-miraj-1448");
    const rows = [occasion, ...FIVE, fiqh, ...FULL];
    expect(withoutOlderEditions(rows, THEMES)).toEqual([occasion, ...FIVE, fiqh]);
  });

  it("changes nothing while the newest batch has all 14", () => {
    expect(withoutOlderEditions(FULL, THEMES)).toEqual(FULL);
  });
});
