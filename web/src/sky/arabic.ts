/**
 * Our Qur'an text writes the open tanwin as two signs: the tanwin and a small meem (U+06ED, U+06E2).
 * Fonts draw that second sign as a little meem, which in the mushaf means iqlab, another way of
 * reading. Unicode has the open tanwin as one sign, and that is what has to be drawn. A real iqlab is
 * written with the other meem (U+064C U+06E2, U+064D U+06ED) and stays as it is.
 *
 * For what is shown on the screen only: never store, copy or search the result.
 */
const OPEN: Record<string, string> = {
  "\u064B\u06ED": "\u08F0",
  "\u064C\u06ED": "\u08F1",
  "\u064D\u06E2": "\u08F2",
};

export function openTanwin(text: string): string {
  return text.replace(/\u064B\u06ED|\u064C\u06ED|\u064D\u06E2/g, (pair) => OPEN[pair]);
}

/** The way back, for a copy taken from what is drawn. Our texts never write the open tanwin as one sign. */
export function closeTanwin(text: string): string {
  return text.replace(/[\u08F0-\u08F2]/g, (sign) => CLOSED[sign]);
}
const CLOSED = Object.fromEntries(Object.entries(OPEN).map(([pair, sign]) => [sign, pair]));
