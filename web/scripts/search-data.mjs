/**
 * Writes the two small files that the search of the site (src/lib/site-search) reads about its neighbours, which are not
 * in this app's image:
 *
 *   node scripts/search-data.mjs lessons             src/data/search-lessons.json, from ../belajar/content
 *   node scripts/search-data.mjs atlas <folder>      src/data/search-atlas.json, from a folder with the atlas's two public
 *                                                    files as they are live: /atlas/places.js and /atlas/data/cari.json
 *
 * Only what a visitor can open: of the surahs those that Belajar shows without a switch, of the atlas what is published.
 * lessons.test.ts compares the first with the content. The second is made again after a release of the atlas.
 */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const HERE = import.meta.dirname;
const CONTENT = path.resolve(HERE, "../../belajar/content");
const DATA = path.resolve(HERE, "../src/data");
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/** One record a line, so that a change can be read. */
const lines = (groups) =>
  `{\n${Object.entries(groups)
    .map(([name, rows]) => `"${name}": [\n${rows.map((row) => JSON.stringify(row)).join(",\n")}\n]`)
    .join(",\n")}\n}\n`;

/** The surahs that stand open (DEFAULT_SURAHS in belajar/src/lib/features.ts). */
const SURAHS = ["al-fatihah"];

export function lessons(content = CONTENT) {
  const library = read(path.join(content, "library.json"));
  const list = read(path.join(content, "kosakata/index.json"));
  return {
    // slug, name, number of ayat
    surahs: SURAHS.map((slug) => {
      const { name_id, ayat } = read(path.join(content, `${slug}.json`));
      return [slug, name_id, ayat.length];
    }),
    // surah, number, Arabic, meaning (Kemenag; the marks of its footnotes left out)
    ayat: SURAHS.flatMap((slug) =>
      read(path.join(content, `${slug}.json`)).ayat.map((a) => [slug, a.ayah, a.ar, a.translation.text.replace(/\[\d+\]/g, "")]),
    ),
    // address, title, summary
    concepts: [...library.basics, ...library.concepts].map((c) => [c.id, c.title, c.summary]),
    // Arabic, reading, meaning; the place in the list is its rank
    words: list.rows.map((w) => [w.ar, w.translit, w.id]),
  };
}

export function atlas(folder) {
  const { PLACES } = vm.runInNewContext(
    `${fs.readFileSync(path.join(folder, "places.js"), "utf8").replace(/^export .*$/gm, "")}\n({ PLACES })`,
  );
  const more = read(path.join(folder, "cari.json"));
  const names = Object.fromEntries(PLACES.map((p) => [p.id, p.n]));
  return {
    // id, name, what it is, first year
    places: PLACES.map((p) => [p.id, p.n, p.st ?? "", p.a ?? p.f]),
    // place, year, title, text; the first of a place opens with the place itself
    stories: PLACES.flatMap((p) =>
      [p, ...(p.more ?? [])].filter((s) => s.h).map((s) => [p.id, s.f, s.h, s.t ?? ""]),
    ),
    // place, id, name, year
    events: more.e.flatMap(([id, name, year, , places]) => {
      const place = places.find((p) => names[p]);
      return place ? [[place, id, name, year]] : [];
    }),
    // id, name, first year, last year, what it invites to
    journeys: more.b.map(([id, name, from, to, about]) => [id, name, from, to, about]),
    // id, name, city, time
    buildings: more.r.map(([id, name, city, when]) => [id, name, city, String(when)]),
  };
}

if (process.argv[1] === import.meta.filename) {
  const [what, folder] = process.argv.slice(2);
  if (what !== "lessons" && !(what === "atlas" && folder)) throw new Error("lessons, or atlas <folder>");
  const made = what === "lessons" ? lessons() : atlas(path.resolve(folder));
  const file = path.join(DATA, `search-${what}.json`);
  fs.writeFileSync(file, lines(made));
  console.log(Object.entries(made).map(([name, rows]) => `${rows.length} ${name}`).join(", "), `${fs.statSync(file).size >> 10} KB`);
}
