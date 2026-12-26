import { describe, expect, it } from "vitest";

import { CURATED } from "@/lib/media-videos";
import { halfWatched, nextVideos, watchedVideos } from "@/lib/next-video";
import type { Series, VideoCard } from "@/lib/video";
import type { VideoRecord } from "@/lib/video-record";

const v = (youtubeId: string, series: Series, over: Partial<VideoCard> = {}): VideoCard => ({
  youtubeId,
  title: youtubeId,
  series,
  published: "2026-12-20T00:00:00+00:00",
  shape: "vertical",
  ...over,
});
const makkah = { id: "makkah", name: "Makkah" };
const madinah = { id: "madinah", name: "Madinah" };

// Newest first, as the list always is.
const VIDEOS = [
  v("news", "kabar"),
  v("sirah-madinah", "sirah", { place: madinah }),
  v("stone", "tahukah", { place: { id: "ahsa", name: "al-Ahsa" }, topics: ["makkah"] }),
  v("sirah-far", "sirah"),
  v("sirah-makkah", "sirah", { place: makkah }),
  v("zamzam", "tahukah", { place: makkah }),
  v("elephant", "sirah", { place: makkah }),
];
const done = (when: number) => ({ second: 100, length: 100, done: true, byHand: false, when });
const half = (when: number) => ({ second: 40, length: 100, done: false, byHand: false, when });
const ids = (list: VideoCard[]) => list.map((x) => x.youtubeId);

describe("nextVideos", () => {
  it("same series first (same place before the newest), then other series on the place, then the newest", () => {
    expect(ids(nextVideos(VIDEOS, {}, { current: "elephant" }))).toEqual([
      "sirah-makkah", // same series, same place
      "sirah-madinah", // same series, newest
      "sirah-far",
      "stone", // another series, about the same place by its topic
      "zamzam",
      "news", // the newest of the rest
    ]);
  });

  it("never offers one already watched, one half watched, or the one on the page", () => {
    const rec: VideoRecord = { "sirah-makkah": done(1), "sirah-madinah": half(2) };
    const got = ids(nextVideos(VIDEOS, rec, { current: "elephant" }));
    expect(got).toEqual(["sirah-far", "stone", "zamzam", "news"]);
  });

  it("a mere look at a video doesn't take it out", () => {
    const rec: VideoRecord = { "sirah-makkah": { ...half(1), second: 4 } };
    expect(ids(nextVideos(VIDEOS, rec, { current: "elephant" }))[0]).toBe("sirah-makkah");
  });

  it("without a video on the page it goes on from the one watched last", () => {
    expect(ids(nextVideos(VIDEOS, { news: done(5), zamzam: done(9) }))[0]).toBe("stone");
  });

  it("nothing watched: a video about a place visited in the atlas, by land or by building", () => {
    const land = [{ at: "makkah-3d", name: "Makkah", when: 1 }];
    const building = [{ at: "ruang-nabawi", name: "Di dalam Masjid Nabawi", when: 1 }];
    const elsewhere = [{ at: "ruang-kordoba", name: "Masjid Kordoba", when: 1 }];
    expect(ids(nextVideos(VIDEOS, {}, { visits: land }))[0]).toBe("stone");
    expect(ids(nextVideos(VIDEOS, {}, { visits: building }))[0]).toBe("sirah-madinah");
    expect(ids(nextVideos(VIDEOS, {}, { visits: elsewhere }))[0]).toBe("news");
  });

  it("nothing watched and nothing visited: the newest", () => {
    expect(ids(nextVideos(VIDEOS, {}))).toEqual(ids(VIDEOS));
  });

  it("is empty when every video was watched", () => {
    const rec = Object.fromEntries(VIDEOS.map((x, i) => [x.youtubeId, done(i + 1)]));
    expect(nextVideos(VIDEOS, rec, { current: "news" })).toEqual([]);
    expect(nextVideos(VIDEOS, rec)).toEqual([]);
  });
});

describe("the watched videos", () => {
  it("come with the latest first, and only the unfinished ones are gone on with", () => {
    const rec: VideoRecord = { zamzam: done(3), news: half(7), stone: half(5), gone: done(9) };
    expect(ids(watchedVideos(VIDEOS, rec))).toEqual(["news", "stone", "zamzam"]);
    expect(ids(halfWatched(VIDEOS, rec))).toEqual(["news", "stone"]);
  });
});

describe("the rule on the real list", () => {
  it("the elephant goes on to a Sirah Singkat about Makkah", () => {
    const next = nextVideos(CURATED, {}, { current: "DT4FA5fBk98" })[0];
    expect(next.series).toBe("sirah");
    expect(next.place?.id).toBe("makkah");
  });
});
