import { parseReference, surahName } from "@/lib/kitab-reference";

/** The volumes as the citations of the Arabic kitab count them. */
const VOLUME: Record<string, number> = { الأول: 1, الثاني: 2 };

/**
 * The name of a source for the eye, spelled one way on the whole website: the database has "Sirah Ibn Hisham", "Tafsir Ibn
 * Kathir on 4:1" and "QS. An-Nisaa: 1", the shelf and the texts "Sirah Ibnu Hisyam", "Tafsir Ibnu Katsir 4:1" and
 * "QS. An-Nisa': 1". What is looked up or saved keeps the spelling of the database, and a finished text its own.
 */
export function sourceForEye(cite: string, locale: string): string {
  const short = cite.replace(/^(Tafsir .+) on (?=\d)/, "$1 ");
  if (locale === "en") return short;
  return short
    .replace(/\bIbn Hisham\b/g, "Ibnu Hisyam")
    .replace(/\bIbn Kathir\b/g, "Ibnu Katsir")
    .replace(/\bQS\. ([^:]+)(?=: \d)/g, (whole, name) => {
      const ref = parseReference(`QS. ${name}: 1`);
      return (ref?.corpus === "quran" && `QS. ${surahName(ref.surah)}`) || whole;
    });
}

/**
 * "Sirah Ibn Hisham — المجلد: الأول / ذِكْرُ …": the book with its volume in our letters, and the Arabic chapter by
 * itself. Null for everything that isn't a book followed by an Arabic chapter.
 */
export function bookAndChapter(cite: string, locale: string): { book: string; chapter: string } | null {
  const found = /^([^\u0600-\u06FF]*\p{L}[^\u0600-\u06FF]*?)\s+—\s+(?:المجلد:\s*(\S+)\s*\/\s*)?([\u0600-\u06FF][^]*)$/u.exec(
    cite.trim(),
  );
  if (!found) return null;
  const [, name, volume, chapter] = found;
  const book = sourceForEye(name, locale);
  if (!volume) return { book, chapter };
  const n = VOLUME[volume];
  return n
    ? { book: `${book}, ${locale === "en" ? "volume" : "jilid"} ${n}`, chapter }
    : { book, chapter: `المجلد: ${volume} / ${chapter}` };
}
