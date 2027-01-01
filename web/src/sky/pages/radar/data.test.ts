import { describe, expect, it, vi } from "vitest";

import type { RadarOverview } from "@/lib/radar-data";

vi.mock("@/db", () => ({ db: {}, schema: {} }));
const { headline, radarData, topicName } = await import("./data");

const week = (platform: string, sentiment: string | null, theme_group: string | null, posts: number) => ({
  platform,
  sentiment,
  theme_group,
  topic_label: null,
  posts,
});
const day = (topic_id: string, platform: string, date: string, posts: number, sentiment: string | null = "neutral") => ({
  topic_id,
  platform,
  day: date,
  posts,
  sentiment,
});
const topic = (id: string, volume: number, more: Partial<RadarOverview["topics"][number]> = {}): RadarOverview["topics"][number] => ({
  id,
  title: `Topik ${id}`,
  keywords: [],
  volume,
  reach: 3,
  samplePosts: [],
  topOutlets: [],
  ...more,
} as RadarOverview["topics"][number]);

const WEEK: RadarOverview = {
  week: [
    week("mainstream", "negative", "Hukum & Keadilan", 60),
    week("mainstream", "neutral", "Lainnya", 25),
    week("youtube", "positive", "Hukum & Keadilan", 10),
    week("youtube", null, null, 5),
  ],
  topics: [topic("a", 9, { title: "Magnet Hukum: korupsi dan sidang", keywords: ["kpk", "sidang"] }), topic("b", 6)],
  days: [
    day("a", "mainstream", "2026-12-20", 3, "negative"),
    day("a", "mainstream", "2026-12-21", 4),
    day("a", "youtube", "2026-12-22", 2, null),
    day("b", "youtube", "2026-12-21", 6, "positive"),
    // came in this week, but is from long ago
    day("b", "youtube", "2026-11-02", 1),
  ],
  briefed: ["Hukum & Keadilan"],
};

describe("radarData", () => {
  it("counts the same posts everywhere", () => {
    const data = radarData(WEEK);
    expect(data.total).toBe(100);
    expect(data.platforms).toEqual([
      { key: "mainstream", count: 85, tone: [0, 25, 60], topTopic: "Hukum" },
      { key: "youtube", count: 15, tone: [10, 0, 0], topTopic: "Topik b" },
    ]);
    expect(data.unlabelled).toBe(5);
    expect(data.themes.find((t) => t.name === "Hukum & Keadilan")).toMatchObject({ counts: [60, 10], briefed: true, slug: "hukum-keadilan" });
    expect(data.themes).toHaveLength(14);
    expect(data.outside).toBe(30);
  });

  it("says from which day to which its seven days go, in Jakarta", () => {
    expect(radarData(WEEK, new Date("2026-12-29T18:00:00Z"))).toMatchObject({ from: "2026-12-23", to: "2026-12-30" });
  });

  it("gives a topic its days, sources and tone per platform", () => {
    const [a] = radarData(WEEK).topics;
    expect(a).toMatchObject({
      name: "Hukum",
      full: "Hukum: korupsi dan sidang",
      keywords: ["KPK", "sidang"],
      counts: [7, 2],
      days: [
        [3, 4, 0],
        [0, 0, 2],
      ],
      tone: [
        [0, 4, 3],
        [0, 0, 0],
      ],
    });
  });

  it("starts the stream at the first day with posts, and leaves it out below three days", () => {
    expect(radarData(WEEK).days).toEqual(["2026-12-20", "2026-12-21", "2026-12-22"]);
    expect(radarData({ ...WEEK, days: WEEK.days.slice(0, 2) }).days).toEqual([]);
    expect(radarData({ ...WEEK, days: [] }).days).toEqual([]);
  });

  it("links only to addresses, and shows the same headline once", () => {
    const post = (text: string, url: string | null) => ({ id: text, text, url, author: " Antara ", sentimentLabel: "neutral", opportunity: 0.654 });
    const samplePosts = [post("Beras naik\nisi", "https://a.id/1"), post("Beras naik", "https://b.id/1"), post("Lain", "javascript:alert(1)")] as never;
    expect(radarData({ ...WEEK, topics: [topic("a", 3, { samplePosts })] }).topics[0].posts).toEqual([
      { title: "Beras naik", author: "Antara", url: "https://a.id/1", tone: "neutral", match: 65 },
      { title: "Lain", author: "Antara", url: null, tone: "neutral", match: 65 },
    ]);
  });

  it("draws an empty week as zeros", () => {
    const empty = radarData({ week: [], topics: [], days: [], briefed: [] });
    expect(empty).toMatchObject({ platforms: [], total: 0, unlabelled: 0, topics: [], days: [], outside: 0 });
    expect(empty.themes.every((t) => t.counts.length === 0)).toBe(true);
  });
});

it("cuts a long headline after a whole word, and drops the clustering's own word", () => {
  const long = "Pemerintah ".repeat(20);
  expect(headline(long).length).toBeLessThanOrEqual(112);
  expect(headline(long)).toMatch(/Pemerintah …$/);
  expect(headline(null)).toBe("");
  expect(topicName("Magnet Ekonomi: harga")).toBe("Ekonomi: harga");
});
