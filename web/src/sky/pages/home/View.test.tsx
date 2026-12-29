import { describe, expect, it } from "vitest";

import type { MediaVideo } from "@/lib/media-videos";
import { messages, renderSky, textOf } from "@/sky/test/render";

import { homeKhutbah, homeVideo, isThisWeek } from "./data";
import { HomeView } from "./View";

const video = (n: number, shape: "wide" | "vertical" = "vertical") =>
  homeVideo({ youtubeId: `aaaaaaaaaa${n}`, title: `Video ${n}`, shape } as MediaVideo);
const khutbah = [
  { title: "Rumah yang Berat, Dipikul Bersama", href: "/d/2026-12-24-sosial-keluarga/khutbah" },
  { title: "Pagar di Layar", href: "/d/2026-12-24-teknologi/khutbah" },
].map(homeKhutbah);

const page = (props: Partial<Parameters<typeof HomeView>[0]> = {}) =>
  renderSky(
    <HomeView
      videos={[video(1), video(2), video(3)]}
      khutbah={khutbah}
      thisWeek
      kitabCount={23}
      donationsOpen={false}
      {...props}
    />,
  );
const linksOf = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

describe("the home page", () => {
  it("leads to every part of the site without a script", () => {
    const links = linksOf(page());
    for (const to of [
      "/atlas/",
      "/id/media/video",
      "/belajar/id",
      "/id/briefings",
      "/id/kitab",
      "/id/doa",
      "/id/radar",
      "/id/how-it-works",
    ])
      expect(links, to).toContain(to);
  });

  it("shows the newest three videos and the first khutbah, each with its own link", () => {
    const html = page();
    for (const n of [1, 2, 3]) expect(linksOf(html)).toContain(`/id/media/video/aaaaaaaaaa${n}`);
    expect(linksOf(html)).toContain("/id/d/2026-12-24-sosial-keluarga/khutbah");
    expect(textOf(html)).toContain(messages.Home.khutbah_now);
  });

  it("never calls an old khutbah this week's", () => {
    const text = textOf(page({ thisWeek: false }));
    expect(text).toContain(messages.Home.khutbah_newest);
    for (const now of [messages.Home.khutbah_now, messages.Home.busy, messages.Home.kit_other])
      expect(text).not.toContain(now);
  });

  it("stays whole when YouTube and the materials can't be reached", () => {
    const html = page({ videos: [], khutbah: [] });
    expect(html).not.toMatch(/id="(video|khutbah|tema)"/);
    expect(textOf(html)).toContain(messages.Landing.door_video);
    expect(textOf(html)).toContain(messages.Landing.door_kit);
    expect(linksOf(html).filter((h) => /undefined|NaN/.test(h))).toEqual([]);
  });

  it("shows a lying video whole on the upright screens", () => {
    expect(page({ videos: [video(1, "wide")] })).toMatch(/<img class="lebar"/);
    expect(page()).not.toMatch(/<img class="lebar"/);
  });

  it("asks for nothing until donations are open", () => {
    expect(page()).not.toContain('id="donate"');
    expect(page({ donationsOpen: true })).toContain('id="donate"');
  });
});

describe("an edition is this week's until the next one", () => {
  const at = (day: string) => Date.parse(`${day}T09:00:00+07:00`);
  it.each([
    ["2026-12-24", true],
    ["2026-12-31", true],
    ["2027-01-01", false],
  ])("on %s: %s", (day, want) => {
    expect(isThisWeek([{ href: "/d/2026-12-24-sosial-keluarga/khutbah" }], at(day))).toBe(want);
  });
  it("and there is no such thing without an edition", () => {
    expect(isThisWeek([], at("2026-12-24"))).toBe(false);
  });
});
