import { connection } from "next/server";

import { SURAH_SLUGS } from "./routes";

/**
 * BELAJAR_WARIS — the Ilmu Waris (Faraidh) track is hidden on the live site for now (operator,
 * 2026-10-10: "let's hide warisan at the moment"; docs/belajar-plan.md L12). Its code, content
 * and CI checks stay; only what visitors can reach changes:
 *   - src/proxy.ts answers every /{locale}/waris… URL with the module's own 404, so nothing of
 *     the track renders (not its pages, not their titles);
 *   - the hub lists no Ilmu Waris card.
 *
 * `BELAJAR_WARIS=on` shows it again, with no rebuild: unlike BELAJAR_PUBLIC (lib/flags.ts) it is
 * read per request. On the VM, add the line to /srv/dakwah-lens/belajar.env (deploys keep it;
 * deploy.sh rewrites that file only when it must recreate the database credential, and the track
 * is then hidden again) and recreate the container so it reads the file again:
 *   flock -w 1800 /srv/dakwah-lens/.deploy.lock \
 *     docker compose -f /srv/dakwah-lens/belajar/current/docker-compose.yml up -d --force-recreate
 * (a plain `docker restart` keeps the old environment). Any other value, or none (the production
 * default), hides it. CI runs the waris smoke, screenshot and end-to-end checks on a container
 * started with the switch on, and checks that the default container hides the track.
 */
export function warisSwitchOn(): boolean {
  return process.env.BELAJAR_WARIS === "on";
}

/**
 * The switch, for a page: waits for the request first (connection()), so the page renders at
 * request time and never bakes the build machine's value into a prerendered page.
 */
export async function warisVisible(): Promise<boolean> {
  await connection();
  return warisSwitchOn();
}

/**
 * BELAJAR_KOSAKATA_EN — the Kosakata list in English is hidden for now (operator, 2026-11-03: "at the
 * moment, hide the english version"; docs/belajar-plan.md L37). Only the list's own pages: /en/kosakata
 * and what is under /kata and /bertahap. /en/kosakata/{id} is another page, a lesson word's full entry,
 * which the lessons in English link to, so it stays. src/proxy.ts answers the hidden ones with the
 * module's 404, and the English hub shows no card. `BELAJAR_KOSAKATA_EN=on` shows them again with no
 * rebuild, the same way as BELAJAR_WARIS above.
 */
export function kosakataEnglishOn(): boolean {
  return process.env.BELAJAR_KOSAKATA_EN === "on";
}

/**
 * BELAJAR_ENGLISH — `=off` sends every /en address to the same page in Indonesian (src/proxy.ts), with a
 * temporary redirect. The live site has it off for now (owner, 2026-12-26: "temporarily disable language
 * selection in the app, all in bahasa only"), set in deploy/belajar/docker-compose.yml beside the main
 * site's own switch (ENGLISH_ON, web/src/i18n/routing.ts); turn both together. Any other value, or none,
 * keeps the English pages: CI's containers run without the line, so their checks go on as before.
 */
export function englishOff(): boolean {
  return process.env.BELAJAR_ENGLISH === "off";
}

/**
 * BELAJAR_KOSAKATA_BERTAHAP — whether Kosakata opens on its learning path (operator, 2026-11-03;
 * docs/belajar-plan.md L38). The pages answer at /kosakata/bertahap either way, so the operator can try
 * them on the live site. `=on` adds the tabs on the list, sends bare /kosakata to the path (src/proxy.ts)
 * and points the hub's card there, with its own text, with no rebuild, the same way as BELAJAR_WARIS above.
 * Search engines follow it (lib/indexing.ts): while it is off the path is reachable but unlisted, so its
 * overview page is `noindex` and out of the sitemap; its batch cards and tests never are indexed.
 */
export function kosakataPathListed(): boolean {
  return process.env.BELAJAR_KOSAKATA_BERTAHAP === "on";
}

/**
 * BELAJAR_KOSAKATA_WORDS_INDEXED — whether the vocabulary's 4,832 word pages (/kosakata/kata/{rank})
 * may be indexed by search engines (docs/belajar-plan.md L42). Off by default: the pages are open
 * to anyone, and linked from the list, but carry `noindex, follow` and are not in the sitemap. The
 * list's own pages (a hundred words each, with their meanings) are what the index gets first;
 * thousands of short word pages, each a few hundred characters of AI-assisted meanings, are a
 * bigger step and the operator's call to take once the list's pages have been seen to do well in
 * Search Console. `=on` takes it, with no rebuild, the same way as BELAJAR_WARIS above: the word
 * pages' robots tag, the header (src/proxy.ts) and the sitemap all read it per request.
 */
export function kosakataWordsIndexed(): boolean {
  return process.env.BELAJAR_KOSAKATA_WORDS_INDEXED === "on";
}

/**
 * BELAJAR_SURAHS — the surahs of the Qur'an track visitors can reach (operator, 2026-10-10:
 * "let's focus on alfatihah first, show cards for other surah as 'segera hadir', but not
 * clickable"; docs/belajar-plan.md L14). A comma-separated list of lesson slugs
 * (lib/routes.ts SURAH_SLUGS); unset (the production default) publishes Al-Fatihah only. A surah
 * the list leaves out keeps its code, content and CI checks; only what visitors can reach changes:
 *   - src/proxy.ts answers every /{locale}/quran/{slug}… URL of it with the module's own 404 (the
 *     pre-hub /{locale}/{slug} URLs too, once next.config.ts has redirected them there);
 *   - the track page shows it as a "Segera hadir" card that is not a link, and the hub's
 *     "Tersedia sekarang" leaves it out;
 *   - nothing links into it: not the track's ayah chips, not the end of the surah before it
 *     (which asks /belajar/api/surahs, the lesson pages being prerendered), not a concept's
 *     examples or a word's "Muncul dalam pelajaran" list (they show the place as plain text).
 *
 * Read per request, like BELAJAR_WARIS, so showing a surah is an env change, not a rebuild: on
 * the VM, set the line in /srv/dakwah-lens/belajar.env to every surah to show, e.g.
 *   BELAJAR_SURAHS=al-fatihah,al-ikhlas,al-falaq,an-nas
 * and recreate the container with the command above (deploys keep the line, except when deploy.sh
 * must rewrite the file for a new database credential: only Al-Fatihah shows again). Each slug is
 * trimmed and lower-cased, and one that names no lesson is ignored; a value naming no lesson at
 * all counts as unset, so a typo cannot empty the track. CI runs the Mu'awwidzat smoke and
 * screenshot checks on a container started with every surah listed, and checks that the default
 * container hides them.
 */
export const DEFAULT_SURAHS: readonly string[] = ["al-fatihah"];

/** Slugs of the published surahs, in mushaf order (SURAH_SLUGS order). */
export function publishedSurahs(): string[] {
  const listed = new Set((process.env.BELAJAR_SURAHS ?? "").split(",").map((s) => s.trim().toLowerCase()));
  const known = SURAH_SLUGS.filter((slug) => listed.has(slug));
  return known.length > 0 ? known : [...DEFAULT_SURAHS];
}

/**
 * Is this surah's lesson published? Synchronous, for server components inside a page that has
 * already awaited visibleSurahs() (src/components/library/ConceptCard.tsx); in a page that has
 * not, the build machine's value would be prerendered.
 */
export function surahPublished(slug: string): boolean {
  return publishedSurahs().includes(slug);
}

/**
 * BELAJAR_UNLISTED — surahs that ANSWER at their URL but are not listed or linked anywhere
 * (operator, 2026-10-20, on Al-Ikhlas: "slug is active but not linked yet until i say so after
 * review"). A comma-separated list of lesson slugs; unset, the default is DEFAULT_UNLISTED; set
 * (even to nothing) it is the list. A surah in BELAJAR_SURAHS is published and listed; one here
 * that is not there is reachable only by its address:
 *   - src/proxy.ts lets its /{locale}/quran/{slug}… URLs through (reachableSurahs());
 *   - everything that lists or links a surah keeps reading publishedSurahs(), so the track page
 *     still shows it as a "Segera hadir" card that is not a link, the hub, the curriculum, the
 *     cheat sheet, the credits and the concept and word pages do not mention it as a lesson, and
 *     /belajar/api/surahs (the end of the surah before it) does not send anyone there.
 * Showing it for real later is one line: add the slug to BELAJAR_SURAHS (it needs no change here).
 * Read per request, like BELAJAR_SURAHS.
 * While the module is public (lib/flags.ts) an unlisted lesson must still stay out of search engines:
 * src/proxy.ts answers its pages with `X-Robots-Tag: noindex` (lib/indexing.ts) and the sitemap does not
 * list them. Both read publishedSurahs() per request, so publishing the surah makes it indexable at once.
 */
export const DEFAULT_UNLISTED: readonly string[] = ["al-ikhlas"];

/** Slugs of the unlisted surahs (not published, but reachable), in mushaf order. */
export function unlistedSurahs(): string[] {
  const raw = process.env.BELAJAR_UNLISTED;
  const listed = new Set(raw === undefined ? DEFAULT_UNLISTED : raw.split(",").map((s) => s.trim().toLowerCase()));
  const published = new Set(publishedSurahs());
  return SURAH_SLUGS.filter((slug) => listed.has(slug) && !published.has(slug));
}

/** Slugs of the surahs whose URLs answer: the published ones and the unlisted ones. Only the proxy asks. */
export function reachableSurahs(): string[] {
  const reachable = new Set([...publishedSurahs(), ...unlistedSurahs()]);
  return SURAH_SLUGS.filter((slug) => reachable.has(slug));
}

/**
 * The published surahs, for a page: after connection(), so the page renders at request time and
 * never bakes the build machine's value into a prerendered page (as warisVisible()).
 */
export async function visibleSurahs(): Promise<string[]> {
  await connection();
  return publishedSurahs();
}
