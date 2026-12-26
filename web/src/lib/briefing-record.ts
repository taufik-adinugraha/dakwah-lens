import { record } from "./progress";

/**
 * Which briefings this browser has opened, kept in localStorage under PROGRESS_KEYS.briefings and
 * never sent anywhere. Opened, not read: a page can't tell the difference, so the progress page
 * doesn't claim it.
 */
export type OpenedBriefing = {
  /** The theme, as the page names it; the address alone has no capitals or ampersand. */
  name: string;
  /** The parts opened, such as "khutbah"; empty when only the briefing itself was. */
  parts: string[];
  /** The last time it was opened, in milliseconds. */
  when: number;
};
export type BriefingRecord = Record<string, OpenedBriefing>;

/** The day it was saved, then its theme or occasion: "2026-12-24-hukum-keadilan". */
const SLUG = /^\d{4}-\d{2}-\d{2}-[a-z0-9-]{2,60}$/;
const PART = /^[a-z]+(-\d)?$/;
/** Years of Thursdays; the oldest ones go first. */
const KEPT = 300;

/** The stored record; an entry that makes no sense is left out. */
export function briefingRecord(raw: string | null): BriefingRecord {
  return Object.fromEntries(
    Object.entries(record(raw)).flatMap(([slug, v]) => {
      if (!SLUG.test(slug) || typeof v !== "object" || v === null) return [];
      const { name, parts, when } = v as Record<string, unknown>;
      if (typeof name !== "string" || !name || typeof when !== "number" || !(when > 0)) return [];
      const known = Array.isArray(parts) ? parts.filter((p): p is string => typeof p === "string" && PART.test(p)) : [];
      return [[slug, { name: name.slice(0, 80), parts: [...new Set(known)], when }]];
    }),
  );
}

/** The record after a briefing, or one part of it, was opened. */
export function openedBriefing(
  rec: BriefingRecord,
  { slug, name, part }: { slug: string; name: string; part?: string | null },
  when: number,
): BriefingRecord {
  const before = rec[slug]?.parts ?? [];
  const parts = part && !before.includes(part) ? [...before, part] : before;
  const all = Object.entries({ ...rec, [slug]: { name, parts, when } });
  return Object.fromEntries(all.sort((a, b) => b[1].when - a[1].when).slice(0, KEPT));
}

/** The opened briefings, the last one first. */
export function openedBriefings(rec: BriefingRecord): Array<OpenedBriefing & { slug: string }> {
  return Object.entries(rec)
    .map(([slug, b]) => ({ slug, ...b }))
    .sort((a, b) => b.when - a.when);
}
