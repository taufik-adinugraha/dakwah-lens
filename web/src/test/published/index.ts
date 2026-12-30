/**
 * Texts of the 24 December 2026 edition as the site published them, cut to the first lines of each section: the real
 * shapes of a theme briefing, a Fiqh and a Tafsir edition. For tests only.
 *
 * With READING_TEXTS=<folder> the tests also run over a folder of whole briefings (`out_<theme>.md`).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { FIQH_GROUP, TAFSIR_GROUP } from "@/lib/briefing-data";

export const SAVED = new Date("2026-12-24T03:00:00Z");
const read = (name: string) => readFileSync(path.join(import.meta.dirname, `2026-12-24-${name}.md`), "utf8");

export const EDITION = [
  { id: "1", themeGroup: "Ekonomi & Bisnis", name: "Ekonomi & Bisnis", summaryMd: read("ekonomi-bisnis") },
  { id: "2", themeGroup: FIQH_GROUP, name: FIQH_GROUP, summaryMd: read("fiqh-pekan-ini") },
  { id: "3", themeGroup: TAFSIR_GROUP, name: TAFSIR_GROUP, summaryMd: read("tafsir-pekan-ini") },
].map((b) => ({ ...b, occasionSlug: null, generatedAt: SAVED }));

/** Every briefing below the folder, with the name of its file; none without the folder. */
export function wholeTexts(folder = process.env.READING_TEXTS): [string, string][] {
  if (!folder || !existsSync(folder)) return [];
  return readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((f) => /(^|\/)(out|reply)_[a-z-]+\.md$/.test(f))
    .map((f) => [f, readFileSync(path.join(folder, f), "utf8")]);
}
