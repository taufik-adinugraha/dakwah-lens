import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../../../../../messages/id.json";
import { CURATED, type MediaVideo } from "@/lib/media-videos";

const state = vi.hoisted(() => ({ videos: [] as unknown[] }));
vi.mock("@/lib/media-videos", async (original) => ({
  ...(await original<typeof import("@/lib/media-videos")>()),
  mediaVideos: async () => state.videos,
}));
vi.mock("@/sky/messages", () => ({ WithMessages: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<object>()),
  notFound: () => {
    throw new Error("404");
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

const { default: Gallery } = await import("./page");
const { default: One, generateMetadata } = await import("./[id]/page");
const draw = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={id} timeZone="Asia/Jakarta">
      {node}
    </NextIntlClientProvider>,
  );
const given = (video: string) => ({ params: Promise.resolve({ locale: "id", id: video }), searchParams: Promise.resolve({}) });

const [first, second] = CURATED;
/** As the channel's feed gives it: nothing is known of it but its title and its text. */
const fromFeed: MediaVideo = {
  youtubeId: "NEWNEWNEW01",
  title: "Yang baru naik hari ini",
  blurb: "",
  series: "kabar",
  shape: "vertical",
  published: "2026-12-28T10:00:00+07:00",
};
beforeEach(() => {
  state.videos = [fromFeed, ...CURATED];
});

describe("the gallery of videos", () => {
  it("links every video of the channel, the newest first", async () => {
    const html = draw(await Gallery(given("")));
    const links = [...html.matchAll(/href="\/id\/media\/video\/([\w-]{11})"/g)].map((m) => m[1]);
    expect([...new Set(links)]).toEqual([fromFeed, ...CURATED].map((v) => v.youtubeId));
  });
});

describe("the page of one video", () => {
  it("opens for a video that is only in the feed", async () => {
    const html = draw(await One(given(fromFeed.youtubeId)));
    expect(html).toContain(fromFeed.title);
    expect(html).toContain('"@type":"VideoObject"');
  });

  it("asks nothing of YouTube before somebody presses play", async () => {
    const html = draw(await One(given(first.youtubeId)));
    expect(html).not.toContain("<iframe");
  });

  it("offers other videos, never the one that is open", async () => {
    const html = draw(await One(given(first.youtubeId)));
    const links = [...html.matchAll(/href="\/id\/media\/video\/([\w-]{11})"/g)].map((m) => m[1]);
    expect(links.length).toBeGreaterThan(1);
    expect(links).not.toContain(first.youtubeId);
  });

  it("is not found for a video that isn't on the channel", async () => {
    await expect(One(given("AAAAAAAAAAA"))).rejects.toThrow("404");
    expect(await generateMetadata(given("AAAAAAAAAAA"))).toEqual({});
  });

  it("tells a search engine and a shared link which video it is", async () => {
    const meta = await generateMetadata(given(second.youtubeId));
    expect(meta.title).toBe(second.title);
    expect(meta.description).toBe(second.blurb);
    expect(JSON.stringify(meta.alternates)).toContain(`/id/media/video/${second.youtubeId}`);
    expect(JSON.stringify(meta.openGraph)).toContain("hq720");
  });
});
