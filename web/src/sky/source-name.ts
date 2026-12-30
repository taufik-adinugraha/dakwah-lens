/** The volumes as the citations of the Arabic kitab count them. */
const VOLUME: Record<string, number> = { الأول: 1, الثاني: 2 };

/**
 * The name of a source for the eye, spelled one way on the whole website: the database has "Sirah Ibn Hisham", the
 * shelf and the texts "Sirah Ibnu Hisyam". What is looked up or saved keeps the spelling of the database.
 */
export const sourceForEye = (cite: string, locale: string) =>
  locale === "en" ? cite : cite.replace(/\bIbn Hisham\b/g, "Ibnu Hisyam");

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
