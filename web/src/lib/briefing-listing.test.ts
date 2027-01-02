import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";

import {
  BRIEFING_LISTED_DAYS,
  briefingListedSql,
  isBriefingListed,
  isKeptInSearch,
  keptInSearchSql,
  LIBRARY_LISTED_DAYS,
  SEARCH_KEEPS_FROM,
} from "./briefing-listing";
import { routeFile } from "@/test/route-file";

const DAY = 86_400_000;
const NOW = new Date("2026-10-29T05:00:00Z"); // 12:00 WIB

describe("isBriefingListed", () => {
  it("lists a briefing for BRIEFING_LISTED_DAYS after it is saved, then unlists it", () => {
    expect(BRIEFING_LISTED_DAYS).toBe(10);
    expect(isBriefingListed({ generatedAt: new Date(NOW.getTime() - 9 * DAY) }, NOW)).toBe(true);
    expect(isBriefingListed({ generatedAt: new Date(NOW.getTime() - 10 * DAY) }, NOW)).toBe(true);
    expect(isBriefingListed({ generatedAt: new Date(NOW.getTime() - 10 * DAY - 60_000) }, NOW)).toBe(false);
    expect(isBriefingListed({ generatedAt: new Date(NOW.getTime() - 40 * DAY) }, NOW)).toBe(false);
  });

  it("keeps an occasion edition saved far ahead listed until its event day (WIB)", () => {
    const old = new Date(NOW.getTime() - 20 * DAY);
    const occ = (date: unknown) => ({ generatedAt: old, occasionSlug: "maulid-2026", headlineStats: { gregorian_date: date } });
    expect(isBriefingListed(occ("2026-11-05"), NOW)).toBe(true);
    expect(isBriefingListed(occ("2026-10-29"), NOW)).toBe(true); // event is today
    expect(isBriefingListed(occ("2026-10-28"), NOW)).toBe(false);
    // No date, or a malformed one, falls back to the 10-day rule.
    expect(isBriefingListed(occ(undefined), NOW)).toBe(false);
    expect(isBriefingListed(occ("5 Nov"), NOW)).toBe(false);
    // A weekly row never gets the event exception.
    expect(isBriefingListed({ generatedAt: old, occasionSlug: null, headlineStats: { gregorian_date: "2026-11-05" } }, NOW)).toBe(false);
  });
});

describe("briefingListedSql", () => {
  const dialect = new PgDialect();

  it("renders the same rule in SQL, with no bound parameters", () => {
    const { sql, params } = dialect.sqlToQuery(briefingListedSql());
    expect(params).toEqual([]);
    expect(sql).toContain("generated_at >= now() - interval '10 days'");
    expect(sql).toContain("occasion_slug IS NOT NULL");
    expect(sql).toContain("(headline_stats->>'gregorian_date')::date");
    expect(sql).toContain("(now() AT TIME ZONE 'Asia/Jakarta')::date");
  });

  it("qualifies every column with the table alias when given one", () => {
    const { sql } = dialect.sqlToQuery(briefingListedSql("i"));
    expect(sql).toContain("i.generated_at >=");
    expect(sql).toContain("i.occasion_slug IS NOT NULL");
    expect(sql).toContain("i.headline_stats->>'gregorian_date'");
    expect(sql).not.toMatch(/[^.]\bgenerated_at\b/);
  });
});

// The listings query the database, so this pins the sources: each surface
// that lists briefings must keep applying the rule. Count = number of
// briefing queries in that file that are listings (direct-link getters like
// getBriefingBySlug, saved items and admin views are deliberately exempt).
const LISTING_USES: Array<[string, number]> = [
  ["./briefing-data.ts", 9],
  ["./discussions-data.ts", 1],
  [routeFile("flyers/public/page.tsx"), 3],
  ["../app/sitemap.ts", 1],
  // Two in one query: what the library lists, and which of it the rest of the site does.
  ["./site-search/source.ts", 2],
];
// The library alone keeps texts for longer (LIBRARY_LISTED_DAYS): its weeks, their khutbah and kultum, and the texts its
// lists and its search are made of. Everything else keeps the ten days.
const LIBRARY_USES: Array<[string, number]> = [
  ["./briefing-data.ts", 4],
  ["./site-search/source.ts", 1],
];

describe("what stays in the index after the lists", () => {
  const row = (headlineStats: unknown = null, generatedAt = new Date("2026-12-31T04:00:00+07:00")) => ({ generatedAt, headlineStats });

  it("is the piece chosen for the week, and the articles of fiqh and tafsir", () => {
    const picked = row({ hub_pick: { khutbah: { quote: "x" } } });
    expect(isKeptInSearch(picked, "khutbah")).toBe(true);
    for (const part of ["kultum", "kisah", "content", "action", "constructor"]) expect(isKeptInSearch(picked, part), part).toBe(false);
    for (const part of ["artikel-1", "tafsir-4"]) expect(isKeptInSearch(row(), part), part).toBe(true);
    for (const stats of [null, {}, { hub_pick: null }, { hub_pick: "khutbah" }]) expect(isKeptInSearch(row(stats), "khutbah")).toBe(false);
  });

  it("is nothing from before the rule", () => {
    expect(isKeptInSearch(row(null, new Date("2026-12-23T23:59:00+07:00")), "artikel-1")).toBe(false);
  });

  it("is asked of the database in the same words", () => {
    const { sql, params } = new PgDialect().sqlToQuery(keptInSearchSql());
    expect(params).toEqual([]);
    expect(sql).toContain(`generated_at >= '${SEARCH_KEEPS_FROM}T00:00:00+07:00'::timestamptz`);
    expect(sql).toContain("jsonb_typeof(headline_stats->'hub_pick') = 'object'");
  });
});

describe("every briefing listing applies the listing window", () => {
  it.each(LISTING_USES)("%s", (rel, n) => {
    const src = readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
    expect(src).toMatch(/import \{ briefingListedSql(, isBriefingListed)?(, isKeptInSearch, keptInSearchSql)?(, LIBRARY_LISTED_DAYS)? \} from "@\/lib\/briefing-listing";/);
    expect(src.match(/briefingListedSql\(/g)?.length ?? 0).toBe(n);
    // Another number of days than the site's is given by the library alone, by its name.
    const library = LIBRARY_USES.find(([file]) => file === rel)?.[1] ?? 0;
    expect(src.match(/briefingListedSql\(undefined, LIBRARY_LISTED_DAYS\)/g)?.length ?? 0).toBe(library);
    expect(src.match(/briefingListedSql\([^)]*,/g)?.length ?? 0).toBe(library);
  });

  it("the library lists thirty days, never less than the rest of the site, and doesn't change what the others list", () => {
    expect(LIBRARY_LISTED_DAYS).toBe(30);
    expect(LIBRARY_LISTED_DAYS).toBeGreaterThanOrEqual(BRIEFING_LISTED_DAYS);
    const { sql, params } = new PgDialect().sqlToQuery(briefingListedSql(undefined, LIBRARY_LISTED_DAYS));
    expect(params).toEqual([]);
    expect(sql).toContain("generated_at >= now() - interval '30 days'");
    // A text the library still has is no longer listed for the rest: noindex, out of the hub and the sitemap.
    expect(isBriefingListed({ generatedAt: new Date(NOW.getTime() - 20 * DAY) }, NOW)).toBe(false);
  });

  // The hub and the theme rooms have no query of their own:
  // they take the newest edition from one loader, which applies the rule.
  it("the hub and the theme rooms take the edition from getThemeBriefings", () => {
    const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
    expect(read("./briefing-data.ts")).toMatch(
      /newestEdition\(latest, BRIEFING_GROUPS\)\.filter\(\(b\) => isBriefingListed\(b\)\)/,
    );
    for (const rel of [
      routeFile("briefings/page.tsx"),
      routeFile("groups/[slug]/page.tsx"),
    ]) {
      expect(read(rel), rel).toMatch(/getThemeBriefings\(\)/);
      expect(read(rel), rel).not.toMatch(/FROM briefings|schema\.briefings/);
    }
  });

  // A briefing's page and the same page at another address take theirs from one place. Those of a piece have theirs too:
  // sky/pages/deliverable/page-data.test.ts, which also proves its noindex.
  it.each([
    routeFile("briefings/[id]/page.tsx"),
    routeFile("d/[brief]/page.tsx"),
  ])("%s takes its metadata from briefing-metadata", (rel) => {
    const src = readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
    expect(src).toMatch(/return briefingMetadata\(/);
  });

  it.each([
    "./briefing-metadata.ts",
    "../sky/pages/deliverable/page-data.tsx",
    routeFile("m/[id]/page.tsx"),
  ])("%s noindexes an unlisted briefing", (rel) => {
    const src = readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
    expect(src).toMatch(/robots: isBriefingListed\(\w+\)(?: \|\| isKeptInSearch\(row, part\))? \? undefined : \{ index: false, follow: true \}/);
  });
});
