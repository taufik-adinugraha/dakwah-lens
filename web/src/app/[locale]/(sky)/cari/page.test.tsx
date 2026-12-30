import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../../../../messages/id.json";
import { CURATED } from "@/lib/media-videos";
import { buildSearch } from "@/lib/site-search";
import { videoEntry } from "@/lib/site-search/static";
import { EDITION } from "@/test/published";

const state = vi.hoisted(() => ({ search: null as unknown, ip: "10.0.0.1" }));
vi.mock("@/lib/site-search", async (original) => ({ ...(await original<object>()), getSiteSearch: async () => state.search }));
vi.mock("@/lib/media-videos", async (original) => ({ ...(await original<object>()), newestVideos: async () => [] }));
vi.mock("@/lib/rate-limit", async (original) => ({ ...(await original<object>()), getClientIp: async () => state.ip }));
vi.mock("@/sky/messages", () => ({ WithMessages: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  redirect: (to: string) => {
    throw new Error(`to ${to}`);
  },
}));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    setRequestLocale: () => {},
    getTranslations: async ({ namespace }: { namespace: string }) =>
      createTranslator({ locale: "id", messages: id, namespace: namespace as never }),
  };
});

const { default: Page, generateMetadata } = await import("./page");
const { GET } = await import("../../../api/cari/route");

const given = (query: Record<string, string>) => ({ params: Promise.resolve({ locale: "id" }), searchParams: Promise.resolve(query) });
async function draw(query: Record<string, string> = {}) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={id} timeZone="Asia/Jakarta">
      {await Page(given(query))}
    </NextIntlClientProvider>,
  );
}
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

let visitor = 0;
beforeEach(async () => {
  state.ip = `10.0.0.${++visitor}`;
  state.search ??= await buildSearch({
    listed: async () => EDITION.map((b) => ({ ...b, hash: "1", listed: true })),
    texts: async () => new Map(EDITION.map((b) => [b.id, b.summaryMd])),
    videos: async () => CURATED.map(videoEntry),
  });
});

describe("/cari", () => {
  it("opens with the field and the parts of the site", async () => {
    const html = await draw();
    expect(words(html)).toContain("Mau cari apa?");
    expect(html).toContain('href="/id/khutbah-kultum"');
    expect(html).toContain('href="/atlas/"');
    expect(html).not.toContain('class="temuan"');
  });

  it("answers in the page itself, so it works without scripts and can be shared", async () => {
    const html = await draw({ q: "doa hutang" });
    expect(html).toContain('value="doa hutang"');
    expect(html).toContain('href="/id/doa/hutang"');
    expect(html).toContain('<form role="search" action="/id/cari" method="get"');
    // The one paid search is a link that somebody has to press, and robots don't follow it.
    expect(html).toMatch(/<a href="\/id\/kitab\?q=doa\+hutang"[^>]*rel="nofollow"/);
  });

  it("shows all of one kind", async () => {
    const html = await draw({ q: "doa", jenis: "doa" });
    expect(html.match(/<li>/g)!.length).toBeGreaterThan(20);
    expect(html.match(/<h2/g)).toHaveLength(2); // the du'a, and the way to the kitab
    expect(html).toContain('href="/id/cari?q=doa"');
    // An unknown kind is none.
    expect((await draw({ q: "doa", jenis: "admin" })).match(/<h2/g)!.length).toBeGreaterThan(2);
  });

  it("leads a verse and a hadith straight to the passage", async () => {
    await expect(draw({ q: "2:282" })).rejects.toThrow("to /id/kitab?q=2%3A282");
    await expect(draw({ q: "bukhari 1469" })).rejects.toThrow("to /id/kitab?q=bukhari+1469");
  });

  it("offers the kitab when it finds nothing, with the words as they were typed", async () => {
    const html = await draw({ q: "<b>zzqqzz</b>" });
    expect(words(html)).toContain("Belum ada yang cocok dengan “&lt;b&gt;zzqqzz&lt;/b&gt;”.");
    expect(html).toContain('href="/id/kitab?q=%3Cb%3Ezzqqzz%3C%2Fb%3E"');
  });

  it("is no page for a search engine, but its links are", async () => {
    const meta = await generateMetadata(given({ q: "sabar" }));
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.title).toBe(id.Search.meta_title);
  });

  it("tells somebody who searches without end to wait", async () => {
    const ask = () => GET(new Request("https://dakwah-lens.id/api/cari?q=sabar"));
    for (let i = 0; i < 240; i++) expect((await ask()).status).toBe(200);
    expect((await ask()).status).toBe(429);
    expect(words(await draw({ q: "sabar" }))).toContain(id.Search.busy);
  }, 20_000);
});

describe("/api/cari", () => {
  it("answers the page while one types", async () => {
    const res = await GET(new Request("https://dakwah-lens.id/api/cari?q=vik&ketik=1"));
    expect(res.headers.get("cache-control")).toContain("private");
    const { groups } = await res.json();
    expect(groups.map(({ group }: { group: string }) => group)).toContain("atlas");
    for (const g of groups) expect(g.lines.length).toBeLessThanOrEqual(4);
  });
});
