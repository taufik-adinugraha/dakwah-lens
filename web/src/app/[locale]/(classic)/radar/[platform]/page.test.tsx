import { readFileSync } from "node:fs";

import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../../../../../messages/en.json";
import id from "../../../../../../messages/id.json";
import type { PlatformInsights } from "@/lib/briefing-data";

const insights = vi.hoisted(() => vi.fn());
vi.mock("@/db", () => ({ db: {}, schema: {} }));
vi.mock("@/lib/radar-data", () => ({
  getCachedPlatformInsights: insights,
  getCachedPlatformExtras: async () => ({ risingVideos: [], topEngaged: [], themeGroupReach: [] }),
}));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    setRequestLocale: () => {},
    getTranslations: async (ns: string | { namespace: string }) =>
      createTranslator({ locale: "id", messages: id, namespace: (typeof ns === "string" ? ns : ns.namespace) as never }),
  };
});
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => (
    <a href={href} className={className}>
      {children}
    </a>
  ),
}));

const { default: Page } = await import("./page");

async function draw(platform: string, query: Record<string, string> = {}) {
  const page = await Page({
    params: Promise.resolve({ locale: "id", platform }),
    searchParams: Promise.resolve(query),
  } as Parameters<typeof Page>[0]);
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={id} timeZone="Asia/Jakarta">
      {page}
    </NextIntlClientProvider>,
  );
}
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

const week: PlatformInsights = {
  totalPosts: 13210,
  uniqueAuthors: 61,
  topOutlets: [{ name: "Antara", articles: 2100 }],
  topStories: [
    { id: "1", text: "Judul berita", author: "Antara", url: null, sentimentLabel: "neutral", sentimentScore: 0, dawahOpportunity: 0.5, themeGroup: "Ekonomi & Bisnis", postedAt: null },
  ],
  sentimentMix: { positive: 10, neutral: 80, negative: 10 },
  discoveredTopics: [{ id: "t", label: "Harga beras", keywords: [], postCount: 1200 }],
};

beforeEach(() => insights.mockReset());

describe("a radar page without posts", () => {
  it("says so for a platform nothing was collected from, and shows no figures", async () => {
    insights.mockResolvedValue(null);
    const text = words(await draw("facebook"));
    expect(text).toContain("Belum ada postingan yang terkumpul dari sini");
    expect(text).toContain("Platform ini sementara tidak diambil.");
    expect(text).not.toContain(id.Facebook.title);
    expect(text).not.toMatch(/Jogokariyan|Istiqlal|Kompas|\d{3}/);
  });

  it("says so for a region, and keeps the regions to choose from", async () => {
    insights.mockResolvedValue(null);
    const html = await draw("mainstream", { region: "kalimantan" });
    expect(words(html)).toContain("belum ada artikel dari wilayah ini");
    expect(html).toContain('href="/radar/mainstream?region=sulawesi"');
    expect(words(html)).not.toMatch(/Republika|Tempo|Detik|NU Online|\d{3}/);
  });

  it("draws what was counted when there are posts", async () => {
    insights.mockResolvedValue(week);
    const text = words(await draw("mainstream"));
    expect(text).toContain("13.210 artikel dari 61 media, 7 hari terakhir.");
    expect(text).toContain("Antara 2.100");
    expect(text).toContain("Harga beras 1.200 · 100,0%");
    expect(text).not.toMatch(/ingested|Real-time|relevance/);
  });
});

it("holds no invented figures any more, in the code or in the texts", () => {
  const data = readFileSync("src/data/drilldowns.ts", "utf8");
  expect(data).not.toMatch(/articles:|outlets:|sentiment:/);
  for (const messages of [id, en]) {
    for (const ns of ["Mainstream", "Youtube", "Tiktok", "X", "Instagram", "Facebook"] as const) {
      expect(Object.keys(messages[ns]).filter((k) => /^(topic|cluster|story)_/.test(k))).toEqual([]);
    }
    expect(Object.keys(messages.Briefing).filter((k) => /^trending_row|^platform_\w+_(volume|trend|tag)$/.test(k))).toEqual([]);
  }
});
