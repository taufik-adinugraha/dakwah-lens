/**
 * The open tanwin (the mushaf's two slanted strokes before idgham and ikhfa) as Amiri can draw it.
 *
 * The Qur'an text the module quotes writes it as the ordinary tanwin followed by a small meem on the
 * other side of the letter: U+064B or U+064C with the LOW meem U+06ED, U+064D with the HIGH meem U+06E2.
 * A font made for that text turns the pair into the open tanwin; Amiri draws the meem, a sign the mushaf
 * does not have there. Unicode has the open tanwin itself, and Amiri has its glyphs: U+08F0 (fathatan),
 * U+08F1 (dammatan), U+08F2 (kasratan).
 *
 * The other three pairs are iqlab, where the mushaf does write a small meem: U+064B and U+064C with the
 * HIGH meem, U+064D with the LOW one. They stay as they are.
 *
 * For DISPLAY only: call it where the text is drawn. What is stored, compared with a source or used as a
 * key keeps its own letters. The code points are written as escapes on purpose.
 *
 * A GUARD, not a repair, as of 2026-12-29: no text the module draws carries such a pair. Its Qur'an text
 * is Tanzil's, which has the plain tanwin there; only the inheritance records' second copy
 * (`ar_quran_json`, kept to compare, drawn nowhere) has the pairs. The inheritance pages draw their
 * passages through it all the same, and openTanwin.test.ts fails when any other text brings one in.
 */
const OPEN: Record<string, string> = {
  "\u064B\u06ED": "\u08F0",
  "\u064C\u06ED": "\u08F1",
  "\u064D\u06E2": "\u08F2",
};
const PAIR = /\u064B\u06ED|\u064C\u06ED|\u064D\u06E2/g;

export const openTanwin = (text: string): string => text.replace(PAIR, (pair) => OPEN[pair]);
