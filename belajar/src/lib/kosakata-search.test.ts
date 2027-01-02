import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { KosakataIndex } from "@/content/kosakata-schema";

import { arabicForms, latinForms, SEARCH_EXAMPLES, SEARCH_LIMIT, searchRows } from "./kosakata-search";

const { rows } = KosakataIndex.parse(JSON.parse(readFileSync(join(fileURLToPath(new URL("../../content/kosakata/", import.meta.url)), "index.json"), "utf8")));

/** What people type, and the word they look for: it must come first. */
const SEARCHES: [typed: string, translit: string, id: string][] = [
  // the keyboard's spelling for the list's كِتَٰب, صَلَوٰة, رِبَوٰا: small alif, ta marbuta, alif maqsura
  ["كتاب", "kitāb", "kitab; kitab suci"],
  ["الكتاب", "kitāb", "kitab; kitab suci"],
  ["صلاة", "ṣalāh", "salat; doa"],
  ["الصلاة", "ṣalāh", "salat; doa"],
  ["صلوة", "ṣalāh", "salat; doa"],
  ["زكاة", "zakāh", "zakat; kesucian"],
  ["رحمة", "raḥmah", "rahmat"],
  ["رحمه", "raḥmah", "rahmat"],
  ["جنة", "jannah", "surga; kebun, taman"],
  ["ربا", "ribā", "riba"],
  ["موسى", "mūsā", "Musa"],
  ["موسي", "mūsā", "Musa"],
  ["هذا", "hāżā", "ini (penunjuk)"],
  ["الله", "Allāh", "Allah"],
  // hamza forms
  ["ماء", "mā’", "air"],
  ["ايمان", "īmān", "iman"],
  ["إيمان", "īmān", "iman"],
  ["القرآن", "qur’ān", "Al-Qur'an; bacaan"],
  ["قران", "qur’ān", "Al-Qur'an; bacaan"],
  ["ارض", "arḍ", "bumi; negeri"],
  ["آية", "āyah", "tanda; ayat"],
  // a form of the word, not the word itself
  ["ملائكة", "malak", "malaikat"],
  ["السماوات", "samā’", "langit"],
  ["يعلمون", "‘alima", "mengetahui"],
  ["مؤمنون", "mu’min", "orang beriman"],
  // with vowel signs
  ["كِتَٰب", "kitāb", "kitab; kitab suci"],
  // Latin letters, as Indonesians write these words
  ["shalat", "ṣalāh", "salat; doa"],
  ["salat", "ṣalāh", "salat; doa"],
  ["sholat", "ṣalāh", "salat; doa"],
  ["solat", "ṣalāh", "salat; doa"],
  ["kitab", "kitāb", "kitab; kitab suci"],
  ["rahmat", "raḥmah", "rahmat"],
  ["zakat", "zakāh", "zakat; kesucian"],
  ["dzikir", "żikr", "peringatan; mengingat"],
  ["zikir", "żikr", "peringatan; mengingat"],
  ["adzab", "‘ażāb", "azab"],
  ["azab", "‘ażāb", "azab"],
  ["syaithan", "syaiṭān", "setan; setan-setan"],
  ["shaitan", "syaiṭān", "setan; setan-setan"],
  ["sholeh", "ṣāliḥ", "orang saleh; kebajikan"],
  ["shabar", "ṣābir", "sabar"],
  ["dholim", "ẓālim", "orang zalim; zalim"],
  ["masjid", "masjid", "masjid; tempat sujud"],
  ["iman", "īmān", "iman"],
  ["rejeki", "rizq", "rezeki"],
  ["ridho", "raḍiya", "rida, berkenan; puas, rela"],
  ["al-kitab", "kitāb", "kitab; kitab suci"],
  // Indonesian meanings: the word that means this first, not one whose meaning only contains it
  ["ibu", "umm", "ibu; pokok, induk"],
  ["air", "mā’", "air"],
  ["ayah", "abun", "ayah"],
  ["api", "nār", "api; neraka"],
  ["hari", "yaum", "hari"],
  ["anak", "walad", "anak"],
  ["malam", "lail", "malam"],
  ["bumi", "arḍ", "bumi; negeri"],
  ["langit", "samā’", "langit"],
  ["surga", "jannah", "surga; kebun, taman"],
  ["tangan", "yad", "tangan"],
  ["Ibu ", "umm", "ibu; pokok, induk"],
];

describe("the vocabulary search", () => {
  const got = (typed: string) => {
    const row = searchRows(rows, typed).rows[0];
    return row && [typed, row.translit, row.id];
  };

  it("is asked at least 40 things people type", () => {
    expect(new Set(SEARCHES.map(([typed]) => typed)).size).toBeGreaterThanOrEqual(40);
  });

  it.each(SEARCHES)("%s: %s (%s) comes first", (...want) => {
    expect(got(want[0])).toEqual(want);
  });

  it("finds nothing for a word that is not in the Qur'an", () => {
    for (const typed of ["مدرسة", "komputer", "xyz", "   ", "؟", "123"]) expect(searchRows(rows, typed), typed).toEqual({ rows: [], total: 0 });
  });

  it("finds nothing for letters typed at random, also when they fold to one letter", () => {
    for (const typed of ["qqqq", "zzz", "aaaa", "kkkkkkkk", "asdfgh", "wkwkwk"]) expect(searchRows(rows, typed), typed).toEqual({ rows: [], total: 0 });
    // The first letters of a word still find it, and so does a two-letter word typed long.
    expect(searchRows(rows, "kit").rows.map((r) => r.translit)).toContain("kitāb");
    expect(searchRows(rows, "maa").rows[0]?.translit).toMatch(/^mā/);
  });

  it("shows at most fifty and says how many there are", () => {
    const { rows: shown, total } = searchRows(rows, "orang");
    expect(shown).toHaveLength(SEARCH_LIMIT);
    expect(total).toBeGreaterThan(SEARCH_LIMIT);
  });

  it("searches the meanings of the page's language", () => {
    expect(searchRows(rows, "hand", "en").rows.some((r) => r.translit === "yad")).toBe(true);
    // "hand" is no Indonesian word: matched by its English meaning, the visitor would not see why.
    expect(searchRows(rows, "hand").rows.some((r) => r.translit === "yad")).toBe(false);
  });

  it("writes one Arabic word in the ways a keyboard does", () => {
    expect(arabicForms("كِتَٰب")).toEqual(expect.arrayContaining(["كتاب", "كتب"]));
    expect(arabicForms("صَلَوٰة")).toContain("صلاه");
    expect(arabicForms("مُوسَىٰ")).toEqual(expect.arrayContaining(["موسي", "موسا"]));
    // The waw of وَٰلِد has its own vowel: it is a letter, not the seat of the small alif.
    expect(arabicForms("وَٰلِد")).toContain("والد");
    expect(arabicForms("وَٰلِد")).not.toContain("الد");
  });

  it("reads sh, th, ts, dh and dz as the transliteration's letters", () => {
    expect(latinForms("shalat")).toEqual(expect.arrayContaining(["salah", "syalah"]));
    expect(latinForms("dzikir")).toContain("zikir");
    expect(latinForms("tsawab")).toContain("sawab");
    expect(latinForms("dhuha")).toEqual(expect.arrayContaining(["zuha", "duha"]));
  });
});

describe("the examples the empty field types by itself", () => {
  it.each(["id", "en"] as const)("each of them finds words (%s)", (locale) => {
    for (const example of SEARCH_EXAMPLES[locale]) expect(searchRows(rows, example, locale).rows.length, example).toBeGreaterThan(0);
  });
});
