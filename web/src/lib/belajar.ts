/**
 * What the home page tells about Belajar's word list. The list belongs to the Belajar app
 * (belajar/content/kosakata/index.json), which is not in this app's image, so its length and its
 * first word are kept here. belajar.test.ts compares them with the list itself.
 */
export const KOSAKATA_WORDS = 4832;

/** The word that occurs most in the Qur'an, with its first meaning. */
export const KOSAKATA_FIRST = { ar: "مِن", id: "dari", en: "from" } as const;
