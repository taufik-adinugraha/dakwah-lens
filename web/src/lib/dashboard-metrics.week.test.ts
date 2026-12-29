import { describe, expect, it, vi } from "vitest";

const execute = vi.hoisted(() => vi.fn());
vi.mock("@/db", () => ({ db: { execute }, schema: {} }));

const { groupsOf, LAINNYA_GROUP, platformsOf, readRegionWeek, readTopicWeek, readWeek, sentimentOf } = await import(
  "./dashboard-metrics"
);

const row = (platform: string, sentiment: string | null, theme_group: string | null, posts: number | string, topic_label: string | null = null) =>
  ({ platform, sentiment, theme_group, topic_label, posts });

const WEEK = [
  row("mainstream", "negative", "Hukum & Keadilan", "600"), // the driver may hand counts over as text
  row("mainstream", "neutral", "Ekonomi & Bisnis", 250),
  row("mainstream", null, null, 40, "Korupsi dana desa"),
  row("mainstream", null, null, 10),
  row("youtube", "positive", "Aqidah & Ibadah", 80),
  row("youtube", "neutral", LAINNYA_GROUP, 20),
];

describe("the week in numbers", () => {
  it("adds up to the same total on every card", async () => {
    execute.mockResolvedValue(WEEK);
    const rows = await readWeek();
    const platforms = platformsOf(rows).reduce((s, p) => s + p.count, 0);
    const sentiment = sentimentOf(rows);
    const groups = groupsOf(rows).reduce((s, g) => s + g.posts, 0);
    expect(platforms).toBe(1000);
    expect(sentiment.total + sentiment.unlabelled).toBe(1000);
    expect(groups).toBe(1000);
  });

  it("puts a post without a theme under its topic's theme, and without a topic under Lainnya, last", async () => {
    execute.mockResolvedValue(WEEK);
    const groups = groupsOf(await readWeek());
    expect(groups[0]).toEqual({ group: "Hukum & Keadilan", posts: 640 });
    expect(groups.at(-1)).toEqual({ group: LAINNYA_GROUP, posts: 30 });
    expect(groups).toHaveLength(15);
  });

  it("keeps unlabelled posts out of the percentages", async () => {
    execute.mockResolvedValue(WEEK);
    const s = sentimentOf(await readWeek());
    expect(s.positive.pct + s.neutral.pct + s.negative.pct).toBeCloseTo(100);
    expect(s.unlabelled).toBe(50);
  });

  it("an empty week is zeros, not NaN", () => {
    expect(platformsOf([])).toEqual([]);
    expect(sentimentOf([]).negative).toEqual({ count: 0, pct: 0 });
  });
});

describe("the week per topic and per region", () => {
  it("comes with numbers, also where the driver hands them over as text", async () => {
    execute.mockResolvedValue([{ topic_id: "t", platform: "youtube", day: "2026-12-24", sentiment: null, posts: "12" }]);
    expect(await readTopicWeek()).toEqual([{ topic_id: "t", platform: "youtube", day: "2026-12-24", sentiment: null, posts: 12 }]);
    execute.mockResolvedValue([{ region: null, sentiment: "neutral", posts: "7" }]);
    expect(await readRegionWeek()).toEqual([{ region: null, sentiment: "neutral", posts: 7 }]);
  });
});
