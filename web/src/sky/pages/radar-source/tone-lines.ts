import type { ToneName } from "../radar/data";

export const TONES: readonly ToneName[] = ["positive", "neutral", "negative"];

/** A small line for each tone, beside its colour: a wave, a flat line, three strokes. */
export const TONE_LINES: Record<ToneName, string> = {
  positive: "M2 11C6 11 7 3 11 3s4 8 8 8",
  neutral: "M2 7H19",
  negative: "M5 2 3 12M12 2 10 12M19 2 17 12",
};
