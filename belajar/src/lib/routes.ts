/**
 * Every in-module URL is built here, so the URL shape lives in one place.
 *
 * /belajar is a hub of learning tracks (docs/belajar-plan.md L9): the
 * Qur'anic Arabic track sits under /quran, while the shared
 * Konsep / Kosakata library stays at hub level because later tracks reuse
 * it. Paths here are locale-less and basePath-less: hand them to the
 * next-intl <Link> from "@/i18n/navigation", which adds both.
 *
 * Keep this file free of imports: next.config.ts reads SURAH_SLUGS to build
 * the redirects from the pre-hub URL shape, and the config must not pull app
 * code (content JSON, zod schemas) in with it.
 */

/** The Qur'an track's segment: /belajar/{locale}/quran/… */
const QURAN = "quran";

/**
 * Slug of every surah that has a lesson, in mushaf order. When you add a
 * surah's content file, add its slug here too: next.config.ts redirects the
 * pre-hub URLs /{locale}/{slug}[/{ayah}] for these slugs into the track,
 * src/lib/routes.test.ts fails CI unless this list equals the loaded surahs
 * (same order), and belajar/pipeline/validate.py checks it against content/.
 * Lowercase letters, digits and hyphens only (the slugs go into a redirect
 * pattern unescaped).
 */
export const SURAH_SLUGS = ["al-fatihah", "al-ikhlas", "al-falaq", "an-nas"] as const;

/**
 * How many ayat each has, for src/proxy.ts, which must not import the content: /quran/al-fatihah/8 is no page.
 * src/lib/routes.test.ts holds it equal to the content.
 */
export const SURAH_AYAT: Readonly<Record<(typeof SURAH_SLUGS)[number], number>> = {
  "al-fatihah": 7,
  "al-ikhlas": 4,
  "al-falaq": 5,
  "an-nas": 6,
};

/** The hub, the front page: /belajar/{locale}. It has a root layout of its own (app/(front)), so every link to
 *  it carries prefetch={false}: a lesson must not fetch the sky's styles and fonts beforehand. */
export const hubHref = () => "/";

/** The Qur'an track's landing page (surah list). */
export const quranHref = () => `/${QURAN}`;

/** One surah: its list of ayat. */
export const surahHref = (slug: string) => `/${QURAN}/${slug}`;

/**
 * The path segment of LESSON ZERO under the track — "Pengantar", the curriculum's lesson with no
 * ayah that opens the course (harakat and the three kinds of word; kurikulum-dasar.md decision
 * 1). No surah has this slug (SURAH_SLUGS), so the static route wins over /quran/[surah] and
 * the proxy's surah gate lets it through: it is published whenever the track is.
 */
export const INTRO_SEGMENT = "pengantar";

/** Lesson zero: /quran/pengantar. */
export const introHref = () => `/${QURAN}/${INTRO_SEGMENT}`;

/**
 * The surah that hosts lesson zero: the one whose harakat primer plays there (src/lib/curriculum.ts
 * ZERO_HOST, which derives it from the content; src/lib/routes.test.ts holds the two equal). Written out
 * here because src/proxy.ts decides, per request, whether lesson zero may be indexed — only while its
 * surah is published (lib/curriculum.ts introOpen) — and the proxy must not import the content.
 */
export const INTRO_HOST = "al-fatihah";

/**
 * One ayah's lesson; with `wordLoc` ("1:2:3"), straight to that word's card
 * ("#w-1-2-3", the id WordCard renders).
 */
export function ayahHref(slug: string, ayah: number, wordLoc?: string) {
  const path = `/${QURAN}/${slug}/${ayah}`;
  return wordLoc ? `${path}#${wordAnchorId(wordLoc)}` : path;
}

/** DOM id of a word card, from its loc: "1:2:3" → "w-1-2-3". */
export const wordAnchorId = (loc: string) => `w-${loc.replaceAll(":", "-")}`;

/**
 * The basic curriculum, explained: which lesson teaches what, in teaching order
 * (docs/belajar-plan.md L30). A static segment beside [surah], so it wins over
 * it; no surah slug may be "kurikulum" (src/lib/routes.test.ts).
 */
export const curriculumHref = () => `/${QURAN}/kurikulum`;

/**
 * The cheat sheet, "Rumus singkat": one short formula per step of the basic curriculum, each beside
 * the kitab sentence it restates (docs/belajar-plan.md L32). A static segment beside [surah], like
 * the curriculum page's: no surah slug may be "rumus" (src/lib/routes.test.ts).
 */
export const rumusHref = () => `/${QURAN}/rumus`;

/**
 * The page of ONE lesson of the basic curriculum (content/curriculum.json
 * `lessons`), or null: the lesson has no page. Every link the curriculum page
 * draws to a lesson is built here, and nowhere else.
 *
 * - An ayah lesson of a surah that has lesson pages (`slug`): that ayah's page.
 * - Lesson "0", the introduction with no ayah: its own page (introHref,
 *   /quran/pengantar; 2026-10-13). It belongs to no surah, but it is played
 *   from the surah that hosts it, so it may be SHOWN as a link only while it
 *   is written and that surah is published — one rule, lib/curriculum.ts
 *   introOpen, which the track page's card and the curriculum page both ask.
 *   The same rule is held by routes.test.ts, curriculumOutline.test.ts and
 *   curriculum-page.test.ts, and by `reachable` in scripts/ci/surahs-smoke.mjs
 *   (curriculumPage) and scripts/ci/screenshots.mjs (curriculumCheck).
 * - A segment of a long ayah ("2:255/3", Ayat Kursi): no route.
 *
 * WHETHER a lesson may be shown as a link is not decided here (this file stays
 * free of imports): the caller asks lib/features.ts for the published surahs
 * (src/lib/curriculumOutline.ts).
 */
export function lessonHref(lesson: { id: string; slug?: string; ayah?: number; segment?: number }): string | null {
  if (lesson.id === "0") return introHref();
  if (!lesson.slug || lesson.ayah === undefined || lesson.segment !== undefined) return null;
  return ayahHref(lesson.slug, lesson.ayah);
}

/** The Ilmu Waris track's segment: /belajar/{locale}/waris/… (docs/waris-plan.md §9.1). */
const WARIS = "waris";

/**
 * Ilmu Waris (Faraidh) links. The report's answers travel only in the URL
 * FRAGMENT ("#j=v1.…", plan D9): never a query string, which would reach the
 * server in the Referer of every request the page makes. `hitung({ baru: true })` asks
 * the questionnaire for a fresh start ("#baru"), for "Hitung untuk beliau".
 */
export const warisHref = {
  /** Track home: /waris */
  track: () => `/${WARIS}`,
  /** The questionnaire "Hitung waris keluarga saya". */
  hitung: (opts?: { baru?: boolean }) => (opts?.baru ? `/${WARIS}/hitung#baru` : `/${WARIS}/hitung`),
  /** The report "Rekomendasi Pembagian Waris"; with a share token, its fragment link. */
  laporan: (token?: string) => (token ? `/${WARIS}/laporan#j=${token}` : `/${WARIS}/laporan`),
} as const;

/** Shared library, hub level. */
export const conceptIndexHref = () => "/konsep";
export const conceptHref = (id: string) => `/konsep/${id}`;
export const lexemeHref = (id: string) => `/kosakata/${id}`;

/** The Qur'an vocabulary list, ranked by frequency: /kosakata, and one word by its rank. */
export const kosakataHref = () => "/kosakata";
export const kosakataWordHref = (rank: number) => `/kosakata/kata/${rank}`;
export const kosakataPathHref = () => "/kosakata/bertahap";
export const kosakataBatchHref = (level: number, batch: number) => `/kosakata/bertahap/${level}/${batch}`;
export const kosakataBatchTestHref = (level: number, batch: number) => `/kosakata/bertahap/${level}/${batch}/tes`;
export const kosakataLevelTestHref = (level: number) => `/kosakata/bertahap/${level}/tes`;

/** Sources & licences. */
export const creditsHref = () => "/kredit";
