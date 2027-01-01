import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { renderSky, textOf } from "@/sky/test/render";

import type { RadarData } from "./data";
import { RadarView } from "./View";

const { props } = JSON.parse(
  readFileSync(join(process.cwd(), "scripts/sky-preview/fixtures/radar.json"), "utf8"),
) as { props: RadarData };
const page = (more: Partial<RadarData> = {}) => renderSky(<RadarView {...props} {...more} />);
/** The page's data stands in its html only as text; the numbers for the script travel beside it. */
const id = (n: number) => n.toLocaleString("id-ID");

describe("Radar", () => {
  it("has every number of the graphs as text, before a script runs", () => {
    const html = page();
    const text = textOf(html);
    expect(text).toContain(id(props.total));
    for (const topic of props.topics) {
      expect(text).toContain(topic.name);
      expect(text).toContain(id(topic.count));
    }
    for (const theme of props.themes) expect(text).toContain(id(theme.counts.reduce((a, b) => a + b, 0)));
    // The stream and the ring keep a table for screen readers.
    expect(html.match(/<table class="sr">/g)).toHaveLength(2);
  });

  it("leads from each bar to its topic, with its posts and their sources", () => {
    const html = page();
    props.topics.forEach((topic, i) => {
      expect(html).toContain(`href="#topik-${i + 1}"`);
      expect(html).toContain(`id="topik-${i + 1}"`);
      for (const post of topic.posts) if (post.url) expect(html).toContain(post.url.replaceAll("&", "&amp;"));
    });
    expect(html).not.toMatch(/target="_blank"(?![^>]*rel="noopener noreferrer")/);
  });

  it("leads on: to every platform, also the paused ones, to all 14 themes and the material", () => {
    const html = page();
    for (const key of ["mainstream", "youtube", "tiktok", "x", "instagram", "facebook"])
      expect(html).toMatch(new RegExp(`href="/id/radar/${key}(#daftar)?"`));
    for (const { slug } of props.themes) expect(html).toContain(`href="/id/groups/${slug}"`);
    expect(html).toContain('href="/id/briefings"');
  });

  it("says that there is nothing yet, instead of empty graphs", () => {
    const empty = page({
      platforms: [],
      total: 0,
      unlabelled: 0,
      topics: [],
      days: [],
      outside: 0,
      themes: props.themes.map((theme) => ({ ...theme, counts: [], briefed: false })),
    });
    expect(textOf(empty)).toContain("Belum ada");
    expect(empty).not.toMatch(/id="(arus|nada-semua|b-topik|b-sumber)"/);
  });

  it("leaves the stream out while there are fewer than three days, and counts posts, not videos, once social media is back", () => {
    expect(page({ days: [] })).not.toContain('id="arus"');
    const x = { key: "x", count: 5, tone: [1, 2, 2] as [number, number, number], topTopic: null };
    const more = props.platforms.length + 1;
    const wide = page({
      platforms: [...props.platforms, x],
      paused: props.paused.filter((p) => p !== "x"),
      topics: props.topics.map((t) => ({ ...t, counts: [...t.counts, 0], tone: [...t.tone, [0, 0, 0]], days: [...t.days, t.days[0].map(() => 0)] })),
      themes: props.themes.map((t) => ({ ...t, counts: [...t.counts, 0] })),
    });
    expect(textOf(wide)).toMatch(/unggahan dalam 7 hari/);
    expect(wide.match(/<li data-s=/g)).toHaveLength(more);
  });
});
