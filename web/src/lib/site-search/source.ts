import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/db";
import { BRIEFING_GROUPS, briefingName, FIQH_GROUP, ISLAMIC_OCCASION_GROUP, NATIONAL_GROUP, stripWordCountAnnotations, TAFSIR_GROUP } from "@/lib/briefing-data";
import { briefingListedSql, LIBRARY_LISTED_DAYS } from "@/lib/briefing-listing";
import { mediaVideos } from "@/lib/media-videos";

import type { Source } from "./index";
import { videoEntry } from "./static";

const list = (values: readonly string[]) => sql.join(values.map((v) => sql`${v}`), sql`, `);
const TRACKS = [...BRIEFING_GROUPS, FIQH_GROUP, TAFSIR_GROUP, ISLAMIC_OCCASION_GROUP, NATIONAL_GROUP];

/** The briefings a visitor may find (lib/briefing-listing.ts): those the library lists, and which of them the rest of the
 *  site does. Of each day and track the one that its address opens, which is the last saved. */
export const database: Source = {
  async listed() {
    const rows = (await db.execute(sql`
      SELECT DISTINCT ON ((generated_at AT TIME ZONE 'Asia/Jakarta')::date, theme_group, occasion_slug)
        id, generated_at, theme_group, occasion_slug, headline_stats->>'occasion_name' AS occasion_name,
        headline_stats->>'gregorian_date' AS event_date,
        ${briefingListedSql()} AS listed,
        md5(summary_md) AS hash
      FROM briefings
      WHERE theme_group IN (${list(TRACKS)})
        AND ${briefingListedSql(undefined, LIBRARY_LISTED_DAYS)}
      ORDER BY (generated_at AT TIME ZONE 'Asia/Jakarta')::date, theme_group, occasion_slug, generated_at DESC
    `)) as unknown as Array<{
      id: string;
      generated_at: Date | string;
      theme_group: string;
      occasion_slug: string | null;
      occasion_name: string | null;
      event_date: string | null;
      listed: boolean;
      hash: string;
    }>;
    return rows.map((r) => ({
      id: r.id,
      hash: r.hash,
      themeGroup: r.theme_group,
      occasionSlug: r.occasion_slug,
      name: briefingName({ themeGroup: r.theme_group, headlineStats: r }),
      generatedAt: new Date(r.generated_at),
      eventDate: r.event_date,
      listed: r.listed,
    }));
  },
  // The list the Video page has: YouTube's feed, kept for an hour, and our own list when it can't be reached.
  videos: async () => (await mediaVideos()).map(videoEntry),
  async texts(ids) {
    const rows = (await db.execute(sql`
      SELECT id, summary_md FROM briefings WHERE id IN (${list(ids)})
    `)) as unknown as Array<{ id: string; summary_md: string }>;
    return new Map(rows.map((r) => [r.id, stripWordCountAnnotations(r.summary_md) ?? ""]));
  },
};
