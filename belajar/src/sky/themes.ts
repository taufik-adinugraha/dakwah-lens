import type { Light } from "./light";

/**
 * The object of each theme: [width, height, version]. The pictures are
 * /belajar/langit/tema-<slug>-<siang|malam>[-k].webp, "-k" being the small one. The version goes into the
 * address, so a redrawn object is fetched again.
 */
export const THEME_OBJECTS: Record<string, readonly [number, number, string]> = {
  "aqidah-ibadah": [416, 467, "7f6ec4"],
  "ekonomi-bisnis": [466, 408, "90f17e"],
  fiqh: [467, 400, "a4414e"],
  "hukum-keadilan": [463, 466, "c0fe15"],
  "inspirasi-kisah": [403, 466, "daa798"],
  "kesehatan-kehidupan": [396, 466, "86aa4d"],
  "konflik-geopolitik": [337, 466, "e904eb"],
  "lingkungan-bencana": [297, 466, "8c73d7"],
  "patologi-sosial-digital": [369, 466, "0a92c3"],
  "pekerja-pertanian": [465, 435, "9af200"],
  "pemerintahan-kebijakan": [465, 410, "7932ec"],
  "pendidikan-sdm": [467, 311, "4613e4"],
  "sosial-keluarga": [471, 345, "6b2880"],
  tafsir: [466, 438, "6d3bfe"],
  "teknologi-ai": [467, 383, "db64c9"],
  "toleransi-lintas-iman": [407, 465, "a6a364"],
};

/** Themes whose address (slugifyGroup) is longer than the name of their object. */
const SHORTER: Record<string, string> = {
  "pekerja-pertanian-rakyat": "pekerja-pertanian",
  "inspirasi-kisah-pribadi": "inspirasi-kisah",
  "fiqh-pekan-ini": "fiqh",
  "tafsir-pekan-ini": "tafsir",
};
const nameOf = (slug: string) => SHORTER[slug] ?? slug;

/** The name of the object for `data-benda`; a theme without one gets the scroll. */
export function themeObject(slug: string): string {
  return nameOf(slug) in THEME_OBJECTS ? `tema-${nameOf(slug)}` : "rol";
}

/** The address of a theme's object in a light. */
export function themePicture(slug: string, light: Light, large: boolean): string {
  const name = nameOf(slug);
  const object = THEME_OBJECTS[name];
  if (!object) return `/belajar/langit/rol-${light}.webp`;
  return `/belajar/langit/tema-${name}-${light === "malam" ? "malam" : "siang"}${large ? "" : "-k"}.webp?v=${object[2]}`;
}
