/**
 * Briefing listing window (operator decision 2026-10-29).
 *
 * A briefing stays LISTED for `BRIEFING_LISTED_DAYS` after it is saved.
 * After that it is unlisted: it drops out of every listing — the
 * /briefings hub (14-grid + Edisi Khusus), group pages, edition
 * navigation, the public flyer gallery,
 * discussion rooms, the landing page, dashboard kits and the sitemap —
 * and its own pages carry `noindex`. A direct link still opens:
 * `getBriefingBySlug` does not apply this rule, so links people shared
 * or saved keep working. Nothing is deleted.
 *
 * Since 2026-12-26 the /briefings hub and the theme rooms also give the date
 * of, and a link to, the last briefing of a theme that is not in the newest
 * edition, whatever its age (`getThemeBriefings`): with five themes a week a
 * theme can go weeks without one. The page behind it still says `noindex`.
 *
 * Applies to every track (weekly themes, Fiqh, Tafsir, occasion and
 * national editions). One exception: an occasion edition saved more
 * than `BRIEFING_LISTED_DAYS` ahead of its event stays listed until the
 * event day (`headline_stats.gregorian_date`, WIB) — it is not stale yet.
 *
 * The library (/khutbah-kultum: every kind of material, with a search of its
 * own) goes back further, `LIBRARY_LISTED_DAYS` (operator decision
 * 2026-12-31). Only its own lists: a text in it that is older than
 * `BRIEFING_LISTED_DAYS` is in no other listing and in no search of the site,
 * and its page says `noindex` and of which week it is. Its texts stand in the
 * server's memory: with the whole texts of December 2026 (71 briefings) 30
 * days take 36 MB, 10 days 15; with five themes a week 19 and 9.
 */
import { sql } from "drizzle-orm";

export const BRIEFING_LISTED_DAYS = 10;

/** How long the library lists a text; never less than the rest of the site. */
export const LIBRARY_LISTED_DAYS = 30;

/**
 * What search engines may keep after a briefing has left the lists. A page needs weeks to find its place in Google, and
 * ten days later it said `noindex`. So the pieces that are worth reading later stay in the index: the khutbah, kultum
 * and story chosen for the week (`headline_stats.hub_pick`, manual_briefing.py hub-pick) and the eight articles of the
 * weekly fiqh and tafsir. Everything else of a briefing leaves as before. Nothing comes back into the lists, and every
 * such page still says of which week it is. Only from `SEARCH_KEEPS_FROM` on: older texts were made by older rules.
 */
export const SEARCH_KEEPS_FROM = "2026-12-24";

/** SQL predicate: a briefing with at least one piece that stays in the index. */
export function keptInSearchSql() {
  return sql`(
    generated_at >= ${sql.raw(`'${SEARCH_KEEPS_FROM}T00:00:00+07:00'::timestamptz`)}
    AND (theme_group IN ('Fiqh Pekan Ini', 'Tafsir Pekan Ini') OR jsonb_typeof(headline_stats->'hub_pick') = 'object')
  )`;
}

/** May this piece stay in the index after its briefing has left the lists? */
export function isKeptInSearch(row: { generatedAt: Date; headlineStats?: unknown }, part: string): boolean {
  if (new Date(row.generatedAt).getTime() < Date.parse(`${SEARCH_KEEPS_FROM}T00:00:00+07:00`)) return false;
  if (/^(?:artikel|tafsir)-[1-4]$/.test(part)) return true;
  const picks = (row.headlineStats as { hub_pick?: unknown } | null | undefined)?.hub_pick;
  return !!picks && typeof picks === "object" && Object.hasOwn(picks, part);
}

/** SQL predicate: this briefings row is still listed. `alias` qualifies
 *  the columns when the query aliases the table (`FROM briefings i`).
 *  `days`: only the library passes its own. */
export function briefingListedSql(alias?: string, days: number = BRIEFING_LISTED_DAYS) {
  const col = (name: string) => sql.raw(alias ? `${alias}.${name}` : name);
  return sql`(
    ${col("generated_at")} >= now() - interval '${sql.raw(String(days))} days'
    OR (
      ${col("occasion_slug")} IS NOT NULL
      AND CASE
        WHEN ${col("headline_stats")}->>'gregorian_date' ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
          THEN (${col("headline_stats")}->>'gregorian_date')::date
               >= (now() AT TIME ZONE 'Asia/Jakarta')::date
        ELSE false
      END
    )
  )`;
}

/** JS twin of `briefingListedSql`, for a row already fetched (page
 *  metadata decides `noindex` with it). */
export function isBriefingListed(
  row: {
    generatedAt: Date;
    occasionSlug?: string | null;
    headlineStats?: unknown;
  },
  now: Date = new Date(),
): boolean {
  const ageMs = now.getTime() - new Date(row.generatedAt).getTime();
  if (ageMs <= BRIEFING_LISTED_DAYS * 86_400_000) return true;
  if (!row.occasionSlug) return false;
  const raw = (row.headlineStats as { gregorian_date?: unknown } | null)
    ?.gregorian_date;
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const todayWib = now.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  return raw >= todayWib;
}
