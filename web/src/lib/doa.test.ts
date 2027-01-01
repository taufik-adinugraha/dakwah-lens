import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  anchorsOf,
  DOA_LIBRARY_UPDATED,
  type Dua,
  duaAnchor,
  DUAS,
  duasForTopic,
  hrCitation,
  once,
  PRAYERS,
  PUBLISHED,
  samePrayer,
  sourceLine,
  sourcesOf,
  TOPICS,
} from "./doa";

const webPath = fileURLToPath(new URL("../data/dua-library.json", import.meta.url));
const apiPath = fileURLToPath(
  new URL("../../../api/src/api/data/dua_library.json", import.meta.url),
);

type Entry = {
  citation: string;
  corpus: string;
  arabic: string;
  translation_id: string;
  tags?: string[];
};

describe("du'a library (web copy)", () => {
  // The same check as scripts/check-doa-parity.mjs, in the suite the deploy
  // runs. The script existed but nothing ran it: #190 dropped two du'a from
  // the API copy on 2026-12-10 and the /doa pages kept publishing them.
  it("matches the API copy on every shared field, by position", () => {
    const api = JSON.parse(readFileSync(apiPath, "utf8")) as Entry[];
    expect(DUAS.length).toBe(api.length);
    api.forEach((a, i) => {
      const w = DUAS[i];
      expect({ i, citation: w.citation, corpus: w.corpus }).toEqual({
        i,
        citation: a.citation,
        corpus: a.corpus,
      });
      expect(w.arabic).toBe(a.arabic);
      expect(w.translation_id).toBe(a.translation_id);
      expect(w.tags ?? []).toEqual(a.tags ?? []);
    });
  });

  it("transliterates every du'a", () => {
    expect(DUAS.filter((d) => !d.transliteration?.trim())).toEqual([]);
  });

  // The sitemap's lastmod for /doa comes from DOA_LIBRARY_UPDATED. Changing
  // the data means bumping the date and this hash together.
  it("pins the data's hash to DOA_LIBRARY_UPDATED", () => {
    const sha = createHash("sha256").update(readFileSync(webPath)).digest("hex");
    expect({ sha, updated: DOA_LIBRARY_UPDATED }).toEqual({
      sha: "7b04ceda6bc81f6f7a1f72626934eb07dc31658b926769201fdfd52f80cda879",
      updated: "2026-12-31",
    });
  });

  it("gives every du'a a unique anchor", () => {
    const anchors = DUAS.map(duaAnchor);
    expect(anchors.every((a) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a))).toBe(true);
    expect(new Set(anchors).size).toBe(DUAS.length);
  });

  it("formats citations the way readers search them", () => {
    const by = (c: string) => DUAS.find((d) => d.citation === c)!;
    expect(hrCitation(by("Sahih al-Bukhari 428"))).toBe("HR. Bukhari no. 428");
    expect(duaAnchor(by("Sahih al-Bukhari 428"))).toBe("bukhari-428");
    const muslim = DUAS.find((d) => d.corpus === "muslim")!;
    expect(hrCitation(muslim)).toMatch(/^HR\. Muslim no\. \d+[a-z]?$/);
  });

  it("publishes no empty topic", () => {
    for (const t of TOPICS) expect(duasForTopic(t.slug).length).toBeGreaterThan(0);
  });
});

// The texts below are those of the library, with one sign or letter taken away or changed by the test itself.
describe("the same prayer from two books", () => {
  const by = (c: string) => DUAS.find((d) => d.citation === c)!;
  const text = by("Sahih Muslim 2696").arabic;
  const FATHA = "\u064e";
  const KASRA = "\u0650";
  const SHADDA = "\u0651";

  it("is the same when only spaces, punctuation, direction marks or the order of shadda and vowel differ", () => {
    expect(samePrayer(text, text.replace(/ /g, "  \u200f").replace("  ", "، ").concat("."))).toBe(true);
    const turned = text.replace(new RegExp(`${SHADDA}([\u064b-\u0650])|([\u064b-\u0650])${SHADDA}`, "g"), (all) => [...all].reverse().join(""));
    expect(turned).not.toBe(text);
    expect(samePrayer(text, turned)).toBe(true);
  });

  it("is the same when one of them has no sign where the other has one", () => {
    expect(samePrayer(text, text.replace(FATHA, ""))).toBe(true);
    expect(samePrayer(text.replace(KASRA, ""), text.replace(FATHA, ""))).toBe(true);
  });

  it("isn't the same with another vowel, or with a shadda the other hasn't on a letter with a vowel", () => {
    expect(samePrayer(text, text.replace(FATHA, KASRA))).toBe(false);
    expect(samePrayer(text, text.replace(new RegExp(`${SHADDA}(?=${FATHA})|(?<=${FATHA})${SHADDA}`), ""))).toBe(false);
  });

  it("isn't the same with another letter, one more or one less", () => {
    const last = text.search(/\p{L}\P{L}*$/u);
    expect(samePrayer(text, text.slice(0, last))).toBe(false);
    expect(samePrayer(text, `${text}${text[last]}`)).toBe(false);
    expect(samePrayer(text, text.slice(0, last) + text[text.search(/\p{L}/u)])).toBe(false);
  });

  it("is the same when a yā' is typed without its dots, and nothing else can be meant", () => {
    // Real pairs: "to me" with a kasra before it, "over me" with its shadda, "my world" with its vowel,
    // and inside a word, "thing", with the same sukun in both.
    for (const [one, other] of [
      ["Sahih al-Bukhari 3477", "Riyad as-Salihin 36"],
      ["Sahih al-Bukhari 6306", "Bulugh al-Maram 1755"],
      ["Sahih Muslim 2720", "Riyad as-Salihin 1472"],
      ["Sahih Muslim 2680a", "Riyad as-Salihin 585"],
      ["Sahih Muslim 1828a", "Riyad as-Salihin 654"],
      ["Sahih Muslim 2719a", "Riyad as-Salihin 1476"],
    ])
      expect(samePrayer(by(one).arabic, by(other).arabic), one).toBe(true);
  });

  it("never takes 'to' for 'to me', nor 'over' for 'over me'", () => {
    const [ILA, ILAYYA] = ["إِلَى", "إِلَيَّ"];
    const [ALA, ALAYYA] = ["عَلَى", "عَلَيَّ"];
    for (const [word, me] of [[ILA, ILAYYA], [ALA, ALAYYA]]) {
      expect(samePrayer(word, me)).toBe(false);
      // Without its signs the second could still be "to me": that isn't enough to call them one.
      expect(samePrayer(word, me.replace(/[\u064e\u0651]+$/, ""))).toBe(false);
      expect(samePrayer(word.replace(/\p{M}/gu, ""), me.replace(/\p{M}/gu, ""))).toBe(false);
      // The same word with the same signs, typed without the dots.
      expect(samePrayer(me, me.replace("\u064a", "\u0649"))).toBe(true);
      expect(samePrayer(word, word)).toBe(true);
    }
    // Without a sign on it only at the end of a word; inside one it needs the same sign in both.
    expect(samePrayer("فِي", "فِى")).toBe(true);
    expect(samePrayer("فِيهِ", "فِىهِ")).toBe(false);
    expect(samePrayer("شَيْء", "شَىْء")).toBe(true);
    for (const other of ["شَىء", "شَىَء"]) expect(samePrayer("شَيْء", other)).toBe(false);
  });

  it("stands apart from both when it contradicts one of them, whatever a third leaves open", () => {
    const like = (arabic: string): Dua => ({ ...by("Sahih Muslim 2696"), arabic });
    const three = [text, text.replace(FATHA, ""), text.replace(FATHA, KASRA)].map(like);
    expect(once(three).map(({ entries }) => entries.length)).toEqual([2, 1]);
  });

  it("is shown once, whole, as the higher book has it, with the sources and topics of all", () => {
    const seen = PRAYERS.flatMap(({ entries }) => entries);
    // No entry is lost or stands in two prayers, and none of the texts is changed.
    expect(seen).toHaveLength(DUAS.length);
    expect(new Set(seen)).toEqual(new Set(DUAS));
    const rank = ({ corpus }: Dua) => ({ quran: 0, bukhari: 1, muslim: 2 })[corpus] ?? 3;
    for (const d of PRAYERS) {
      const [first, ...others] = d.entries;
      expect(DUAS).toContain(first);
      expect([d.citation, d.arabic, d.translation_id, d.transliteration]).toEqual([first.citation, first.arabic, first.translation_id, first.transliteration]);
      for (const other of others) {
        expect(rank(other), sourceLine(d)).toBeGreaterThanOrEqual(rank(first));
        expect(samePrayer(first.arabic, other.arabic), sourceLine(d)).toBe(true);
      }
      expect(new Set(d.tags)).toEqual(new Set(d.entries.flatMap(({ tags }) => tags)));
    }
    // Reading it a second time finds nothing more to put together.
    expect(once(PRAYERS)).toHaveLength(PRAYERS.length);
  });

  it("is what it is in the library of today", () => {
    const more = PRAYERS.filter(({ entries }) => entries.length > 1);
    expect([DUAS.length, PRAYERS.length, more.length, PUBLISHED.length]).toEqual([321, 282, 34, 194]);
    expect(more.map(sourceLine)).toEqual(
      expect.arrayContaining([
        "Sahih Muslim 2696 dan Riyadhus Shalihin 1414",
        "Sahih al-Bukhari 445 dan Sahih al-Bukhari 477",
        "Sahih al-Bukhari 834, Sahih al-Bukhari 6326, dan Bulughul Maram 387",
        "Sahih al-Bukhari 3477, Riyadhus Shalihin 36, dan Riyadhus Shalihin 645",
      ]),
    );
    expect(sourcesOf([more.find((d) => sourceLine(d).includes("1414"))!])).toEqual(["Sahih Muslim", "Riyadhus Shalihin"]);
  });

  it("stands once in every topic of its books, where an old link to any of them still leads", () => {
    for (const { slug } of TOPICS) {
      const places = duasForTopic(slug).flatMap(anchorsOf);
      expect(new Set(places).size).toBe(places.length);
      for (const d of DUAS.filter(({ tags }) => tags.includes(slug))) expect(places).toContain(duaAnchor(d));
    }
  });
});
