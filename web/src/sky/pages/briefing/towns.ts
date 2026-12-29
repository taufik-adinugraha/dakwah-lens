// 500 towns and districts with their place on public/langit/nusantara.webp, in percent. Places: GeoNames (CC BY 4.0).
import TOWNS from "./towns.json";

export type Town = { name: string; x: number; y: number };

const PLACES = TOWNS as unknown as Record<string, [number, number]>;

/** The word before the name of a town. Without one of these it may be somebody's name, a newspaper's ("Tribun Medan")
 *  or an ordinary word ("Batu", "Serang", "Malang"). */
const BEFORE =
  /(?<![\p{L}-])(?:di|dari|ke|asal|warga|antara|kota|kabupaten|pemkab|pemkot|bupati|wali kota|wakil bupati|dprd|polres|polresta|polrestabes|kejari|rsud|rutan|lapas|dinas \p{L}+)\s+/giu;
const NAME = /^(?:(?:Kota|Kabupaten|Kab\.)\s+)?(\p{Lu}[\p{L}-]*(?:\s+\p{Lu}[\p{L}-]*){0,3})/u;
const PAPER = /^\s+(?:Post?|Ekspres|Express|News|Today|Raya)\b/;

/** The longest beginning of these words that is a town. */
function townAt(text: string): { name: string; length: number } | null {
  const found = NAME.exec(text);
  if (!found) return null;
  const start = found[0].length - found[1].length;
  const words = found[1].split(/\s+/);
  for (let n = words.length; n > 0; n -= 1) {
    const name = words.slice(0, n).join(" ");
    if (!PLACES[name.toLowerCase().replace(/[^a-z]/g, "")]) continue;
    const length =
      start +
      found[1]
        .split(/(\s+)/)
        .slice(0, 2 * n - 1)
        .join("").length;
    return PAPER.test(text.slice(length)) ? null : { name, length };
  }
  return null;
}

/**
 * The towns and regencies a text speaks of, from west to east, with their place on the drawn map (percent of its width
 * and height). Only names that surely are a place: better one too few than a light in the wrong spot.
 */
export function townsIn(text: string): Town[] {
  const found = new Map<string, Town>();
  for (const match of text.matchAll(BEFORE)) {
    let at = match.index + match[0].length;
    // "di Medan, Bantul, dan Manado": the names go on.
    for (;;) {
      const town = townAt(text.slice(at));
      if (!town) break;
      const key = town.name.toLowerCase().replace(/[^a-z]/g, "");
      const [x, y] = PLACES[key];
      if (!found.has(key)) found.set(key, { name: town.name, x, y });
      at += town.length;
      const next = /^(?:,\s+dan|,|\s+dan)\s+/.exec(text.slice(at));
      if (!next) break;
      at += next[0].length;
    }
  }
  return [...found.values()].sort((a, b) => a.x - b.x);
}
