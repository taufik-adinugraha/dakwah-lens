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
 * When `@/data/dua-library.json` last changed: the sitemap's `lastmod` for
 * /doa and its topic pages. Google trusts a lastmod only while it is honest,
 * and `new Date()` on every fetch (what these pages had before) is not.
 * `doa.test.ts` pins the file's hash next to this date, so changing the data
 * without bumping both fails the suite.
 */
export const DOA_LIBRARY_UPDATED = "2026-12-28";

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

/** The source collections of a set of du'a, most-used first, as labels. */
export function sourcesOf(duas: Dua[]): string[] {
  const count = new Map<string, number>();
  for (const d of duas) count.set(d.corpus, (count.get(d.corpus) ?? 0) + 1);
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
export const PUBLISHED: Dua[] = DUAS.filter((d) => TOPICS.some((t) => d.tags?.includes(t.slug)));

/** Whoever opens "Doa Minta Rezeki" asks for himself: these words of a meaning come before a du'a for others. */
const FOR_ONESELF: Partial<Record<string, RegExp>> = { rezeki: /berilah aku rezeki|cukupkanlah aku/i };

/** Du'a carrying this tag, those that ask it for oneself first (FOR_ONESELF), and of each the short ones first: they
 *  are what people look for, and a long one hid all others. */
export function duasForTopic(slug: string): Dua[] {
  const others = (d: Dua) => Number(!FOR_ONESELF[slug]?.test(d.translation_id));
  return DUAS.filter((d) => d.tags?.includes(slug)).sort(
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
