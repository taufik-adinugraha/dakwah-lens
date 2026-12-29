import { hadithGrade, type HadithGrade } from "@/lib/hadith-grade";
import type { KitabCorpus, KitabHit, KitabSearch } from "@/lib/kitab-retrieval";

import { languageOf, MAIN, SHELF, type ShelfBook } from "./shelf";

/** One passage as the page shows it. Its texts are those of the database, letter by letter. */
export type Passage = {
  /** "muslim-926": the kitab and the number in the database, for `?buka=` and for saving. */
  key: string;
  corpus: KitabCorpus;
  /** The citation; for the classics often a chapter, so the name of the kitab stands before it. */
  citation: string;
  /** The Arabic chapter some citations end with. */
  chapter?: string;
  /** For the commentary: "QS 2:278". */
  verse?: string;
  arabic: string;
  translation: string;
  language: "id" | "en" | "ar";
  grade: HadithGrade | null;
  /** Only its beginning is here, the whole of it on its own page (`?buka=`). */
  more: boolean;
  /** Where this passage is found again, for sharing: by its number if it has one. */
  address: string;
  saved: boolean;
};

export type Answer = {
  /** "broken": nothing could be searched, so nothing may be said about what there is. */
  state: KitabSearch["state"];
  passages: Passage[];
  /** Even the best match is a weak one. */
  low: boolean;
  /** Asked for by its number, or opened by itself (`?buka=`). */
  asked: "words" | "number" | "passage";
  /** The Bulugh al-Maram here is numbered in its own way. */
  bulugh: boolean;
};

export type KitabProps = {
  /** What stands in the field. */
  query: string;
  /** The address of this page, without its language: to try again, and to come back to after signing in. */
  here: string;
  shelf: ShelfBook[];
  /** null: the book to write in. */
  answer: Answer | null;
  doa: { total: number; topics: { slug: string; name: string; short: string; lead: string; count: number }[] };
  signedIn: boolean;
};

type SearchParams = Record<string, string | string[] | undefined>;
export type Asked = {
  query: string;
  kitab: KitabCorpus[];
  /** The key of one passage to open. */
  open: string | null;
  /** The book to write in, with the words already there (`?tulis=`). */
  writing: boolean;
};

/** What the address asks for: ?q=words &kitab=quran,bukhari (or once for each kitab, as a form without
 *  scripts sends it) &buka=bn-120 &tulis=words. Anything else, and a kitab we don't know, is let go. */
export function askedOf(search: SearchParams): Asked {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const words = (v: string | string[] | undefined) => first(v).trim().replace(/\s+/g, " ").slice(0, 200);
  const chosen = [search.kitab ?? []].flat().flatMap((v) => v.split(",")).map((v) => v.trim());
  const kitab = SHELF.filter((c) => chosen.includes(c));
  const open = first(search.buka).trim();
  const q = words(search.q);
  return {
    query: q || words(search.tulis),
    kitab: kitab.length ? kitab : [...SHELF],
    open: open || null,
    writing: !open && !q,
  };
}

/** The address of a search; all kitab need no list. */
export function searchAddress(query: string, kitab: readonly KitabCorpus[], as: "q" | "tulis" = "q"): string {
  const params = new URLSearchParams({ [as]: query });
  if (kitab.length < SHELF.length) params.set("kitab", kitab.join(","));
  return `/kitab?${params}`.replaceAll("%2C", ",").replaceAll("%3A", ":");
}

/** A passage longer than this shows its beginning first. A hadith is hardly ever that long; a chapter of
 *  al-Umm or of the Sirah often is, and twenty of them would be a heavy page. */
const LONG = { arabic: 2600, translation: 3200 };
const START = { arabic: 1000, translation: 1400 };

const enough = (text: string, max: number) => {
  if (text.length <= max) return text;
  const space = text.lastIndexOf(" ", max);
  return `${text.slice(0, space > max / 2 ? space : max).trimEnd()} …`;
};

/** The beginning of a markdown text: whole paragraphs, or if the first is long, its first words. */
function firstParagraphs(text: string, max: number): string {
  if (text.length <= max) return text;
  const out: string[] = [];
  let length = 0;
  for (const paragraph of text.split(/\n{2,}/)) {
    if (length + paragraph.length > max) {
      if (length < max / 2) {
        const cut = enough(paragraph, max - length);
        // Bold words that were cut in the middle.
        out.push((cut.match(/\*\*/g) ?? []).length % 2 ? cut.replace(/\*\*(?=[^*]*$)/, "") : cut);
      } else out.push("…");
      break;
    }
    out.push(paragraph);
    length += paragraph.length;
  }
  return out.join("\n\n");
}

/** Notes our own translation work left between the words; they are not part of any kitab. */
export const WORK_NOTE = /\s*\[[^\]\n]{0,160}\b(?:chunk|parsing|artefak)\b[^\]\n]{0,160}\]/gi;

const NUMBERED: readonly KitabCorpus[] = ["bukhari", "muslim", "riyad", "bulugh"];

export function passageOf(
  hit: KitabHit,
  { locale, saved, whole }: { locale: "id" | "en"; saved: boolean; whole: boolean },
): Passage {
  const { corpus } = hit;
  const [citation, ...chapter] = hit.citation.split(/ — (?=[\u0600-\u06ff])/);
  const translation = hit.translation.replace(WORK_NOTE, "").trim();
  const long = hit.arabic.length > LONG.arabic || translation.length > LONG.translation || corpus === "tafsir";
  const more = long && !whole;
  const key = hit.id === undefined ? "" : `${corpus}-${hit.id}`;
  const verse = hit.surah && hit.ayah ? `QS ${hit.surah}:${hit.ayah}` : undefined;
  const number = corpus === "quran" ? verse : NUMBERED.includes(corpus) ? citation : undefined;
  return {
    key,
    corpus,
    citation,
    ...(chapter.length ? { chapter: chapter.join(" ") } : {}),
    ...(corpus === "tafsir" && verse ? { verse } : {}),
    arabic: more ? enough(hit.arabic, START.arabic) : hit.arabic.trim(),
    translation: more
      ? firstParagraphs(translation, START.translation)
      : whole && corpus === "tafsir"
        ? (hit.fullCommentaryEn ?? translation)
        : translation,
    language: translation ? languageOf(corpus, locale) : "ar",
    grade: hadithGrade(corpus, hit.arabic),
    more,
    address: number ? `/kitab?q=${encodeURIComponent(number).replaceAll("%20", "+").replaceAll("%3A", ":")}` : `/kitab?buka=${key}`,
    saved,
  };
}

/** A few rows of the collections hold no hadith, only "See previous hadith". */
const isEmpty = (hit: KitabHit) =>
  !hit.arabic.trim() && (!hit.translation.trim() || /^\W*(?:see|same as)\b.{0,20}\bhadith\W*$/i.test(hit.translation));

/**
 * The passages as they are read: kitab by kitab, the one with the closest match first, and in each the
 * closest first. The commentary comes after the Qur'an and the hadith: its long English texts match
 * almost anything a little.
 */
export function inOrder(hits: readonly KitabHit[]): KitabHit[] {
  const best = new Map<KitabCorpus, number>();
  for (const h of hits) best.set(h.corpus, Math.max(best.get(h.corpus) ?? 0, h.score ?? 0));
  const main = Math.min(...MAIN.map((c) => best.get(c) ?? Infinity));
  if (best.has("tafsir") && Number.isFinite(main)) best.set("tafsir", Math.min(best.get("tafsir")!, main - 1e-6));
  const place = (h: KitabHit) => SHELF.indexOf(h.corpus);
  return hits
    .filter((h) => !isEmpty(h))
    .toSorted((a, b) => best.get(b.corpus)! - best.get(a.corpus)! || place(a) - place(b) || (b.score ?? 0) - (a.score ?? 0));
}

/**
 * What is stored as `ref_id` of a saved passage: kitab and citation, since the start (2026-05). Many chapters of the
 * classics have the same name, so there the number in the database is used now, and the older form is
 * still recognised.
 */
export function savedRefs({ corpus, citation, id }: Pick<KitabHit, "corpus" | "citation" | "id">): string[] {
  const byName = `${corpus}:${citation}`.slice(0, 512);
  const own = MAIN.includes(corpus) || corpus === "tafsir" || id === undefined;
  return own ? [byName] : [`${corpus}-${id}`, byName];
}

export function answerOf(
  found: KitabSearch,
  { asked, locale, saved }: { asked: Answer["asked"]; locale: "id" | "en"; saved: Record<string, boolean> },
): Answer {
  const hits = asked === "words" ? inOrder(found.hits) : found.hits;
  const best = Math.max(0, ...hits.map((h) => h.score ?? 0));
  return {
    state: found.state,
    passages: hits.map((hit) => passageOf(hit, { locale, saved: savedRefs(hit).some((ref) => saved[ref]), whole: asked !== "words" })),
    low: asked === "words" && hits.length > 0 && best < 0.35,
    asked,
    bulugh: asked === "number" && hits.some((h) => h.corpus === "bulugh"),
  };
}
