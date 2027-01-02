/**
 * The vocabulary list's search. No file access, so the tests run it on the real data.
 *
 * What people type is not how the list writes a word (owner's list of 2026-12-28, item 19). The list has the
 * Uthmani spelling (كِتَٰب, صَلَوٰة), a keyboard gives كتاب and صلاة; it has the transliteration of SKB
 * 158/1987 (ṣalāh, żikr), people write shalat, sholat, dzikir. So each side is written in the few ways
 * that are the same word, and two words are equal when one of those ways is.
 *
 * The order of the results is the other half: "air" is asked for the word that means water, not for khair
 * and not for a word whose meaning merely contains those letters. A row's place is the best of the ways it
 * matches (the numbers below), then its frequency.
 */
import type { KosakataRow } from "@/content/kosakata-schema";

import { foldSearch } from "./kosakata-core";

/** At most this many search results: the list is for browsing, the page stays light. */
export const SEARCH_LIMIT = 50;

/** What the empty search field types by itself: every one of them finds words (kosakata-search.test.ts). */
export const SEARCH_EXAMPLES = {
  id: ["air", "sabar", "rahim", "langit", "يد", "cahaya", "ilmu"],
  en: ["water", "patience", "rahim", "heaven", "يد", "light", "knowledge"],
} as const;

const ARABIC = /[\u0600-\u06ff]/;

/** Each of `values` changed by each of `ways`, without repeats. */
const each = (values: readonly string[], ways: readonly ((s: string) => string)[]) => [...new Set(values.flatMap((v) => ways.map((w) => w(v))))];
const same = (s: string) => s;

/* ------------------------------------------------------------------ Arabic */

/** Vowel signs, the marks of recitation and the tatweel: what a keyboard's spelling leaves out. Not the hamza. */
const bareLetters = (s: string) => s.replace(/[\u0640\u064b-\u0653\u0656-\u065f\u06d6-\u06e4\u06e7-\u06ed]/g, "").replace(/ٱ/g, "ا");

/**
 * صَلَوٰة, تَوْرَىٰة and رِبَوٰا are read with one long a: the waw or ya only carries the small alif. It does when
 * no vowel stands between the two (وَٰلِد has one: that waw is a letter), and a ya that ends the word stays.
 */
const uncarried = (s: string) => s.replace(/ى\u0670$/, "ى").replace(/و\u0670ا?|ى\u0670/g, "ا");

/** Every small alif of the word as an alif or left out, each on its own: السماوات, السموات, السموت. */
function smallAlifs(s: string): string[] {
  const at = s.indexOf("\u0670");
  return at < 0 ? [s] : [...smallAlifs(s.slice(at + 1)).flatMap((rest) => [`${s.slice(0, at)}ا${rest}`, `${s.slice(0, at)}${rest}`])];
}

/**
 * The ways one Arabic word is written, the keyboard's first: a small alif as an alif or left out (كتاب, هذا),
 * a waw or ya that only carries it (صلوٰة, تورىٰة) as the alif it is read, a small waw or ya as the letter or
 * left out; every hamza on its letter as that letter, or left out inside a word; ة as ه; a final ى as ي or ا.
 */
export function arabicForms(word: string): string[] {
  return each(
    [uncarried(word), word.replace(/ى\u0670$/, "ى")].map(bareLetters).flatMap(smallAlifs),
    [(x) => x.replace(/ۥ/g, "و").replace(/ۦ/g, "ي"), (x) => x.replace(/[ۥۦ]/g, "")],
  )
    .map((x) => x.normalize("NFD").replace(/ة/g, "ه"))
    .flatMap((x) => [x, x.replace(/(?<=.)[اوي]\u0654/g, "")])
    .map((x) => x.replace(/[\u0653-\u0655ء]/g, ""))
    .flatMap((x) => (/ى$/.test(x) ? [x.replace(/ى/g, "ي"), x.replace(/ى$/, "ا").replace(/ى/g, "ي")] : [x.replace(/ى/g, "ي")]))
    .filter((x, i, all) => all.indexOf(x) === i);
}

/** The word with its hamzas kept, one way of writing each: tells مَآء "air" from مَا "apa" when ماء is typed. */
const withHamza = (word: string) =>
  bareLetters(uncarried(word)).replace(/\u0670/g, "ا").replace(/ءا/g, "آ");

/** How a row answers an Arabic query, smaller is better; null when it does not. */
function arabicPlace(keys: Keys, asked: { exact: string; forms: readonly string[] }): number | null {
  if (keys.exact === asked.exact) return 0;
  // مؤمنون is a form of مُؤْمِن, before مَمْنُون, whose letters it has once the hamza is let go.
  if (/[ء\u0622-\u0626]/.test(asked.exact) && keys.hamza.includes(` ${asked.exact} `)) return 1;
  if (keys.ar.some((f) => asked.forms.includes(f))) return 2;
  if (asked.forms.some((q) => keys.forms.includes(` ${q} `))) return 3;
  const long = asked.forms.filter((q) => q.length > 1);
  if (long.some((q) => keys.ar.some((f) => f.startsWith(q)))) return 4;
  return long.some((q) => keys.ar.some((f) => f.includes(q))) ? 5 : null;
}

/* ------------------------------------------------------------------- Latin */

/** One way of writing each sound that people double, lengthen or spell with another letter: taqwā, taqwa, takwa. */
export const latinForm = (s: string) =>
  foldSearch(s)
    .replace(/[^a-z ]/g, "")
    .replace(/q/g, "k")
    .replace(/ay(?![aiu])/g, "ai")
    .replace(/aw(?![aiu])/g, "au")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/([a-z])\1+/g, "$1")
    .replace(/iy$/, "i")
    .replace(/uw$/, "u");

/** A word ending in two consonants as Indonesian says it, with the vowel before them between: żikr zikir, syukr syukur, fajr fajar. */
const spoken = (translit: string) => translit.replace(/([aiu])(kh|sy|[^aiu ])([^aiu ])$/, "$1$2$1$3");

const swap = (from: RegExp, ...to: string[]) => to.map((t) => (s: string) => s.replace(from, t));

/**
 * The ways a word typed in Latin letters may be meant, as it was typed first. Every pair of letters that stands
 * for one Arabic letter becomes the transliteration's own (ts and th are ṡ, dz and dh ż, sh sy), and where people
 * use one spelling for two letters, both: shalat is ṣad, shaitan is syin; dhalim is ẓa, ridho is ḍad. The
 * likelier way comes first.
 */
export function latinForms(typed: string): string[] {
  const s = foldSearch(typed).replace(/^(?:al|ar|as|asy|ash|at|ath|ats|ad|adz|adh|az|azh|an)-\s*/, "").replace(/-/g, " ");
  let forms = [s];
  const turns: [RegExp, ((s: string) => string)[]][] = [
    [/sh/, [same, ...swap(/sh/g, "sy", "s")]],
    [/th/, [same, ...swap(/th/g, "s", "t")]],
    [/ts/, swap(/ts/g, "s")],
    [/dh/, [same, ...swap(/dh/g, "z", "d")]],
    [/dz|zh/, swap(/dz|zh/g, "z")],
    [/dl/, [same, ...swap(/dl/g, "d")]],
    [/gh/, swap(/gh/g, "g")],
    [/o/, [same, ...swap(/o/g, "a", "u")]],
    [/e/, [...swap(/e/g, "i"), same, ...swap(/e/g, "a")]],
    [/j/, [same, ...swap(/j/g, "z")]],
    [/sy/, [same, ...swap(/sy/g, "s")]],
  ];
  for (const [has, ways] of turns) if (forms.some((f) => has.test(f))) forms = each(forms, ways);
  forms = each(forms, [latinForm]);
  // ة is -ah in the transliteration and -at in the words Indonesian took over: shalat, rahmat, zakat.
  return each(forms, [(x) => x.replace(/at$/, "ah"), same]);
}

/** A meaning's alternatives as whole phrases: "beri kesenangan, nikmat (dunia)" → "beri kesenangan", "nikmat". */
const phrases = (gloss: string) =>
  gloss
    .replace(/\(.*?\)/g, " ")
    .split(/[,/]/)
    .map((p) => p.trim().replace(/\s+/g, " "));

const wordsOf = (gloss: string) => ` ${gloss.replace(/[^\p{L}\p{N}-]+/gu, " ").trim()} `;

/** How a row answers a Latin query, smaller is better; null when it does not. */
function latinPlace(glosses: readonly string[], translit: string, asked: { typed: string; forms: readonly string[] }): number | null {
  const { typed, forms } = asked;
  const is = (q: string) => glosses.findIndex((g) => g.includes(q) && phrases(g).includes(q));
  const has = (q: string) => glosses.findIndex((g) => g.includes(q) && wordsOf(g).includes(` ${q} `));
  const whole = is(typed);
  if (whole === 0) return 0;
  if (whole > 0) return 1;
  const others = forms.filter((f) => f !== typed);
  // The likelier way first (sholeh is ṣāliḥ before ṣalāh); of two that match in one way the more frequent word
  // (dholim is ẓālim before ẓālimah "zalim").
  const way = forms.findIndex((f) => f === translit || (f !== typed && is(f) === 0));
  if (way >= 0) return 2 + way / forms.length;
  if (forms.includes(spoken(translit))) return 3;
  if (others.some((f) => is(f) > 0)) return 4;
  const word = has(typed);
  if (word >= 0) return word === 0 ? 5 : 6;
  if (others.some((f) => has(f) >= 0)) return 7;
  if (typed.length < 3) return null;
  // kitabun, salamu: the ending the list leaves out. A form of one or two letters starts hundreds of words and
  // is nobody's word any more: "qqqq" is written "k" (latinForm), and must find nothing.
  if (forms.some((f) => (f.length > 2 && translit.startsWith(f)) || (f.replace(/[aiu]n?$/, "") === translit && translit.length > 2))) return 8;
  if (glosses.some((g) => g.includes(typed) && wordsOf(g).includes(` ${typed}`))) return 9;
  return glosses.some((g) => g.includes(typed)) || forms.some((f) => f.length > 2 && translit.includes(f)) ? 10 : null;
}

/* ------------------------------------------------------------------ search */

/** `forms`: the row's forms as " a b c ", each with its ال and without; `hamza`: those written with one, as withHamza. */
type Keys = { exact: string; ar: string[]; hamza: string; forms: string; translit: string };
/** Each row's spellings, worked out at the first search and kept beside the index they belong to. */
const kept = new WeakMap<readonly KosakataRow[], Keys[]>();

function keysOf(rows: readonly KosakataRow[]): Keys[] {
  let keys = kept.get(rows);
  if (!keys) {
    const line = (forms: readonly string[]) => ` ${each(forms, [same, (f) => f.replace(/^ال/, "")]).join(" ")} `;
    keys = rows.map((r) => ({
      exact: withHamza(r.ar),
      ar: arabicForms(r.ar),
      hamza: line(r.f.split(" ").map(withHamza).filter((f) => /[ء\u0622-\u0626]/.test(f))),
      forms: line(r.f.split(" ").flatMap(arabicForms)),
      translit: latinForm(r.translit),
    }));
    kept.set(rows, keys);
  }
  return keys;
}

/** The rows matching the query, best first, with how many matched in all. Meanings are searched in `lang` only: what the page shows. */
export function searchRows(rows: readonly KosakataRow[], query: string, lang: "id" | "en" = "id"): { rows: KosakataRow[]; total: number } {
  const keys = keysOf(rows);
  const find = (place: (r: KosakataRow, k: Keys) => number | null) => {
    const hits: { row: KosakataRow; at: number }[] = [];
    rows.forEach((row, i) => {
      const at = place(row, keys[i]);
      if (at !== null) hits.push({ row, at });
    });
    return hits.sort((a, b) => a.at - b.at || a.row.rank - b.row.rank);
  };
  let hits: { row: KosakataRow; at: number }[];
  if (ARABIC.test(query)) {
    const search = (word: string) => {
      const asked = { exact: withHamza(word), forms: arabicForms(word).filter(Boolean) };
      return asked.forms.length ? find((_, k) => arabicPlace(k, asked)) : [];
    };
    const typed = query.replace(/[^\u0600-\u06ff\s]/g, "").trim().replace(/\s+/g, " ");
    hits = search(typed);
    // الكتاب is asked of a list that has كِتَٰب; ٱلَّذِى and ٱللَّه are in it with their ال and were found as typed.
    const noun = bareLetters(typed).replace(/^ال/, "");
    if (noun.length > 1 && noun !== bareLetters(typed) && !hits.some((h) => h.at < 4)) hits = search(noun);
  } else {
    const typed = foldSearch(query);
    if (!/[a-z]/.test(typed)) return { rows: [], total: 0 };
    const asked = { typed, forms: latinForms(typed).filter(Boolean) };
    hits = find((r, k) => latinPlace(r.s.split("|")[lang === "en" ? 1 : 0].split(";"), k.translit, asked));
  }
  return { rows: hits.slice(0, SEARCH_LIMIT).map((h) => h.row), total: hits.length };
}
