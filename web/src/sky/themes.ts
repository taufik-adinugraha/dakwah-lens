import type { Light } from "./light";

/**
 * The object of each theme: [width, height, version]. The pictures are
 * /langit/tema-<slug>-<siang|malam>[-k].webp, "-k" being the small one. The version goes into the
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

/** The name of the object for `data-benda`; a theme without one gets the scroll. */
export function themeObject(slug: string): string {
  return slug in THEME_OBJECTS ? `tema-${slug}` : "rol";
}

/** The address of a theme's object in a light. */
export function themePicture(slug: string, light: Light, large: boolean): string {
  const object = THEME_OBJECTS[slug];
  if (!object) return `/langit/rol-${light}.webp`;
  return `/langit/tema-${slug}-${light === "malam" ? "malam" : "siang"}${large ? "" : "-k"}.webp?v=${object[2]}`;
}
