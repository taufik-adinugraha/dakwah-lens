import type { KitabCorpus, KitabCounts } from "@/lib/kitab-retrieval";

/** The nineteen kitab as they stand: the Qur'an and the hadith first, then the rest from thick to thin. */
export const ROWS: readonly (readonly KitabCorpus[])[] = [
  ["quran", "bukhari", "muslim", "riyad", "bulugh"],
  ["tafsir", "bn", "umm", "fs", "hs", "sirah", "fqarib"],
  ["fmuin", "adab", "syamail", "nashaih", "bidayat", "aqidah", "ts3"],
];
export const MAIN = ROWS[0];
export const SHELF: readonly KitabCorpus[] = ROWS.flat();

const LEATHER: Record<KitabCorpus, string> = {
  quran: "#0b5a45",
  bukhari: "#57297a",
  muslim: "#3f4d17",
  riyad: "#7d1f2d",
  bulugh: "#80420f",
  tafsir: "#6d1b52",
  bn: "#17407f",
  umm: "#0c5b6d",
  fs: "#7d1f2d",
  hs: "#80420f",
  sirah: "#6d1b52",
  fqarib: "#17407f",
  fmuin: "#0c5b6d",
  adab: "#0b5a45",
  syamail: "#57297a",
  nashaih: "#3f4d17",
  bidayat: "#17407f",
  aqidah: "#0c5b6d",
  ts3: "#0b5a45",
};

export type Unit = "ayat" | "hadith" | "part";
export const unitOf = (corpus: KitabCorpus): Unit =>
  corpus === "quran" ? "ayat" : MAIN.includes(corpus) ? "hadith" : "part";

const INDONESIAN: readonly KitabCorpus[] = [
  "quran", "muslim", "bidayat", "nashaih", "fqarib", "adab", "aqidah", "ts3", "syamail",
];
const ENGLISH: readonly KitabCorpus[] = ["quran", "muslim", "bukhari", "riyad", "bulugh", "tafsir"];

/** The language its translation has for this reader; "ar": there is none, only the Arabic. */
export function languageOf(corpus: KitabCorpus, locale: "id" | "en"): "id" | "en" | "ar" {
  if (locale === "id" && INDONESIAN.includes(corpus)) return "id";
  return ENGLISH.includes(corpus) ? "en" : "ar";
}

export type ShelfBook = {
  corpus: KitabCorpus;
  /** How many passages stand in it; null: not known right now, so nothing is said about it. */
  count: number | null;
  language: "id" | "en" | "ar";
  leather: string;
  /** How thick it is, 0 to 1: the more in it, the thicker, by ever smaller steps. */
  thick: number;
  /** It is searched. */
  on: boolean;
};

export function shelfOf(counts: KitabCounts, on: readonly KitabCorpus[], locale: "id" | "en"): ShelfBook[] {
  return SHELF.map((corpus) => {
    const count = counts[corpus] ?? null;
    const thick = count === null ? 0.5 : Math.min(1.05, Math.max(0, 0.2877 * Math.log10(Math.max(1, count)) - 0.132));
    return {
      corpus,
      count,
      language: languageOf(corpus, locale),
      leather: LEATHER[corpus],
      thick: Math.round(thick * 100) / 100,
      on: on.includes(corpus),
    };
  });
}
