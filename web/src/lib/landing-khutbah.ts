import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/db";
import { BRIEFING_GROUPS, briefingSlug, extractDeliverableSection } from "@/lib/briefing-data";
import { EDITION_WINDOW_HOURS } from "@/lib/briefing-edition";
import { briefingListedSql } from "@/lib/briefing-listing";
import { sectionTitle } from "@/lib/khutbah-kultum";
import { cached } from "@/lib/stale-while-revalidate";

/** How long the titles are kept before they are read again. A briefing is saved a few times a week,
 *  so an hour is invisible to a visitor. */
const LANDING_TTL_MS = 60 * 60 * 1000;

/** The home page names at most this many khutbah; the rest are in /khutbah-kultum. */
const MAX_KHUTBAH = 5;

export type WeekKhutbah = { themeGroup: string; title: string; href: string };

export type KhutbahRow = { themeGroup: string; generatedAt: Date; summaryMd: string };

/** One line per briefing that has a khutbah with a title of its own, newest first. The title is
 *  the section's own heading, word for word. */
export function weekKhutbahOf(rows: KhutbahRow[]): WeekKhutbah[] {
  return [...rows]
    .sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime())
    .flatMap((r) => {
      const section = extractDeliverableSection(r.summaryMd, "khutbah");
      const title = section && sectionTitle(section.heading);
      if (!title) return [];
      return [{ themeGroup: r.themeGroup, title, href: `/d/${briefingSlug(r.generatedAt, r.themeGroup)}/khutbah` }];
    })
    .slice(0, MAX_KHUTBAH);
}

/**
 * The newest weekly edition only (the rule of briefing-edition.ts): the newest listed theme
 * briefing and the ones saved in the hours before it. From 31 December 2026 an edition has five
 * themes, not all 14, so "the latest briefing of each theme" would mix last week's khutbah with
 * this week's.
 */
async function loadWeekKhutbah(): Promise<WeekKhutbah[]> {
  const rows = (await db.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (theme_group) theme_group, generated_at, summary_md
      FROM briefings
      WHERE theme_group IN (${sql.join(BRIEFING_GROUPS.map((g) => sql`${g}`), sql`, `)})
        AND occasion_slug IS NULL
        AND ${briefingListedSql()}
      ORDER BY theme_group, generated_at DESC
    )
    SELECT * FROM latest
    WHERE generated_at >= (SELECT max(generated_at) FROM latest) - make_interval(hours => ${EDITION_WINDOW_HOURS}::int)
  `)) as unknown as Array<{ theme_group: string; generated_at: Date | string; summary_md: string | null }>;
  return weekKhutbahOf(
    rows.map((r) => ({
      themeGroup: r.theme_group,
      generatedAt: new Date(r.generated_at),
      summaryMd: r.summary_md ?? "",
    })),
  );
}

/** Kept for an hour, because the query reads whole briefings; instrumentation.ts asks once at boot,
 *  so the first visit after a deploy doesn't wait for it. Without a database the page still opens, without a khutbah on it. */
export async function getWeekKhutbah(): Promise<WeekKhutbah[]> {
  try {
    return await cached("landing:khutbah", loadWeekKhutbah, { ttlMs: LANDING_TTL_MS });
  } catch (err) {
    console.warn(`[landing] no khutbah titles: ${err instanceof Error ? err.message : String(err)}`);
    return [];
  }
}
