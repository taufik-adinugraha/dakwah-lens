/**
 * A translation without its footnote markers ("pembalasan.[1]" → "pembalasan."), for the places that show the
 * sentence but not the notes: a surah's list of ayat and the share cards. The notes and their markers are on
 * the ayah's own page. No other letter changes.
 */
export const withoutFootnoteMarks = (text: string): string =>
  text
    .replace(/\s*\[\d+\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
