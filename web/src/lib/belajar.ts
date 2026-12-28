/**
 * What the home page tells about Belajar's word list. The list belongs to the Belajar app
 * (belajar/content/kosakata/index.json), which is not in this app's image, so its length and its
 * first word are kept here. belajar.test.ts compares them with the list itself.
 */
export const KOSAKATA_WORDS = 4832;

/** The ten words that occur most in the Qur'an, each with its first meaning. */
export const KOSAKATA_TOP = [
  { ar: "مِن", id: "dari", en: "from" },
  { ar: "ٱللَّه", id: "Allah", en: "Allah" },
  { ar: "مَا", id: "apa yang", en: "what, that which" },
  { ar: "لَا", id: "tidak (penafian)", en: "not (negation)" },
  { ar: "فِى", id: "di, dalam", en: "in, within" },
  { ar: "إِنّ", id: "sungguh (penegas)", en: "indeed (emphasis)" },
  { ar: "قَالَ", id: "berkata", en: "say" },
  { ar: "ٱلَّذِى", id: "yang", en: "who, which" },
  { ar: "عَلَىٰ", id: "di atas", en: "upon" },
  { ar: "كَانَ", id: "adalah", en: "was, is" },
] as const;

/** The word that occurs most in the Qur'an. */
export const KOSAKATA_FIRST = KOSAKATA_TOP[0];

/** All words of the Qur'an that the list counts (belajar/content/kosakata/index.json, total_tokens). */
export const KOSAKATA_TOKENS = 74608;

/** Batches of Level 0, the attached parts: they cover no word of the list. */
export const KOSAKATA_LEVEL0_BATCHES = 2;
export const KOSAKATA_BATCH_WORDS = 10;

/** The learning path's levels: which words of the list each one holds and, per batch of ten, how many
 *  words of the Qur'an those ten are (belajar/content/kosakata/path.json). */
export const KOSAKATA_LEVELS: ReadonlyArray<{ n: number; from: number; to: number; tokens: readonly number[] }> = [
  { n: 1, from: 1, to: 100, tokens: [18733, 7031, 4024, 3090, 2549, 1988, 1621, 1420, 1299, 1166] },
  { n: 2, from: 101, to: 300, tokens: [998, 889, 837, 779, 747, 718, 693, 641, 612, 576, 551, 520, 499, 482, 453, 437, 418, 403, 395, 382] },
  { n: 3, from: 301, to: 500, tokens: [369, 353, 344, 326, 310, 297, 286, 280, 272, 266, 257, 249, 240, 232, 228, 220, 217, 210, 206, 200] },
  { n: 4, from: 501, to: 1000, tokens: [197, 190, 182, 180, 176, 170, 170, 161, 160, 158, 150, 150, 149, 140, 140, 140, 131, 130, 130, 121, 120, 120, 120, 120, 111, 110, 110, 110, 110, 104, 100, 100, 100, 100, 100, 95, 90, 90, 90, 90, 90, 90, 90, 82, 80, 80, 80, 80, 80, 80] },
  { n: 5, from: 1001, to: 2000, tokens: [80, 71, 70, 70, 70, 70, 70, 70, 70, 70, 70, 63, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 60, 54, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 41, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 40, 35, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30] },
];

/** The exercises of each ayah of Al-Fatihah, by the end of the id Belajar files them under in the browser
 *  (belajar/content/quiz/al-fatihah.json, belajar/src/lib/autoplay/exercises.ts). */
export const FATIHAH_EXERCISES: ReadonlyArray<readonly string[]> = [
  ["kind", "tap"],
  ["kind", "tap", "sort", "role"],
  ["kind", "tap", "why"],
  ["kind", "tap", "why"],
  ["kind", "tap", "sort"],
  ["kind", "tap", "sort", "role"],
  ["kind", "sort", "role"],
];
