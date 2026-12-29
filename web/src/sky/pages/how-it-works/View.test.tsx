import { describe, expect, it, vi } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";

import example from "../../../../scripts/sky-preview/fixtures/how-it-works.json";
import many from "../../../../scripts/sky-preview/fixtures/how-it-works.many.json";

import { riverOf } from "./river";
import { TOOLS_IN_USE } from "./tools";
import { HowItWorksView, type River } from "./View";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));

const page = (river: River | null = example.props.river) => renderSky(<HowItWorksView river={river} />);
const plain = (words: string) => words.replace(/<\/?b>|`/g, "").replace(/\s/g, "");

describe("Cara Kerja", () => {
  it("says all of the technical version without a script", () => {
    // Without spaces: textOf puts one around every <code>.
    const text =
      textOf(page()).replace(/\s/g, "") +
      page()
        .match(/aria-label="[^"]*"/g)!
        .join()
        .replace(/\s/g, "");
    // Only for the tab, and texts with numbers in them (below).
    const elsewhere = ["page_title"];
    const missing = Object.entries(messages.HowItWorks as Record<string, string>)
      .filter(([key, words]) => !elsewhere.includes(key) && !words.includes("{"))
      .filter(([, words]) => !text.includes(plain(words)))
      .map(([key]) => key);
    expect(missing).toEqual([]);
  });

  it("says the same schedule everywhere: topics on Mondays and Thursdays, labels every night", () => {
    const topics = Object.entries(messages.HowItWorks as Record<string, string>).filter(([, words]) =>
      /penemuan topik|recluster|klaster tema/i.test(words),
    );
    expect(topics.length).toBeGreaterThan(5);
    for (const [key, words] of topics)
      expect(words, key).not.toMatch(/(penemuan topik|recluster|topik) (harian|mingguan|tiap hari)/i);
  });

  it("adds the costs up, and shows what of them the budget pays", () => {
    const text = textOf(page());
    expect(text).toContain("~$91,37");
    expect(text).toContain("≈ Rp 1.645 ribu/bulan");
    expect(text).toContain("$18,17 $111 · Rp 2.000.000");
  });

  it("has a place for every tool: the constellations have 3, 4, 5 or 7 stars", () => {
    expect(TOOLS_IN_USE.map((group) => group.items.length)).toEqual([7, 7, 3, 3, 4]);
  });

  it("counts the tools at work today; a paused one is only in the technical version, which says so", () => {
    const html = page();
    const text = textOf(html);
    expect(text).toContain("Dibangun dengan 24 alat");
    expect(html.match(/class="titik( polos)?"/g)).toHaveLength(24);
    expect(html.slice(0, html.indexOf('id="g-teknis"'))).not.toContain("Apify");
    expect(text).toContain("Dijeda: tidak ada yang berjalan lewat Apify saat ini.");
  });
});

describe("the river of the week", () => {
  it("ends at the five briefings, each with its link", () => {
    const html = page();
    const text = textOf(html);
    expect(text).toContain("Dari 17.125 menjadi lima");
    expect(text).toContain("sembilan tema lain");
    expect(text).toContain("2.844 lima tema pekan ini");
    expect(html).toContain('href="/id/briefings/2026-12-31-pemerintahan-kebijakan"');
  });

  it("ends at the themes when an edition has more of them than fit beside each other", () => {
    const html = page(many.props.river);
    expect(textOf(html)).toContain("Dari 17.125 menjadi 6");
    expect(html).not.toMatch(/class="s-b"|tema lain/);
  });

  it("is left out when there are no numbers", () => {
    expect(page(null)).not.toContain("sungai");
  });

  it("counts news and YouTube, and sets apart what is in no theme", () => {
    const row = (platform: string, theme_group: string | null, posts: number) => ({
      platform,
      sentiment: null,
      theme_group,
      topic_label: null,
      posts,
    });
    const week = [
      row("mainstream", "Hukum & Keadilan", 70),
      row("mainstream", null, 20),
      row("youtube", "Hukum & Keadilan", 5),
      row("youtube", "Lainnya", 15),
      row("x", "Hukum & Keadilan", 1000),
    ];
    const briefing = { themeGroup: "Hukum & Keadilan", generatedAt: new Date("2026-12-30T22:30:00Z") };
    const edition = new Map([[briefing.themeGroup, briefing]]);
    expect(riverOf(week, edition)).toEqual({
      news: 90,
      youtube: 20,
      outside: 35,
      edition: [
        {
          slug: "hukum-keadilan",
          name: "Hukum & Keadilan",
          posts: 75,
          href: "/briefings/2026-12-31-hukum-keadilan",
        },
      ],
    });
    expect(riverOf(week, new Map())).toBeNull();
    expect(riverOf([], edition)).toBeNull();
  });
});
