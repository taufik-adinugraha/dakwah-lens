import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../../../../messages/id.json";
import type { KhutbahKultumBriefing } from "@/lib/briefing-data";
import type { Library, Shelf } from "@/lib/library";
import { buildSearch } from "@/lib/site-search";
import { EDITION } from "@/test/published";

const WEEK = "2026-12-21";
const state = vi.hoisted(() => ({ library: null as unknown, asked: [] as unknown[], ip: "10.1.0.1" }));
vi.mock("@/lib/briefing-data", async (original) => ({
  ...(await original<object>()),
  getKhutbahKultumWeeks: async () => [WEEK, "2026-12-14"],
  getKhutbahKultumBriefings: async (week: string): Promise<KhutbahKultumBriefing[]> =>
    week === WEEK ? [{ ...EDITION[0], summaryMdEn: null, headlineStats: null }] : [],
}));
vi.mock("@/lib/site-search", async (original) => ({
  ...(await original<object>()),
  getLibrary: async (week: unknown) => (state.asked.push(week), state.library),
}));
vi.mock("@/lib/rate-limit", async (original) => ({ ...(await original<object>()), getClientIp: async () => state.ip }));
vi.mock("@/sky/messages", () => ({ WithMessages: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    setRequestLocale: () => {},
    getTranslations: async (asked: string | { namespace: string }) =>
      createTranslator({ locale: "id", messages: id, namespace: (typeof asked === "string" ? asked : asked.namespace) as never }),
  };
});

const { default: Page, generateMetadata } = await import("./page");
const { GET } = await import("../../../api/pustaka/route");

const given = (query: Record<string, string>) => ({ params: Promise.resolve({ locale: "id" }), searchParams: Promise.resolve(query) });
async function draw(query: Record<string, string> = {}) {
  return renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={id} timeZone="Asia/Jakarta">
      {await Page(given(query))}
    </NextIntlClientProvider>,
  );
}
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

let library: Library;
let visitor = 0;
beforeEach(async () => {
  library ??= (
    await buildSearch({
      listed: async () => EDITION.map((b) => ({ ...b, hash: "1", listed: true })),
      texts: async () => new Map(EDITION.map((b) => [b.id, b.summaryMd])),
      videos: async () => [],
    })
  ).library!;
  state.library = library;
  state.asked = [];
  state.ip = `10.1.0.${++visitor}`;
});

describe("/khutbah-kultum", () => {
  it("opens with this week's khutbah on the rack, and its addresses from before do what they did", async () => {
    const html = await draw();
    expect(html).toContain('data-j="khutbah" aria-current="true"');
    expect(html).toContain('href="/id/d/2026-12-24-ekonomi-bisnis/khutbah"');
    expect(await draw({ tab: "kultum" })).toContain('data-j="kultum" aria-current="true"');
    expect(await draw({ week: "2026-12-14" })).toContain("Belum ada naskah khutbah untuk pekan");
    // Any day of a week, and a week that has nothing.
    expect(await draw({ week: "2026-12-24" })).toContain('href="/id/khutbah-kultum?week=2026-12-21&amp;tab=kultum"');
    expect(await draw({ week: "2020-01-01" })).toContain('href="/id/khutbah-kultum?tab=kultum"');
    expect(state.asked).toEqual([WEEK, WEEK, "2026-12-14", WEEK, WEEK]);
    expect((await generateMetadata(given({}))).alternates?.canonical).toMatch(/\/id\/khutbah-kultum$/);
  });

  it("has every other kind, a theme and a search in the page itself, so they work without scripts", async () => {
    const kajian = await draw({ jenis: "kajian" });
    expect(kajian).toContain('href="/id/d/2026-12-24-ekonomi-bisnis/kajian"');
    // the rack stays with the khutbah of the week
    expect(kajian).toContain('data-j="khutbah" aria-current="true"');
    expect(words(await draw({ jenis: "kisah", tema: "ekonomi-bisnis" }))).toContain("Bahan lain tentang Ekonomi & Bisnis");
    expect(words(await draw({ q: "utang" }))).toContain("Khutbah tentang “utang”");
    expect(words(await draw({ jenis: "kajian", week: "2026-12-14" }))).toMatch(/Belum ada kajian untuk pekan 14–20/);
  });

  it("shows the khutbah also when the other texts can't be read, and says so about those", async () => {
    state.library = null;
    expect(await draw()).toContain('href="/id/d/2026-12-24-ekonomi-bisnis/khutbah"');
    expect(words(await draw({ jenis: "kajian" }))).toContain(id.Search.broken);
  });
});

describe("/api/pustaka", () => {
  const ask = async (query: string) => GET(new Request(`https://x.test/api/pustaka?${query}`));

  it("answers what the page would show", async () => {
    const shelf = (await (await ask(`jenis=kajian&week=${WEEK}`)).json()) as Shelf;
    expect(shelf).toEqual(JSON.parse(JSON.stringify(library.shelf({ kind: "kajian", week: WEEK, theme: null, query: "" }))));
    expect(state.asked).toEqual([WEEK]);
    const unfinished = (await (await ask("jenis=khutbah&q=uta&ketik=1")).json()) as Shelf;
    expect(unfinished.mine.total).toBe(1);
  });

  it("stops a visitor who asks far more than anybody types, and says when there is nothing to read", async () => {
    let last = 200;
    for (let i = 0; i < 241; i++) last = (await ask("jenis=kajian")).status;
    expect(last).toBe(429);
    state.ip = "10.1.1.1";
    state.library = null;
    expect((await ask("jenis=kajian")).status).toBe(503);
  });
});
