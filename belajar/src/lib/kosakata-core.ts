/**
 * The vocabulary list's pure parts: paging and the coverage figures (the search is kosakata-search.ts).
 * No file access, so the tests can run them on the real data; src/lib/kosakata.ts reads the files.
 */
import type { KosakataVoice } from "@/content/kosakata-schema";
import type { Clip } from "@/content/schema";

/** Words on one page of the list, and in one file of content/kosakata (pipeline/kosakata.py). */
export const PAGE_SIZE = 100;
/** The "how far does this take you" figures. */
export const MILESTONES = [100, 300, 500, 1000, 2000] as const;

/** Page of the list that holds `rank`. */
export const pageOfRank = (rank: number) => Math.ceil(rank / PAGE_SIZE);

export const pageCount = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));

/** `?hal=` as a page number; anything malformed or out of range is the first page. */
export function parsePage(raw: unknown, total: number): number {
  const n = typeof raw === "string" && /^[1-9]\d{0,3}$/.test(raw) ? Number(raw) : 1;
  return n <= pageCount(total) ? n : 1;
}

/**
 * Which page of the list an address names, for search engines (docs/belajar-plan.md L42). The list
 * answers many addresses with the same hundred words: `parsePage` gives the first page for a `hal`
 * that is malformed or beyond the last page, the form's empty `?q=` shows the first page too, and a
 * repeated `hal` is read as its first value. Left alone, each of them would be one more near-copy of
 * a list page in the index. So only an address that names a real page — no `hal` (the first page), or one
 * `hal` that is a plain number from 1 to the last page, and no `q` — is a page of the list, and
 * the page says it is (`{ page }`, its canonical being `?hal=<page>`); every other address is `null`:
 * a search (`q`) or a variant, `noindex` and with no canonical. `pages` is the last page's number, or null
 * where it is not at hand (the proxy, which must not load the list): then only the address's shape is checked.
 * One rule for the page's metadata, the proxy's header and the sitemap, so they cannot drift apart.
 */
export function listAddress(hal: readonly string[], q: readonly string[], pages: number | null): { page: number } | null {
  if (q.length > 0 || hal.length > 1) return null;
  if (hal.length === 0) return { page: 1 };
  if (!/^[1-9]\d{0,3}$/.test(hal[0])) return null;
  const page = Number(hal[0]);
  return pages !== null && page > pages ? null : { page };
}

/** The rows of one page. */
export function pageRows<T>(rows: readonly T[], page: number): readonly T[] {
  return rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
}

/** A word's rank from its URL; null unless it is a plain number within the list. */
export function parseRank(raw: unknown, total: number): number | null {
  const n = typeof raw === "string" && /^[1-9]\d{0,4}$/.test(raw) ? Number(raw) : 0;
  return n >= 1 && n <= total ? n : null;
}

/** The file that holds `rank` (pipeline/kosakata.py file_for_rank). */
export const wordsFileName = (rank: number) => `words-${String(pageOfRank(rank)).padStart(3, "0")}.json`;

/** The file that holds a surah's cited ayat (pipeline/kosakata.py file_for_sura). */
export const ayatFileName = (surah: number) => `ayat-${String(surah).padStart(3, "0")}.json`;

/**
 * A gloss as it is compared: lowercase, no diacritics, no quotes. The same rule as pipeline/kosakata.py
 * fold, which folded the glosses in a row's `s`. How a search compares the Arabic and the
 * transliteration is in kosakata-search.ts.
 */
export function foldSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .replace(/[‘’'`]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

/** Our copy of Quran.com's recording of the word at `loc` (pipeline/kosakata_voice.py url_of). */
export function voiceUrl(loc: string): string {
  const [s, a, w] = loc.split(":").map((n) => n.padStart(3, "0"));
  return `/belajar/media/narration/quran-com/wbw/${s}_${a}_${w}.mp3`;
}

/** What a list row plays, from its `v` ("<loc> <start> <end>"): the word's place and its clip. */
export function rowVoice(v: string): { loc: string; clip: Clip } {
  const [loc, start, end] = v.split(" ");
  return { loc, clip: { url: voiceUrl(loc), start: Number(start), end: Number(end), source: "quran.com" } };
}

/** What a word page plays. */
export const wordClip = (voice: KosakataVoice): Clip => ({ url: voice.url, start: voice.start, end: voice.end, source: "quran.com" });

/** "2:30:2" as its surah, ayah and word numbers. */
export function placeOf(loc: string): { surah: string; ayah: number; word: number } {
  const [surah, ayah, word] = loc.split(":");
  return { surah, ayah: Number(ayah), word: Number(word) };
}

/** A basis-point share as a percentage with one decimal: 5750 → 57.5. */
export const percent = (cum: number) => Math.round(cum / 10) / 10;
