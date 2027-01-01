/**
 * Writes what the progress page knows of Belajar and the atlas into src/sky/pages/dashboard/content.json: the words of the
 * first level with their meaning and voice, the first word of every later batch, and the ayahs of Al-Fatihah; and into
 * src/sky/places.json the places one can enter: id, name, longitude, latitude. All of it is copied from their own files,
 * nothing is typed here.
 *
 *   node scripts/progress-data.mjs <index of the atlas's lands>
 *
 * The index is /atlas/terrain/index.json of the atlas that is online. content.test.ts compares the file with its sources.
 */
import fs from "node:fs";
import path from "node:path";

const web = path.resolve(import.meta.dirname, "..");
const json = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const belajar = (name) => json(path.join(web, "../belajar/content", name));

const { rows } = belajar("kosakata/index.json");
const { levels, parts } = belajar("kosakata/path.json");
const [attached, first, ...later] = levels;
const enter = new Set(json(process.argv[2]));

const content = {
  // Level 0, the attached parts: the first one of each batch
  parts: attached.batches.map((b) => parts[b[0]].ar),
  // Level 1 in the order it is learned: the word, how often it occurs, its voice, its first meaning
  words: first.batches.flat().map((rank) => {
    const { ar, count, v, id, en } = rows[rank - 1];
    return [ar, count, v, id.split(";")[0], en.split(";")[0]];
  }),
  // Levels 2 to 5: the first word of each batch
  first: later.map((level) => level.batches.map((b) => rows[b[0] - 1].ar)),
  ayahs: belajar("al-fatihah.json").ayat.map((a) => a.ar),
};
const places = json(path.join(web, "public/atlas-globe/dunia.json"))
  .places.filter((p) => enter.has(p.i))
  .map((p) => [p.i, p.n, ...p.c]);
const write = (name, text) => fs.writeFileSync(path.join(web, "src/sky", name), `${text}\n`);
write("pages/dashboard/content.json", JSON.stringify(content).replace(/^\{|,(?="\w+":\[)/g, "$&\n"));
write("places.json", `[\n${places.map((p) => JSON.stringify(p)).join(",\n")}\n]`);
console.log(`${content.words.length} words, ${places.length} places`);
