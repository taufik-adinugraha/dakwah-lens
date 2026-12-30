import { and, desc, eq, inArray, isNull, or, sql, type SQL } from "drizzle-orm";

import { db, schema } from "@/db";
import { classifyThemeGroup, LAINNYA_GROUP } from "@/lib/dashboard-metrics";
import { localeAwareFormat } from "@/lib/date-id";
import { isInsulting } from "@/lib/insulting-title";
import type { Post } from "@/sky/pages/topic/data";
import { headline } from "@/sky/pages/radar/data";
import { TONES } from "@/sky/pages/radar-source/tone-lines";

/* What the page of a theme and its button "Muat lebih banyak" (actions.ts) read, once for both. */

/** The page looks back this far for the last day with posts. What it shows are the seven days up to that one (topicData). */
export const LAST_14_DAYS = sql`posted_at >= now() - interval '14 days'`;

/** Jakarta's day of a post, "2026-12-29". */
export const DAY = sql<string>`to_char(posted_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')`;

/** How many posts come at once. */
export const PAGE_SIZE = 25;

/** The topics of a theme. Which theme a topic belongs to is decided in code (THEME_GROUPS in dashboard-metrics.ts),
 *  not in SQL, so all of them are read: some 50 to 200. */
export async function topicsOf(group: string) {
  const all = await db
    .select({ id: schema.topics.id, label: schema.topics.label, keywords: schema.topics.keywords })
    .from(schema.topics);
  return all.filter((topic) => classifyThemeGroup(topic.label) === group);
}

/**
 * The `social_posts` WHERE clause that defines "posts in this theme".
 *
 * Hybrid match, the same as the briefing pipeline:
 *   - `theme_group = $group`, the label of the nightly batch;
 *   - for rows without one: `topic_id` is one of the theme's topics.
 * For Lainnya also the rows that have neither.
 *
 * With `topic` (one of the theme's own) only the posts of that topic.
 */
export function scopeOf(group: string, topicIds: string[], topic: string | null): SQL {
  if (topic && topicIds.includes(topic)) return eq(schema.socialPosts.topicId, topic);
  const branches: SQL[] = [eq(schema.socialPosts.themeGroup, group)];
  if (topicIds.length > 0)
    branches.push(and(isNull(schema.socialPosts.themeGroup), inArray(schema.socialPosts.topicId, topicIds))!);
  if (group === LAINNYA_GROUP)
    branches.push(and(isNull(schema.socialPosts.themeGroup), isNull(schema.socialPosts.topicId))!);
  return branches.length > 1 ? or(...branches)! : branches[0];
}

/** The newest posts of a scope since a day in Jakarta, one page of them. One more than asked for is read, to know whether
 *  there are others. `next` is where the page after it begins: titles that insult are left out, so it isn't the number of
 *  posts. */
export async function readPosts(
  scope: SQL,
  { since, tone, offset, limit, locale }: { since: string; tone: Post["tone"]; offset: number; limit: number; locale: string },
): Promise<{ posts: Post[]; more: boolean; next: number }> {
  const rows = await db
    .select({
      id: schema.socialPosts.id,
      text: schema.socialPosts.text,
      author: schema.socialPosts.author,
      url: schema.socialPosts.url,
      platform: schema.socialPosts.platform,
      postedAt: schema.socialPosts.postedAt,
      sentimentLabel: schema.socialPosts.sentimentLabel,
    })
    .from(schema.socialPosts)
    .where(
      and(
        scope,
        tone ? eq(schema.socialPosts.sentimentLabel, tone) : undefined,
        LAST_14_DAYS,
        sql`posted_at >= ${`${since} 00:00`}::timestamp AT TIME ZONE 'Asia/Jakarta'`,
        sql`posted_at <= now()`,
      ),
    )
    .orderBy(desc(schema.socialPosts.postedAt))
    .limit(limit + 1)
    .offset(offset);
  return {
    more: rows.length > limit,
    next: offset + limit,
    posts: rows.slice(0, limit).map((row) => ({
      id: row.id,
      title: headline(row.text, 220),
      author: row.author?.trim() || null,
      url: row.url?.startsWith("http") ? row.url : null,
      platform: row.platform,
      day: row.postedAt && localeAwareFormat(row.postedAt, locale, { day: "numeric", month: "long", timeZone: "Asia/Jakarta" }),
      tone: TONES.find((t) => t === row.sentimentLabel) ?? null,
    })).filter(({ title }) => !isInsulting(title)),
  };
}
