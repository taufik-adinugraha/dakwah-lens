import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../../../../../messages/id.json";
import type { PlatformInsights } from "@/lib/briefing-data";
import type { PlatformExtras } from "@/lib/radar-data";
import { renderSky, textOf } from "@/sky/test/render";

const insights = vi.hoisted(() => vi.fn());
const extras = vi.hoisted(() => vi.fn());
vi.mock("@/db", () => ({ db: {}, schema: {} }));
vi.mock("@/lib/radar-data", () => ({
  getCachedPlatformInsights: insights,
  getCachedPlatformExtras: extras,
  getRadarOverview: async () => ({ week: [], topics: [], days: [], briefed: [] }),
}));
vi.mock("next-intl/server", () => ({ setRequestLocale: () => {}, getTranslations: async () => (key: string) => key }));
const notFound = vi.hoisted(() => vi.fn(() => { throw new Error("404"); }));
vi.mock("next/navigation", () => ({ notFound }));

const { default: Page } = await import("./page");
const { GET } = await import("@/app/api/radar/[platform]/route");

async function draw(platform: string, query: Record<string, string> = {}) {
  const html = renderSky(
    await Page({
      params: Promise.resolve({ locale: "id", platform }),
      searchParams: Promise.resolve(query),
    } as Parameters<typeof Page>[0]),
  );
  return html.replaceAll("\u00a0", " "); // "2,3 rb" is kept together
}

const story = (i: number, sentimentLabel = "neutral") => ({
  id: String(i),
  text: `Judul berita ${i}\nisi`,
  author: "Antara",
  url: `https://antara.id/${i}`,
  sentimentLabel,
  sentimentScore: 0,
  dawahOpportunity: 0.5,
  themeGroup: "Ekonomi & Bisnis",
  postedAt: null,
});
const week: PlatformInsights = {
  totalPosts: 13210,
  uniqueAuthors: 61,
  topOutlets: [{ name: "Antara", articles: 2100 }],
  topStories: Array.from({ length: 40 }, (_, i) => story(i + 1, i % 4 ? "neutral" : "negative")),
  sentimentMix: { positive: 10, neutral: 80, negative: 10 },
  discoveredTopics: [{ id: "t", label: "Magnet Ekonomi: harga beras", keywords: [], postCount: 1200 }],
};
const none: PlatformExtras = { risingVideos: [], topEngaged: [], themeGroupReach: [], regions: [] };

beforeEach(() => {
  insights.mockReset();
  extras.mockReset().mockResolvedValue(none);
});

describe("a platform without posts", () => {
  it("says so where nothing was ever collected, and shows no figures", async () => {
    insights.mockResolvedValue(null);
    const html = await draw("facebook");
    const text = textOf(html);
    expect(text).toContain(id.RadarSource.empty_paused);
    expect(text).toContain(id.RadarSource.paused);
    expect(html).toContain('data-platform-paused="facebook"');
    expect(text).not.toMatch(/\d{2}/);
  });

  it("says so for a region, and keeps the regions to choose from", async () => {
    insights.mockResolvedValue(null);
    const html = await draw("mainstream", { region: "kalimantan" });
    expect(textOf(html)).toContain(id.RadarSource.empty_region);
    expect(html).toContain('href="/id/radar/mainstream?region=sulawesi"');
    // The chosen one leads back to all.
    expect(html).toMatch(/href="\/id\/radar\/mainstream" aria-current="true"><i[^>]*><\/i><span>Kalimantan/);
    expect(textOf(html)).not.toMatch(/Republika|Tempo|Detik|\d{3}/);
  });

  it("is a 404 for a platform nobody knows", async () => {
    await expect(draw("toString")).rejects.toThrow("404");
    expect(notFound).toHaveBeenCalled();
  });
});

describe("a platform with posts", () => {
  it("draws what was counted", async () => {
    insights.mockResolvedValue(week);
    const text = textOf(await draw("mainstream", { scope: "national" }));
    expect(text).toContain("13.210 berita dari 61 media nasional, 7 hari terakhir");
    expect(text).toContain("Antara 2.100");
    expect(text).toContain("Ekonomi 1.200");
    expect(insights).toHaveBeenCalledWith("mainstream", { scope: "national", region: null });
  });

  it("asks only for regions it knows, and only for the news", async () => {
    insights.mockResolvedValue(week);
    await draw("mainstream", { region: "atlantis", scope: "regional" });
    expect(insights).toHaveBeenLastCalledWith("mainstream", { scope: "regional", region: null });
    await draw("youtube", { region: "sumatera" });
    expect(insights).toHaveBeenLastCalledWith("youtube", { scope: "all", region: null });
  });

  it("shows the first stories, and all of them or one tone by address alone", async () => {
    insights.mockResolvedValue(week);
    const links = (html: string) => new Set(html.match(/https:\/\/antara\.id\/\d+/g)).size;
    expect(links(await draw("mainstream"))).toBe(13);
    expect(links(await draw("mainstream", { daftar: "semua" }))).toBe(40);
    const negative = await draw("mainstream", { nada: "negative", region: "sumatera" });
    expect(links(negative)).toBe(10);
    expect(negative).toContain('href="/id/radar/mainstream?region=sumatera#daftar"');
    expect(textOf(await draw("mainstream", { nada: "positive" }))).toContain("Tidak ada yang nadanya positif");
  });

  it("compares the themes with last week, and says where there is nothing to compare", async () => {
    insights.mockResolvedValue(week);
    const row = (group: string, valueThisWeek: number, deltaPct: number | null) => ({ group, valueThisWeek, valueLastWeek: 0, deltaPct, unit: "articles" as const });
    extras.mockResolvedValue({
      ...none,
      themeGroupReach: [row("Hukum & Keadilan", 2300, 12.4), row("Ekonomi & Bisnis", 900, -50), row("Aqidah & Ibadah", 12, null), row("Lainnya", 4000, 0)],
    });
    const html = await draw("mainstream");
    const text = textOf(html);
    expect(html).toContain('data-k="2,3 rb berita, naik 12% dari pekan lalu"');
    expect(text).toContain("+12%");
    expect(text).toContain("−50%");
    expect(text).toContain("Belum ada pembandingnya dari pekan lalu: Aqidah & Ibadah (12 berita).");
    expect(text).toContain("Di luar 14 tema: 4 rb berita, sama dengan pekan lalu.");
  });

  it("shows the most popular posts of a paused platform with their numbers and day", async () => {
    insights.mockResolvedValue(week);
    extras.mockResolvedValue({
      ...none,
      topEngaged: [{ id: "1", text: "Banjir lagi\nisi", author: "@warga", url: "https://x.com/a/1", postedAt: new Date("2026-10-01T18:00:00Z"), views: 12500, likes: 300, comments: null, score: 3 }],
    });
    const text = textOf(await draw("x"));
    expect(text).toContain("Yang terakhir ramai di X");
    expect(text).toContain("Banjir lagi @warga · 12,5 rb kali ditonton · 300 like · 2 Oktober 2026");
    expect(text).toContain("terkumpul sampai pengambilannya dijeda");
  });
});

describe("GET /api/radar/<platform>", () => {
  const ask = (address: string) =>
    GET({ nextUrl: new URL(`https://dakwah-lens.id${address}`) } as never, {
      params: Promise.resolve({ platform: address.split(/[/?]/)[3] }),
    });

  it("gives the whole list, short and without anything else of the posts", async () => {
    insights.mockResolvedValue(week);
    const answer = await ask("/api/radar/mainstream?region=sumatera");
    expect(insights).toHaveBeenLastCalledWith("mainstream", { scope: "regional", region: "sumatera" });
    expect(answer.headers.get("cache-control")).toBe("public, max-age=300");
    const { stories } = await answer.json();
    expect(stories).toHaveLength(40);
    expect(stories[0]).toEqual({ title: "Judul berita 1", author: "Antara", url: "https://antara.id/1", tone: "negative", theme: "Ekonomi & Bisnis", match: 50 });
  });

  it("is a 404 for an unknown platform", async () => {
    expect((await ask("/api/radar/valueOf")).status).toBe(404);
  });
});
