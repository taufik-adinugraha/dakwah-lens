/* The reader against real texts: whatever a week brings, every word of it has to be on the page, in its order.
 * The example pages of sky-preview are read here. More of them (they are not in this public repository):
 *   READING_TEXTS=~/some/folder npx vitest run src/sky/reading
 * reads every briefing below that folder (*.md). */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import Markdown from "react-markdown";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { DELIVERABLE_HEADING_PATTERNS, extractDeliverableSection } from "@/lib/briefing-data";
import { messages, renderSky, textOf } from "@/sky/test/render";

import { closeTanwin, openTanwin } from "../arabic";
import { arrange, shortName, type Piece, type Reading, type ReadingKind, type ReadingNames } from "./arrange";
import { hasLabels, shownLabel, shownNote } from "./labels";
import { ReadingText } from "./ReadingText";

const words = messages.Reading;
const NAMES: ReadingNames = {
  opening: words.opening,
  story: words.story,
  before: words.before,
  first: words.first_sermon,
  sit: words.sit,
  second: words.second_sermon,
  dua: words.dua,
  questions: words.questions,
  costs: words.costs,
};
const kindOf = (part: string): ReadingKind =>
  part.startsWith("artikel")
    ? "fiqh"
    : part.startsWith("tafsir")
      ? "tafsir"
      : part === "genz"
        ? "article"
        : (part as ReadingKind);
const read = (body: string, kind: ReadingKind) => arrange(body, kind, NAMES);
const draw = (reading: Reading) => renderSky(<ReadingText reading={reading} names={NAMES} name="x" />);

const FIXTURES = path.resolve(__dirname, "../../../scripts/sky-preview/fixtures");
type Example = { from: string; part: string; body: string };
const examples: Example[] = readdirSync(FIXTURES)
  .filter((f) => /^deliverable.*\.json$/.test(f))
  .map((f) => {
    const { part, body } = JSON.parse(readFileSync(path.join(FIXTURES, f), "utf8")).props;
    return { from: f, part, body };
  });
const folder = process.env.READING_TEXTS;
if (folder && existsSync(folder))
  for (const file of readdirSync(folder, { recursive: true, encoding: "utf8" })) {
    if (!file.endsWith(".md")) continue;
    const text = readFileSync(path.join(folder, file), "utf8");
    for (const part of Object.keys(DELIVERABLE_HEADING_PATTERNS) as (keyof typeof DELIVERABLE_HEADING_PATTERNS)[]) {
      const found = extractDeliverableSection(text, part);
      if (found) examples.push({ from: `${file} ${part}`, part, body: found.body });
    }
  }
const example = (part: string) => examples.find((e) => e.part === part)!;

/** Without spaces, little pictures and the difference between the two ways to write an open tanwin. */
const letters = (s: string) =>
  openTanwin(s)
    // The book of a source is named as on the shelf (source-name.ts).
    .replace(/Sirah Ibn Hisham — المجلد: الأول \/ /g, "Sirah Ibnu Hisyam, jilid 1")
    .replace(/[\p{Extended_Pictographic}\u200D\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, "")
    .replace(/\s+/g, "");

/** The first words of a paragraph or of an item, up to the end of their label. */
const LABELLED = /^((?:[-*] +|\d+\. +)?(?:\*\*)?)([a-z]+(?: *\([^()\n]*\))? *(?:[.:]|(?=\*\*)))/gim;

/** What is wrong with the page of this text. */
function faults({ part, body }: Example): string[] {
  const reading = read(body, kindOf(part));
  const html = draw(reading);
  const out: string[] = [];
  const own = html.replace(/<(cite|h2|table|section)([^>]*) data-tambahan=""[^>]*>[\s\S]*?<\/\1>/g, "");
  const got = letters(textOf(own));
  // the one thing that is shown in other words: the English labels of a script and a plan of action
  const labels = part === "content" || part === "action";
  const shown = labels ? body.replace(LABELLED, (_, before, label) => before + shownLabel(label)) : body;
  const want = letters(textOf(renderToStaticMarkup(<Markdown>{shown}</Markdown>)));
  if (got !== want) {
    let i = 0;
    while (got[i] === want[i]) i += 1;
    out.push(`reads «${got.slice(i - 20, i + 40)}», the text has «${want.slice(i - 20, i + 40)}»`);
  }
  const stray = textOf(html.replace(/<(\w+)[^>]* lang="ar"[^>]*>[\s\S]*?<\/\1>/g, "")).match(/[\u0600-\u06FF]+/);
  if (stray) out.push(`Arabic that isn't marked as Arabic: ${stray[0]}`);
  const ids = [...html.matchAll(/ id="([^"]*)"/g)].map((m) => m[1]);
  if (new Set(ids).size !== ids.length) out.push("two places with one id");
  for (const { id } of reading.contents)
    if (!ids.includes(id)) out.push(`the contents lead to #${id}, which isn't there`);
  if (closeTanwin(openTanwin(body)) !== body) out.push("a copy would not be the text again");
  return out;
}

const pieces = (reading: Reading): Piece[] =>
  reading.sermons.flatMap((s) => s.parts.flatMap((p) => p.pieces.flatMap((q) => (q.is === "asked" ? q.pieces : [q]))));
const tones = (reading: Reading) => reading.sermons.flatMap((s) => s.parts.flatMap((p) => p.tone ?? []));

describe("the reader", () => {
  it(`shows every word of a text, in its order (${examples.length} texts)`, () => {
    const found = examples.flatMap((e) => faults(e).map((fault) => `${e.from}: ${fault}`));
    expect(found).toEqual([]);
  }, 600_000);

  it("finds both sermons of a khutbah, the sitting between them and the du'a at its end", () => {
    const reading = read(example("khutbah").body, "khutbah");
    expect(reading.sermons).toHaveLength(2);
    expect(reading.contents.map((c) => c.name)).toEqual([
      NAMES.opening,
      NAMES.first,
      NAMES.sit,
      NAMES.second,
      NAMES.dua,
    ]);
    expect(pieces(reading).filter((p) => p.dua?.first)).toHaveLength(1);
    expect(draw(reading)).toContain('id="duduk"');
  });

  it("knows a verse from a hadith, and leads to both where they can be read", () => {
    const html = draw(read(example("kajian").body, "kajian"));
    expect(html).toContain('class="ayat quran"');
    expect(html).toContain('class="ayat hadith"');
    expect(html).toMatch(/<a class="ke-dalil[^"]*" href="\/id\/kitab\?q=[^"]+" rel="nofollow">/);
  });

  it("leads to a verse and to a hadith named in the middle of a sentence", () => {
    const html = draw(
      read("Lihat QS. Al-Baqarah: 153, Sahih Muslim 223 dan Riyadhus Shalihin 25 untuk bekal pekan ini.", "kajian"),
    );
    expect([...html.matchAll(/href="\/id\/kitab\?q=([^"]+)"[^>]*>([^<]+)</g)].map((m) => m[2])).toEqual([
      "QS. Al-Baqarah: 153",
      "Sahih Muslim 223",
      "Riyadhus Shalihin 25",
    ]);
  });

  it("sets questions, lesson, source and costs apart from the text", () => {
    expect(tones(read(example("kajian").body, "kajian"))).toContain("questions");
    expect(tones(read(example("kisah").body, "kisah"))).toEqual(["lesson", "source"]);
    const action = read(example("action").body, "action");
    expect(tones(action)).toContain("costs");
    const costs = action.sermons[0].parts.find((p) => p.costs)!.costs!;
    for (const { amount } of costs) expect(example("action").body.replace(/\./g, "")).toContain(String(amount));
  });

  it("keeps the Arabic source of a story closed, and names its book as the shelf does", () => {
    const html = draw(read(example("kisah").body, "kisah"));
    const source = html.slice(html.indexOf("<details>"), html.indexOf("</details>"));
    expect(source).toMatch(/^<details><summary><h\d>Sumber Asli<\/h\d><\/summary><p><strong>Sirah Ibnu Hisyam, jilid 1</);
    expect(source).toMatch(/<p class="ar" lang="ar" dir="rtl"><strong>ذِكْرُ/);
    expect(html).not.toContain("Ibn Hisham");
  });

  it("gives a script for a video only what is spoken", () => {
    const { spoken } = read(example("content").body, "content");
    expect(spoken.length).toBeGreaterThan(1);
    for (const line of spoken) expect(line).not.toMatch(/^(HOOK|CTA|CAPTION)/i);
  });

  // 30 Dec 2026, owner: HOOK / BODY / CTA and Trigger / Budget are shown in Indonesian; the text keeps its own words.
  it("says the note about AI of a briefing as every page does, and leaves the rest of its words", () => {
    expect(shownNote("*Briefing ini AI-assisted, bukan fatwa otoritatif. Tanggung jawab tetap pada penyusunnya.*")).toBe(
      "*Dibantu AI, bukan fatwa. Tanggung jawab tetap pada penyusunnya.*",
    );
    const own = "*Konten ini disusun dengan bantuan AI dan berupa laporan, bukan fatwa.*";
    expect(shownNote(own)).toBe(own);
  });

  it("shows the English labels of a script and of a plan in Indonesian, with the time in brackets", () => {
    const shown = (body: string, kind: ReadingKind) => textOf(draw(read(body, kind))).replace(/\s+/g, " ").trim();
    const script =
      '**HOOK (5 detik):** "Satu."\n\n**Body (5-60 detik).**\n"Dua. Body: tetap."\n\n**CTA** "Tiga."\n\n**Caption:** Hook tetap.';
    expect(shown(script, "content")).toBe(
      'Pembuka (5 detik): "Satu." Isi (5-60 detik). "Dua. Body: tetap." Ajakan "Tiga." Caption: Hook tetap.',
    );
    expect(read(script, "content").spoken).toEqual(["Satu.", "Dua. Body: tetap.", "Tiga."]);
    const later = script.replace("HOOK", "Pembuka").replace("**Body", "**Isi").replace("CTA", "Ajakan");
    expect(shown(later, "content")).toBe(shown(script, "content"));
    expect(read(later, "content").spoken).toEqual(read(script, "content").spoken);

    const plan =
      "**Trigger.** Banjir di Aceh.\n\n- Cara kerja: bertiga.\n- Budget: teh Rp 40.000.\n- **Budget:** kue Rp 10.000.";
    expect(shown(plan, "action")).toBe(
      "Latar. Banjir di Aceh. Cara kerja: bertiga. Biaya: teh Rp 40.000. Biaya: kue Rp 10.000.",
    );
    expect(shown("**Trigger.** Kisah lama.", "kisah")).toBe("Trigger. Kisah lama.");
    expect([hasLabels("content", "id"), hasLabels("content", "en")]).toEqual([true, false]);
  });

  it("leaves a text it doesn't understand as it is", () => {
    const plain =
      "Satu paragraf saja.\n\n- butir\n- butir lain\n\n1. langkah\n\n> kutipan\n\n```\nkode\n```\n\n---\n\nHabis.";
    for (const kind of ["khutbah", "kajian", "kisah", "home", "action", "fiqh", "article"] as ReadingKind[]) {
      const reading = read(plain, kind);
      expect(reading.contents).toEqual([]);
      const html = draw(reading);
      for (const tag of ["<p>", "<ul>", "<ol", "<blockquote>", "<pre>", "<hr/>"]) expect(html).toContain(tag);
    }
    expect(textOf(draw(read("", "kajian")))).toBe("");
  });

  it("names a chapter without its number and its minutes", () => {
    expect(shortName("Poin Pertama: Duduk di Sebelah Anak")).toBe("Duduk di Sebelah Anak");
    expect(shortName("Langkah 2 — Kenapa orang tua temanku pisah? (6 menit).")).toBe("Kenapa orang tua temanku pisah?");
    expect(shortName("Percakapan 3 (opsional) — Bangku yang kosong")).toBe("Bangku yang kosong");
    expect(shortName("Sesi Tanya Jawab")).toBe("Sesi Tanya Jawab");
  });
});
