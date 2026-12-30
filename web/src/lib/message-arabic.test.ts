import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import en from "../../messages/en.json";
import id from "../../messages/id.json";

/*
 * The Arabic that stands in the message files. It is copied from our own library, letter by letter, never typed: until
 * 30 December 2026 "Tentang Kami" quoted Sahih Muslim 1631 in words that are not Muslim's (a visitor saw it). Every text
 * names its source here; a new one needs a line of its own.
 */
type Texts = Record<string, unknown>;

/** The ends of the verses, found again in Belajar's text of the Qur'an. */
const VERSES: Record<string, [surah: number, ayah: number]> = {
  "Daleel.verse_1_arabic": [16, 125],
  "Daleel.verse_2_arabic": [3, 104],
  "Preview.brief_daleel_arabic": [2, 195],
  "About.daleel_2_arabic": [58, 11],
  "Privacy.closing_arabic": [64, 17],
};
/** As the library has them (kitab collections "muslim" and "bukhari", read on 30 December 2026). */
const HADITH: Record<string, [source: string, text: string]> = {
  "About.daleel_1_arabic": ["Muslim 1631", "إِذَا مَاتَ الإِنْسَانُ انْقَطَعَ عَنْهُ عَمَلُهُ إِلاَّ مِنْ ثَلاَثَةٍ إِلاَّ مِنْ صَدَقَةٍ جَارِيَةٍ أَوْ عِلْمٍ يُنْتَفَعُ بِهِ أَوْ وَلَدٍ صَالِحٍ يَدْعُو لَهُ"],
  "About.daleel_3_arabic": ["Bukhari 5027", "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ"],
  "Daleel.verse_3_arabic": ["Muslim 2406", "فَوَاللَّهِ لأَنْ يَهْدِيَ اللَّهُ بِكَ رَجُلاً وَاحِدًا خَيْرٌ لَكَ مِنْ أَنْ يَكُونَ لَكَ حُمْرُ النَّعَمِ"],
};
/** Words of our own under the terms of use, no quotation. */
const OURS = ["Terms.closing_arabic"];

/** Every text with a run of Arabic, under "<group>.<key>". */
function arabicOf(messages: Texts): Record<string, string> {
  const found: Record<string, string> = {};
  const walk = (value: unknown, at: string) => {
    if (typeof value === "string") {
      if ((value.match(/[\u0621-\u064A]/g) ?? []).length > 3) found[at] = value;
    } else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, at ? `${at}.${k}` : k);
  };
  walk(messages, "");
  return found;
}
/** Without the small signs for pauses and for recitation, which Belajar's word list leaves out. */
const plain = (text: string) => text.replace(/[\u06D6-\u06DE\u06E2\u06ED]/g, "").replace(/\s+/g, " ").trim();

describe("the Arabic in the message files", () => {
  const texts = arabicOf(id);

  it("names a source for every text, the same in both languages", () => {
    expect(Object.keys(texts).sort()).toEqual([...Object.keys(VERSES), ...Object.keys(HADITH), ...OURS].sort());
    expect(arabicOf(en)).toEqual(texts);
  });

  it("quotes the Qur'an letter by letter", () => {
    for (const [key, [surah, ayah]] of Object.entries(VERSES)) {
      const { ayat } = JSON.parse(readFileSync(`../belajar/content/kosakata/ayat-${String(surah).padStart(3, "0")}.json`, "utf8"));
      const verse = ayat.find((a: { loc: string }) => a.loc === `${surah}:${ayah}`);
      expect(plain(verse.ar), key).toContain(plain(texts[key]));
    }
  });

  it("quotes the hadith in the words of the book", () => {
    for (const [key, [source, text]] of Object.entries(HADITH)) expect(texts[key], source).toBe(text);
  });
});
