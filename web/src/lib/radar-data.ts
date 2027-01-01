/**
 * What the public /radar pages read, kept in the in-process cache
 * (stale-while-revalidate.ts) instead of being queried on every visit.
 *
 * Why (2026-11-26): /radar took 5 to 10 s to open and /radar/youtube 16 s, the
 * same on a second visit seconds later. The pages ask for `revalidate = 300`,
 * but the locale layout reads the session cookie (Header →
 * auth()), so every page renders on every request and that setting never
 * applies. /radar/<platform> counted every post the platform ever had, one query
 * after the other (since 2026-12-28: the last seven days, except for a paused
 * platform). The data changes when ingest runs (news every 2 h, labels nightly),
 * so a visitor gets the last copy at once and a new one is built behind the visit.
 *
 * Only data shared by every visitor lives here. The session (`auth()`) is read
 * by the page itself, per request, never cached.
 */
import { PLATFORM_SLUGS } from "@/data/drilldowns";
import {
  getPlatformInsights,
  getThemeBriefings,
  getTopEngagedPosts,
  type InsightsFilters,
  type TopEngagedPost,
} from "@/lib/briefing-data";
import {
  getRisingVideos,
  getThemeGroupReachDelta,
  getTopIssues,
  readRegionWeek,
  readTopicWeek,
  readWeek,
  type RegionWeekRow,
  type RisingVideo,
  type ThemeGroupReach,
} from "@/lib/dashboard-metrics";
import { isPausedPlatform } from "@/lib/ingest-status";
import { cached } from "@/lib/stale-while-revalidate";

/** How long a copy counts as fresh. Ingest adds news every 2 h, so a copy is
 *  at most one ingest behind. */
export const RADAR_TTL_MS = 15 * 60 * 1000;

/** A paused platform shows everything it still has, which no longer changes but
 *  takes seconds to count, so its old copy may be handed out for longer. The
 *  7-day views keep the cache's 24 h default. */
const maxStale = (platform: string) => (isPausedPlatform(platform) ? 3 * 24 * 3_600_000 : undefined);

/**
 * Every number on /radar comes from the same week: `week` holds the counts per platform, sentiment
 * and theme, `topics` what is said about each topic, `days` how the topics rose and fell. The page
 * adds up what it shows (src/sky/pages/radar/data.ts).
 */
async function loadOverview() {
  const [week, topics, days, { edition }] = await Promise.all([
    readWeek(),
    // High cap, not "no limit" — the SQL HAVING count >= 2 already does the
    // real curation; this just protects against a pathological ingest spike.
    getTopIssues(100),
    readTopicWeek(),
    getThemeBriefings(),
  ]);
  return { week, topics, days, briefed: [...edition.keys()] };
}

export type RadarOverview = Awaited<ReturnType<typeof loadOverview>>;

export function getRadarOverview(): Promise<RadarOverview> {
  return cached("radar:overview", loadOverview, { ttlMs: RADAR_TTL_MS });
}

/** The key must name every filter the query obeys. Only `mainstream` obeys
 *  scope and region (buildPlatformFilter in briefing-data.ts); every other
 *  platform shares one copy whatever the URL says. */
function insightsKey(platform: string, filters?: InsightsFilters): string {
  if (platform !== "mainstream") return `radar:platform:${platform}`;
  return `radar:platform:mainstream:${filters?.scope ?? "all"}:${filters?.region ?? ""}`;
}

export function getCachedPlatformInsights(platform: string, filters?: InsightsFilters) {
  return cached(insightsKey(platform, filters), () => getPlatformInsights(platform, filters), {
    ttlMs: RADAR_TTL_MS,
    maxStaleMs: maxStale(platform),
  });
}

export type PlatformExtras = {
  risingVideos: RisingVideo[];
  topEngaged: TopEngagedPost[];
  themeGroupReach: ThemeGroupReach[];
  /** Only for the news: the week per region, for the map. */
  regions: RegionWeekRow[];
};

/** The secondary panels, which do not depend on scope or region. Which ones a
 *  platform shows is decided here, as the page did before. */
async function loadExtras(platform: string): Promise<PlatformExtras> {
  // YouTube is the only platform with a view-count time series (rising
  // videos). X / Instagram / YouTube carry engagement at ingest. The reach
  // widget needs engagement or a per-article count; TikTok and Facebook have
  // neither.
  const isYouTube = platform === "youtube";
  const hasEngagement = platform === "x" || platform === "instagram" || platform === "youtube";
  const showBucketReach =
    platform === "youtube" || platform === "x" || platform === "instagram" || platform === "mainstream";
  const [risingVideos, topEngaged, themeGroupReach, regions] = await Promise.all([
    isYouTube ? getRisingVideos(10) : Promise.resolve([] as RisingVideo[]),
    hasEngagement ? getTopEngagedPosts(platform, 10) : Promise.resolve([] as TopEngagedPost[]),
    showBucketReach ? getThemeGroupReachDelta(platform) : Promise.resolve([] as ThemeGroupReach[]),
    platform === "mainstream" ? readRegionWeek() : Promise.resolve([] as RegionWeekRow[]),
  ]);
  return { risingVideos, topEngaged, themeGroupReach, regions };
}

export function getCachedPlatformExtras(platform: string): Promise<PlatformExtras> {
  return cached(`radar:extras:${platform}`, () => loadExtras(platform), {
    ttlMs: RADAR_TTL_MS,
    maxStaleMs: maxStale(platform),
  });
}

/** Load /radar and every unfiltered /radar/<platform> at boot, so the first
 *  visits after a deploy find them ready. One page at a time, never all at
 *  once: each platform reads a large part of social_posts, and the VM has
 *  2 GB (parallel heavy reads have taken prod down before). */
export async function warmRadar(): Promise<void> {
  await getRadarOverview();
  for (const platform of PLATFORM_SLUGS) {
    await getCachedPlatformInsights(platform);
    await getCachedPlatformExtras(platform);
  }
}
