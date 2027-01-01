import { describe, expect, it } from "vitest";

import { parseReference } from "@/lib/kitab-reference";
import type { KitabHit } from "@/lib/kitab-retrieval";

import { answerOf, askedOf, inOrder, passageOf, savedRefs, searchAddress } from "./data";
import { shelfOf, SHELF } from "./shelf";

const hit = (corpus: KitabHit["corpus"], more: Partial<KitabHit> = {}): KitabHit => ({
  corpus,
  id: 7,
  citation: "Kitab 1",
  arabic: "نص",
  translation: "Artinya",
  retrievalSource: "qdrant",
  ...more,
});
const shown = (h: KitabHit, whole = false) => passageOf(h, { locale: "id", saved: false, whole });

describe("what the address asks for", () => {
  it("searches all nineteen kitab unless some are chosen", () => {
    expect(askedOf({ q: " sabar  itu " })).toEqual({ query: "sabar itu", kitab: [...SHELF], open: null, writing: false });
    expect(SHELF).toHaveLength(19);
  });

  it("takes the kitab as one list, as a form without scripts sends them, and lets go what it does not know", () => {
    expect(askedOf({ q: "x", kitab: "bukhari,quran" }).kitab).toEqual(["quran", "bukhari"]);
    expect(askedOf({ q: "x", kitab: ["muslim", "nobody", "quran"] }).kitab).toEqual(["quran", "muslim"]);
    expect(askedOf({ q: "x", kitab: "nobody" }).kitab).toHaveLength(19);
  });

  it("knows an empty page, a word to start from, and one passage", () => {
    expect(askedOf({}).writing).toBe(true);
    expect(askedOf({ q: "  " }).writing).toBe(true);
    expect(askedOf({ tulis: "sabar", kitab: "quran" })).toMatchObject({ query: "sabar", writing: true, kitab: ["quran"] });
    expect(askedOf({ buka: "bn-12", q: "sabar" })).toMatchObject({ open: "bn-12", query: "sabar", writing: false });
  });

  it("keeps a question to 200 letters", () => {
    expect(askedOf({ q: "a".repeat(500) }).query).toHaveLength(200);
  });

  it("writes an address it reads the same way", () => {
    for (const kitab of [["quran", "bukhari"], [...SHELF]] as (typeof SHELF)[]) {
      const address = searchAddress("QS 2:282 & sabar?", kitab);
      const asked = askedOf(Object.fromEntries(new URL(address, "https://x.id").searchParams));
      expect(asked).toMatchObject({ query: "QS 2:282 & sabar?", kitab: [...kitab] });
    }
    expect(searchAddress("sabar", SHELF)).toBe("/kitab?q=sabar");
  });
});

describe("the order of the answers", () => {
  it("goes kitab by kitab, the closest first; the commentary after Qur'an and hadith", () => {
    const hits = [
      hit("tafsir", { score: 0.6 }),
      hit("bukhari", { score: 0.4 }),
      hit("quran", { score: 0.5 }),
      hit("fs", { score: 0.3 }),
      hit("quran", { score: 0.45 }),
      hit("bukhari", { score: 0.55 }),
    ];
    expect(inOrder(hits).map((h) => `${h.corpus} ${h.score}`)).toEqual([
      "bukhari 0.55", "bukhari 0.4", "quran 0.5", "quran 0.45", "tafsir 0.6", "fs 0.3",
    ]);
  });

  it("leaves out rows that only point at another hadith, never one with a text", () => {
    const empty = hit("riyad", { arabic: "", translation: "See previous Hadith" });
    expect(inOrder([empty, hit("riyad", { arabic: "", translation: "" })])).toEqual([]);
    expect(inOrder([{ ...empty, arabic: "نص" }])).toHaveLength(1);
  });
});

describe("a passage", () => {
  it("keeps its texts letter by letter", () => {
    const arabic = "إِنَّ ٱللَّهَ مَعَ ٱلصَّـٰبِرِينَ";
    const p = shown(hit("quran", { arabic, translation: "Sesungguhnya Allah beserta orang-orang yang sabar.", citation: "QS. Al-Baqara: 153", surah: 2, ayah: 153 }));
    expect(p).toMatchObject({ arabic, translation: "Sesungguhnya Allah beserta orang-orang yang sabar.", more: false, language: "id" });
  });

  it("shows the beginning of a very long one, and all of it on its own page", () => {
    const long = hit("umm", { arabic: "كلمة ".repeat(900).trim(), translation: "", citation: "Al-Umm — باب" });
    const short = shown(long);
    expect(short.more).toBe(true);
    expect(short.arabic.length).toBeLessThan(1010);
    expect(short.arabic.endsWith(" …")).toBe(true);
    expect(long.arabic.startsWith(short.arabic.slice(0, -2))).toBe(true);
    expect(shown(long, true)).toMatchObject({ more: false, arabic: long.arabic, chapter: "باب", citation: "Al-Umm" });
  });

  it("cuts a long translation between paragraphs and leaves no bold open", () => {
    const text = `Pertama.\n\n**${"kata ".repeat(500)}**\n\n${"lagi ".repeat(300)}`;
    const p = shown(hit("adab", { translation: text }));
    expect(p.more).toBe(true);
    expect((p.translation.match(/\*\*/g) ?? []).length % 2).toBe(0);
    expect(p.translation.startsWith("Pertama.\n\n")).toBe(true);
  });

  it("has the whole commentary only when it is opened", () => {
    const h = hit("tafsir", { surah: 2, ayah: 278, translation: "a part", fullCommentaryEn: "all of it", citation: "Tafsir Ibn Kathir on 2:278" });
    expect(shown(h)).toMatchObject({ more: true, translation: "a part", verse: "QS 2:278", language: "en" });
    expect(shown(h, true)).toMatchObject({ more: false, translation: "all of it" });
  });

  it("does not show the notes of our own translation work", () => {
    const note = "[Bersambung pada chunk berikutnya — teks sumber Arab terputus pada parsing artefak.]";
    expect(shown(hit("adab", { translation: `Murid menjaga adab. ${note}` })).translation).toBe("Murid menjaga adab.");
    expect(shown(hit("adab", { translation: "Murid [yang baik] menjaga adab." })).translation).toBe("Murid [yang baik] menjaga adab.");
  });

  it("has an address that leads to the same passage", () => {
    const q = (h: KitabHit) => new URL(shown(h).address, "https://x.id").searchParams;
    expect(parseReference(q(hit("quran", { surah: 70, ayah: 5, citation: "QS. Al-Ma'aarij: 5" })).get("q")!)).toEqual({ corpus: "quran", surah: 70, from: 5, to: 5 });
    expect(parseReference(q(hit("muslim", { citation: "Sahih Muslim 926a" })).get("q")!)).toEqual({ corpus: "muslim", number: 926, letter: "a" });
    expect(parseReference(q(hit("bukhari", { citation: "Sahih al-Bukhari 1469" })).get("q")!)).toEqual({ corpus: "bukhari", number: 1469 });
    expect(parseReference(q(hit("riyad", { citation: "Riyad as-Salihin 632" })).get("q")!)).toEqual({ corpus: "riyad", number: 632 });
    expect(parseReference(q(hit("bulugh", { citation: "Bulugh al-Maram 988" })).get("q")!)).toEqual({ corpus: "bulugh", number: 988 });
    expect(q(hit("bn", { id: 120 })).get("buka")).toBe("bn-120");
  });
});

describe("a saved passage", () => {
  it("is known by its citation, and a chapter whose name comes again and again by its number too", () => {
    expect(savedRefs({ corpus: "muslim", citation: "Sahih Muslim 223", id: 1 })).toEqual(["muslim:Sahih Muslim 223"]);
    expect(savedRefs({ corpus: "bn", citation: "Al-Bidayah wan-Nihayah — فصل", id: 9 })).toEqual(["bn-9", "bn:Al-Bidayah wan-Nihayah — فصل"]);
  });

  it("is marked in the answers, also when it was saved in the older way", () => {
    const h = hit("bn", { citation: "Al-Bidayah wan-Nihayah — فصل", id: 9 });
    const saved = (s: Record<string, boolean>) => answerOf({ hits: [h], state: "ok" }, { asked: "words", locale: "id", saved: s }).passages[0].saved;
    expect([saved({}), saved({ "bn-9": true }), saved({ "bn:Al-Bidayah wan-Nihayah — فصل": true })]).toEqual([false, true, true]);
  });
});

describe("the shelf", () => {
  const counts = Object.fromEntries(SHELF.map((c) => [c, 100])) as Parameters<typeof shelfOf>[0];
  it("makes a fuller kitab thicker, and says nothing of a number it does not know", () => {
    const shelf = shelfOf({ ...counts, quran: 6236, ts3: 3, umm: null }, ["quran"], "id");
    const of = (c: string) => shelf.find((b) => b.corpus === c)!;
    expect(of("quran").thick).toBeGreaterThan(of("bukhari").thick);
    expect(of("ts3").thick).toBeGreaterThanOrEqual(0);
    expect(of("umm").count).toBeNull();
    expect(shelf.filter((b) => b.on).map((b) => b.corpus)).toEqual(["quran"]);
  });
});
