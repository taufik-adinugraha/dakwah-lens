import "server-only";

import { briefingSlug, getThemeBriefings, type ThemeBriefing } from "@/lib/briefing-data";
import { groupsOf, LAINNYA_GROUP, slugifyGroup, type WeekRow } from "@/lib/dashboard-metrics";
import { getRadarOverview, RADAR_TTL_MS } from "@/lib/radar-data";
import { cached } from "@/lib/stale-while-revalidate";

import type { River } from "./View";

/** The week of /radar as a river: only the two kinds that are read today, the rest is paused. */
export function riverOf(week: WeekRow[], edition: Map<string, ThemeBriefing>): River | null {
  const read = week.filter((row) => row.platform === "mainstream" || row.platform === "youtube");
  const posts = new Map(groupsOf(read).map((g) => [g.group, g.posts]));
  const of = (platform: string) =>
    read.reduce((sum, row) => sum + (row.platform === platform ? row.posts : 0), 0);
  const river = { news: of("mainstream"), youtube: of("youtube"), outside: posts.get(LAINNYA_GROUP) ?? 0 };
  if (!river.news || !river.youtube || !edition.size) return null;
  return {
    ...river,
    edition: [...edition.values()].map(({ themeGroup, generatedAt }) => ({
      slug: slugifyGroup(themeGroup),
      name: themeGroup,
      posts: posts.get(themeGroup) ?? 0,
      href: `/briefings/${briefingSlug(generatedAt, themeGroup)}`,
    })),
  };
}

/**
 * The counts come from the copy that /radar keeps; the edition is one light query. Both together are
 * kept as long as the radar's numbers. If they can't be read, the page stands without its river.
 */
export async function readRiver(): Promise<River | null> {
  const load = async () => {
    const [{ week }, { edition }] = await Promise.all([getRadarOverview(), getThemeBriefings()]);
    return riverOf(week, edition);
  };
  try {
    return await cached("how-it-works:river", load, { ttlMs: RADAR_TTL_MS });
  } catch (error) {
    console.warn("[how-it-works] no river:", error);
    return null;
  }
}
