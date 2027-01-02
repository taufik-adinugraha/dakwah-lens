/**
 * Halaman Doa — evergreen du'a topic pages.
 *
 * See `docs/doa-pages-plan.md`. These pages exist because the briefing
 * deliverables that make up ~96% of the sitemap carry no query intent, while
 * every query that has ever surfaced in GSC is an evergreen lookup
 * ("kisah asyura", "hadits tentang upah pekerja"). Du'a is the cheapest test
 * of that thesis: highest-volume, lowest-competition Indonesian category,
 * data already clean.
 *
 * Data source is `@/data/dua-library.json`, a build-time copy of
 * `api/src/api/data/dua_library.json`. It lives under `web/src/data/` because
 * the root .gitignore has a blanket `data/` rule with an existing negation for
 * that path — putting it under `web/src/lib/data/` made `git add -A` skip it
 * SILENTLY, and CI caught it only at the bundler. It is imported rather than
 * fetched so
 * the pages prerender fully static — no runtime dependency on the API.
 * `scripts/check-doa-parity.mjs` asserts the two copies match; two copies of
 * one dataset drifting is a bug this repo has shipped twice already.
 */
import raw from "@/data/dua-library.json";

export type Dua = {
  citation: string;
  corpus: string;
  arabic: string;
  translation_id: string;
  transliteration?: string;
  tags: string[];
};

export const DUAS = raw as Dua[];

/**
 * When what /doa and its topic pages show last changed, `@/data/dua-library.json`
 * or how it is read: the sitemap's `lastmod` for them. Google trusts a lastmod
 * only while it is honest, and `new Date()` on every fetch (what these pages had
 * before) is not. `doa.test.ts` pins the file's hash next to this date, so
 * changing the data without bumping both fails the suite. Last: the same prayer
 * from two books stands there once (`once`).
 */
export const DOA_LIBRARY_UPDATED = "2027-01-02";

/**
 * A stable in-page anchor per du'a, from its citation: "Sahih Muslim 2714a"
 * → "muslim-2714a". 31 citations are shared by 2-5 distinct du'a (fragments
 * of one hadith), so the 2nd, 3rd … in library order get "-2", "-3" ….
 * Keyed by position in DUAS, so the same du'a carries the same anchor on
 * every topic page it appears on.
 */
const ANCHORS: Map<Dua, string> = (() => {
  const seen = new Map<string, number>();
  const out = new Map<Dua, string>();
  for (const d of DUAS) {
    const base = d.citation
      .toLowerCase()
      .replace(/^sahih al-|^sahih |^riyad as-salihin/, (m) =>
        m.startsWith("riyad") ? "riyadhus-shalihin" : "",
      )
      .replace(/^bulugh al-maram/, "bulughul-maram")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    out.set(d, n === 1 ? base : `${base}-${n}`);
  }
  return out;
})();

export function duaAnchor(d: Dua): string {
  return ANCHORS.get(d) ?? "";
}

/** A letter of a text, with the vowel signs that stand on it in one fixed order; `last`: a word ends with it. */
type Letter = { letter: string; signs: string; last: boolean };

const KASRA = "\u0650";
const SHORT_ALIF = "\u0649"; // ى
const YA = "\u064a"; // ي

/** The letters of an Arabic text. Spaces, punctuation, the stroke that only makes a word longer and the marks that say
 *  which way a line runs are no part of them; whether shadda or the vowel was typed first makes no difference. */
function lettersOf(arabic: string): Letter[] {
  const letters: { letter: string; signs: Set<string>; last: boolean }[] = [];
  for (const c of arabic.normalize("NFC")) {
    const before = letters.at(-1);
    if (/[\p{L}\p{N}]/u.test(c)) {
      if (c === "\u0640") continue;
      letters.push({ letter: c, signs: new Set(), last: false });
    } else if (/\p{M}/u.test(c)) before?.signs.add(c);
    else if (before && !/\p{Cf}/u.test(c)) before.last = true;
  }
  const end = letters.at(-1);
  if (end) end.last = true;
  return letters.map(({ letter, signs, last }) => ({ letter, signs: [...signs].sort().join(""), last }));
}

/** Some books type a yā' without its dots, and then it looks like the alif of إلى. It is the same letter only where nothing
 *  else can be meant: both have the same signs on it; or, at the end of a word, none and both a kasra before it. So إلى
 *  ("to") is never taken for إليّ ("to me"). */
function sameYa(a: readonly Letter[], b: readonly Letter[], i: number): boolean {
  const both = [a[i], b[i]];
  if (!both.every(({ letter }) => letter === YA || letter === SHORT_ALIF) || a[i].signs !== b[i].signs) return false;
  if (a[i].signs) return true;
  return both.every(({ last }) => last) && [a[i - 1], b[i - 1]].every((before) => before?.signs.includes(KASRA));
}

/** Letter by letter the same, and nowhere two signs that contradict each other. A sign that one of them simply doesn't
 *  have is no contradiction: the books don't all write every one. */
const agree = (a: readonly Letter[], b: readonly Letter[]): boolean =>
  a.length === b.length &&
  a.every(({ letter, signs }, i) =>
    letter === b[i].letter ? !signs || !b[i].signs || signs === b[i].signs : sameYa(a, b, i),
  );

/** Whether two Arabic texts are the same prayer. One other letter or one other vowel, and they aren't. */
export const samePrayer = (a: string, b: string): boolean => agree(lettersOf(a), lettersOf(b));

/** A du'a as it is shown: its own text, and every entry of the library that has it, itself first. */
export type ShownDua = Dua & { entries: readonly Dua[] };

/** Of a prayer in several books the text of the first of these is shown; after them as they stand in the library. */
const BOOKS = ["quran", "bukhari", "muslim"];
const rank = ({ corpus }: Dua) => (BOOKS.includes(corpus) ? BOOKS.indexOf(corpus) : BOOKS.length);

/**
 * Every prayer once, though the library has some of them two or three times, from other books or another place of the
 * same book. Nothing of a text is changed: one entry is shown as it is, with the sources and the topics of all.
 */
export function once(library: readonly Dua[]): ShownDua[] {
  type Read = { dua: Dua; letters: Letter[] };
  const alike = new Map<string, Read[][]>();
  const prayers: Read[][] = [];
  for (const dua of library) {
    const letters = lettersOf(dua.arabic);
    const key = letters.map(({ letter }) => (letter === SHORT_ALIF ? YA : letter)).join("");
    const groups = alike.get(key) ?? [];
    alike.set(key, groups);
    const mine = groups.find((group) => group.every((other) => agree(other.letters, letters)));
    if (mine) {
      mine.push({ dua, letters });
      continue;
    }
    const group = [{ dua, letters }];
    groups.push(group);
    prayers.push(group);
  }
  return prayers.map((group) => {
    const entries = group.map(({ dua }) => dua).sort((a, b) => rank(a) - rank(b));
    return { ...entries[0], tags: [...new Set(entries.flatMap(({ tags }) => tags))], entries };
  });
}

/** The library as the site shows it. */
export const PRAYERS: readonly ShownDua[] = once(DUAS);

/** Where a du'a stands on its topic pages, and the places of the entries that are shown in it: old links lead there. */
export const anchorsOf = (d: ShownDua): string[] => d.entries.map(duaAnchor);

/**
 * The citation as Indonesian readers search it: "HR. Muslim no. 2714a",
 * "HR. Bukhari no. 428"; the two collections of other hadith keep their
 * kitab name ("Riyadhus Shalihin no. 1405").
 */
export function hrCitation(d: Dua): string {
  const num = d.citation.match(/(\d+[a-z]?)\s*$/)?.[1] ?? "";
  const M: Record<string, string> = {
    bukhari: "HR. Bukhari",
    muslim: "HR. Muslim",
    riyad_as_salihin: "Riyadhus Shalihin",
    bulugh_al_maram: "Bulughul Maram",
  };
  const head = M[d.corpus] ?? corpusLabel(d.corpus);
  return num ? `${head} no. ${num}` : head;
}

/** The source as the kitab page knows it, said once: "Sahih Muslim 589b", "Riyadhus Shalihin 645". */
export function sourceName(d: Dua): string {
  const num = d.citation.match(/(\d+[a-z]?)\s*$/)?.[1];
  return num ? `${corpusLabel(d.corpus)} ${num}` : d.citation;
}

/** All its sources in one line: "Sahih Muslim 2696 dan Riyadhus Shalihin 1414". */
export const sourceLine = (d: ShownDua): string => new Intl.ListFormat("id").format(d.entries.map(sourceName));

/** The source collections of a set of du'a, most-used first, as labels. */
export function sourcesOf(duas: ShownDua[]): string[] {
  const count = new Map<string, number>();
  for (const { corpus } of duas.flatMap((d) => d.entries)) count.set(corpus, (count.get(corpus) ?? 0) + 1);
  return [...count.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([c]) => corpusLabel(c));
}

/** "a, b dan c" (Indonesian list). */
export function joinId(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} dan ${items[items.length - 1]}`;
}

/**
 * The 16 published topics, each keyed by an existing tag.
 *
 * `query` is the Indonesian search phrase the page targets and is used
 * verbatim as the H1 and the <title> stem — writing the page around the
 * actual query is the entire point of the exercise.
 *
 * Three tags in the library are deliberately NOT published because nobody
 * searches them: `keteguhan-iman`, `akhlak`, `dunia-akhirat`. Their du'a
 * still surface through the other topics they are tagged with.
 */
export const TOPICS = [
  { slug: "ampunan", query: "Doa Minta Ampunan", lead: "memohon ampunan Allah atas dosa" },
  { slug: "perlindungan", query: "Doa Perlindungan", lead: "memohon perlindungan Allah dari keburukan" },
  { slug: "tobat", query: "Doa Taubat", lead: "kembali kepada Allah setelah berbuat dosa" },
  { slug: "wafat-kubur", query: "Doa untuk Orang Meninggal", lead: "mendoakan yang telah wafat" },
  { slug: "waktu-sulit", query: "Doa Saat Susah", lead: "memohon jalan keluar saat hidup terasa berat" },
  { slug: "syukur", query: "Doa Syukur", lead: "mensyukuri nikmat yang Allah berikan" },
  { slug: "rezeki", query: "Doa Minta Rezeki", lead: "memohon rezeki yang halal dan berkah" },
  { slug: "hidayah", query: "Doa Minta Hidayah", lead: "memohon petunjuk dan keteguhan di jalan yang lurus" },
  { slug: "pagi-petang", query: "Dzikir Pagi dan Petang", lead: "dibaca di pagi dan sore hari" },
  { slug: "fitnah", query: "Doa Terhindar dari Fitnah", lead: "memohon dijauhkan dari fitnah dan ujian" },
  { slug: "sabar", query: "Doa Minta Kesabaran", lead: "memohon kesabaran dalam menghadapi ujian" },
  { slug: "sakit-syifa", query: "Doa untuk Orang Sakit", lead: "memohon kesembuhan bagi yang sakit" },
  { slug: "safar", query: "Doa Safar dan Naik Kendaraan", lead: "dibaca ketika bepergian" },
  { slug: "keluarga-anak", query: "Doa untuk Anak dan Keluarga", lead: "mendoakan keluarga dan keturunan" },
  { slug: "ilmu", query: "Doa Menuntut Ilmu", lead: "memohon ilmu yang bermanfaat" },
  { slug: "hutang", query: "Doa Lunas Hutang", lead: "memohon dilunaskan dari beban hutang" },
] as const;

export type Topic = (typeof TOPICS)[number];

export function getTopic(slug: string): Topic | undefined {
  return TOPICS.find((t) => t.slug === slug);
}

/** The du'a that stand on a topic page. A few have only tags without a page. */
export const PUBLISHED: ShownDua[] = PRAYERS.filter((d) => TOPICS.some((t) => d.tags?.includes(t.slug)));

/** Whoever opens "Doa Minta Rezeki" asks for himself: these words of a meaning come before a du'a for others. */
const FOR_ONESELF: Partial<Record<string, RegExp>> = { rezeki: /berilah aku rezeki|cukupkanlah aku/i };

/** Du'a carrying this tag, those that ask it for oneself first (FOR_ONESELF), and of each the short ones first: they
 *  are what people look for, and a long one hid all others. */
export function duasForTopic(slug: string): ShownDua[] {
  const others = (d: Dua) => Number(!FOR_ONESELF[slug]?.test(d.translation_id));
  return PRAYERS.filter((d) => d.tags?.includes(slug)).sort(
    (a, b) => others(a) - others(b) || (a.translation_id?.length ?? 0) - (b.translation_id?.length ?? 0),
  );
}

/** Human-readable source name for the citation line. */
export function corpusLabel(corpus: string): string {
  const M: Record<string, string> = {
    bukhari: "Sahih al-Bukhari",
    muslim: "Sahih Muslim",
    riyad_as_salihin: "Riyadhus Shalihin",
    bulugh_al_maram: "Bulughul Maram",
  };
  return M[corpus] ?? corpus;
}
