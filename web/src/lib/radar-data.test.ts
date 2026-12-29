import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { beforeEach, describe, expect, it, vi } from "vitest";
import { routeFile } from "@/test/route-file";

// 2026-11-26: /radar took 5-10 s and /radar/youtube 16 s on every visit. The layout reads the
// session cookie, so `revalidate` never cached them, and /radar began with two lifetime counts
// of social_posts that nothing displayed (2.1 s + 3.4 s, one after the other). The figures now
// live in lib/radar-data.ts behind the in-process cache, and the boot hook loads them.

// The queries need the database, so they are replaced by counters. Every mocked reader records
// how many loads run at the same moment, so the warm-up's one-at-a-time rule can be checked.
const h = vi.hoisted(() => {
  const state = { calls: [] as string[], running: 0, peak: 0 };
  const fake = (name: string, value: unknown = []) =>
    vi.fn(async (...args: unknown[]) => {
      state.calls.push(`${name}(${args.map((a) => JSON.stringify(a)).join(",")})`);
      state.running += 1;
      state.peak = Math.max(state.peak, state.running);
      await new Promise((r) => setTimeout(r, 1));
      state.running -= 1;
      return value;
    });
  return { state, fake };
});
const calls = h.state.calls;

vi.mock("@/lib/briefing-data", () => ({
  getPlatformInsights: h.fake("getPlatformInsights", null),
  getTopEngagedPosts: h.fake("getTopEngagedPosts"),
}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));
// The sums over the week's rows are the real ones (dashboard-metrics.week.test.ts).
vi.mock("@/lib/dashboard-metrics", async (real) => ({
  ...(await real<typeof import("@/lib/dashboard-metrics")>()),
  readWeek: h.fake("readWeek"),
  getRisingVideos: h.fake("getRisingVideos"),
  getThemeGroupReachDelta: h.fake("getThemeGroupReachDelta"),
  getTopIssues: h.fake("getTopIssues"),
  getTopicDistribution7d: h.fake("getTopicDistribution7d"),
  getTopicsByPlatform7d: h.fake("getTopicsByPlatform7d"),
}));

const { clearCache } = await import("./stale-while-revalidate");
const radar = await import("./radar-data");

beforeEach(() => {
  clearCache();
  calls.length = 0;
  h.state.running = 0;
  h.state.peak = 0;
});

describe("the radar figures are kept", () => {
  it("a second visit does not query again", async () => {
    await radar.getRadarOverview();
    const first = calls.length;
    await radar.getRadarOverview();
    await radar.getCachedPlatformInsights("youtube");
    await radar.getCachedPlatformInsights("youtube");
    expect(first).toBe(4);
    expect(calls.length).toBe(5);
  });

  it("mainstream keeps one copy per scope and region, so a filter never shows another filter's figures", async () => {
    await radar.getCachedPlatformInsights("mainstream", { scope: "all", region: null });
    await radar.getCachedPlatformInsights("mainstream", { scope: "national", region: null });
    await radar.getCachedPlatformInsights("mainstream", { scope: "regional", region: "Aceh" });
    await radar.getCachedPlatformInsights("mainstream", { scope: "regional", region: "Bali" });
    await radar.getCachedPlatformInsights("mainstream", { scope: "regional", region: "Aceh" });
    expect(calls.filter((c) => c.startsWith("getPlatformInsights"))).toHaveLength(4);
  });

  it("other platforms ignore the filters, as their query does, and share one copy", async () => {
    await radar.getCachedPlatformInsights("youtube", { scope: "national", region: null });
    await radar.getCachedPlatformInsights("youtube", { scope: "all", region: null });
    expect(calls.filter((c) => c.startsWith("getPlatformInsights"))).toHaveLength(1);
  });

  it("each platform gets the panels it showed before", async () => {
    await radar.getCachedPlatformExtras("youtube");
    await radar.getCachedPlatformExtras("mainstream");
    await radar.getCachedPlatformExtras("tiktok");
    expect(calls.sort()).toEqual(
      [
        'getRisingVideos(10)',
        'getThemeGroupReachDelta("mainstream")',
        'getThemeGroupReachDelta("youtube")',
        'getTopEngagedPosts("youtube",10)',
      ].sort(),
    );
  });
});

describe("the boot warm-up", () => {
  it("loads /radar and every platform, one page at a time", async () => {
    await radar.warmRadar();
    expect(calls).toContain("readWeek()");
    for (const p of ["mainstream", "youtube", "tiktok", "x", "instagram", "facebook"]) {
      expect(calls.some((c) => c.startsWith(`getPlatformInsights("${p}"`))).toBe(true);
    }
    // /radar's own four queries run together (as the page always ran them); the platform
    // pages, which read most of social_posts, never overlap each other or /radar.
    const firstPlatform = calls.findIndex((c) => c.startsWith("getPlatformInsights"));
    expect(calls.slice(firstPlatform).every((c) => !c.startsWith("getTopIssues"))).toBe(true);
    expect(h.state.peak).toBeLessThanOrEqual(4);
  });

  it("never holds more than one platform load at once", async () => {
    await radar.getRadarOverview();
    h.state.peak = 0;
    await radar.warmRadar();
    expect(h.state.peak).toBeLessThanOrEqual(3);
  });
});

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
/** The code alone: the comments explain the old queries by name. */
const code = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("the pages read through the cache", () => {
  const RADAR = readFileSync(routeFile("radar/page.tsx"), "utf8");
  const PLATFORM = readFileSync(routeFile("radar/[platform]/page.tsx"), "utf8");

  it("/radar asks radar-data and runs none of its queries itself", () => {
    expect(RADAR).toMatch(/await getRadarOverview\(\)/);
    expect(RADAR).not.toMatch(/readWeek|getTopIssues\(|Distribution7d\(|ByPlatform7d\(/);
  });

  // It read the session for the "apply for access" box until 2026-12-26; now it is the same
  // for every visitor.
  it("/radar/<platform> asks radar-data", () => {
    expect(PLATFORM).toMatch(/getCachedPlatformInsights\(platform, filters\)/);
    expect(PLATFORM).toMatch(/getCachedPlatformExtras\(platform\)/);
    expect(PLATFORM).not.toMatch(/getPlatformInsights\(|getRisingVideos\(|getTopEngagedPosts\(|getThemeGroupReachDelta\(/);
  });

  it("radar-data never caches the session", () => {
    expect(code(read("./radar-data.ts"))).not.toMatch(/auth\(|@\/auth/);
  });
});

describe("the same week everywhere on Radar", () => {
  const METRICS = code(read("./dashboard-metrics.ts"));
  const PLATFORMS = code(read("./briefing-data.ts"));
  const body = (src: string, name: string) => {
    const from = src.indexOf(`export async function ${name}`);
    expect(from, name).toBeGreaterThan(-1);
    return src.slice(from, src.indexOf("\n}\n", from));
  };

  // 2026-12-28: half of the queries asked for posted_at and half for created_at, so /radar
  // showed 19,355 and 14,422 posts for one week, and two different sentiment bars.
  it("every query counts the posts that arrived in the last seven days", () => {
    for (const name of ["readWeek", "getTopIssues", "getTopicDistribution7d", "getTopicsByPlatform7d", "getThemeGroupReachDelta"]) {
      const sql = body(METRICS, name);
      expect(sql, name).toContain("created_at >= ${WEEK_START}");
      expect(sql, name).not.toMatch(/posted_at\s*(>=|<)/);
    }
  });

  it("a platform page counts that week too, and everything it has only where fetching is paused", () => {
    const sql = body(PLATFORMS, "getPlatformInsights");
    expect(sql).toMatch(/isPausedPlatform\(platform\)\s*\? undefined\s*: sql`\$\{schema\.socialPosts\.createdAt\} >= \$\{WEEK_START\}`/);
  });

  it("the page draws one sentiment bar and takes the platform cards from the same counts", () => {
    const page = code(readFileSync(routeFile("radar/page.tsx"), "utf8"));
    expect(page).toContain("platforms={platformDist}");
    expect(page).not.toMatch(/sentimentMix|platformBreakdown|platform_top_topic_pending/);
  });
});

describe("the boot hook", () => {
  const BOOT = read("../instrumentation.ts");

  it("warms radar after the landing figures, without awaiting it", () => {
    expect(BOOT.indexOf("warmRadar")).toBeGreaterThan(BOOT.indexOf("void warmLanding()"));
    expect(BOOT).not.toMatch(/await warmRadar\(|await import\("\.\/lib\/radar-data"\)/);
  });
});
