import { describe, expect, it } from "vitest";

import type { MediaVideo } from "@/lib/media-videos";
import { messages, renderSky, textOf } from "@/sky/test/render";

import { fridayOf, homeKhutbah, homeVideo, isThisWeek } from "./data";
import { HomeView } from "./View";

const video = (n: number, shape: "wide" | "vertical" = "vertical") =>
  homeVideo({ youtubeId: `aaaaaaaaaa${n}`, title: `Video ${n}`, shape } as MediaVideo);
const khutbah = [
  {
    title: "Rumah yang Berat, Dipikul Bersama",
    href: "/d/2026-12-24-sosial-keluarga/khutbah",
    themeGroup: "Sosial & Keluarga",
  },
  { title: "Pagar di Layar", href: "/d/2026-12-24-teknologi-ai/khutbah", themeGroup: "Teknologi & AI" },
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
    expect(textOf(html)).toContain("Khutbah Jumat, 25 Desember");
  });

  it("leads from a theme people talk about to that theme's briefing, not to its khutbah", () => {
    const html = page();
    expect(linksOf(html)).toContain("/id/d/2026-12-24-teknologi-ai");
    expect(linksOf(html)).not.toContain("/id/d/2026-12-24-teknologi-ai/khutbah");
    expect(textOf(html)).toContain("Teknologi & AI");
  });

  it("never calls an old khutbah this week's", () => {
    const text = textOf(page({ thisWeek: false }));
    expect(text).toContain("Khutbah Jumat, 25 Desember");
    for (const now of [messages.Home.busy, messages.Home.kit_other])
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

describe("the Friday of a khutbah", () => {
  it.each([
    ["2026-12-24", "2026-12-25"],
    ["2026-12-25", "2026-12-25"],
    ["2026-12-27", "2027-01-01"],
  ])("of the edition of %s is %s", (day, want) => {
    expect(fridayOf({ href: `/d/${day}-sosial-keluarga/khutbah` })?.toISOString().slice(0, 10)).toBe(want);
  });
  it("is not made up for another address", () => {
    expect(fridayOf({ href: "/khutbah-kultum" })).toBeNull();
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
