import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CURATED,
  FEED_SIZE,
  type FeedEntry,
  firstParagraph,
  fromFeed,
  mediaVideos,
  mergeVideos,
  newestVideos,
  parseFeed,
} from "@/lib/media-videos";
import { clearCache } from "@/lib/stale-while-revalidate";
import { coverUrl, SERIES, uploadDay, watchUrl } from "@/lib/video";
import atlas from "../../public/atlas-globe/dunia.json";

// 2026-12-01: every new video needed a code change and a deploy (owner: "everytime we add new video we
// need to restart the server?"). The Galeri now reads the channel's YouTube feed. The entries below
// copy the feed's real markup (fetched 1 Dec 2026), trimmed.
function entry(id: string, title: string, link: string, published: string, description: string): string {
  return `<entry>
  <id>yt:video:${id}</id>
  <yt:videoId>${id}</yt:videoId>
  <yt:channelId>UCKVgUgirFlpWDYbTECkNmXw</yt:channelId>
  <title>${title}</title>
  <link rel="alternate" href="${link}"/>
  <author><name>Dakwah Lens</name></author>
  <published>${published}</published>
  <media:group>
   <media:title>${title}</media:title>
   <media:description>${description}</media:description>
  </media:group>
 </entry>`;
}

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
 <title>Dakwah Lens</title>
 ${entry(
   "AAAAAAAAAA1",
   "Kenapa Hujan &amp; Banjir? | Sirah Singkat",
   "https://www.youtube.com/shorts/AAAAAAAAAA1",
   "2026-12-07T18:30:00+00:00",
   "Paragraf pertama, dengan &quot;kutipan&quot;.\n\nParagraf kedua.",
 )}
 ${entry(
   "BBBBBBBBBB2",
   "Tahukah Kamu? Garam Laut",
   "https://www.youtube.com/shorts/BBBBBBBBBB2",
   "2026-12-02T03:00:00+00:00",
   "Satu paragraf saja.",
 )}
 ${entry(
   "CCCCCCCCCC3",
   "Kajian Panjang",
   "https://www.youtube.com/watch?v=CCCCCCCCCC3",
   "2026-12-03T10:00:00+00:00",
   "",
 )}
 ${entry("bad", "Rusak", "https://www.youtube.com/shorts/bad", "2026-12-03T10:00:00+00:00", "")}
</feed>`;

const fe = (id: string, over: Partial<FeedEntry> = {}): FeedEntry => ({
  youtubeId: id,
  title: `Video ${id}`,
  published: "2026-12-02T03:00:00+00:00",
  link: `https://www.youtube.com/shorts/${id}`,
  description: "",
  ...over,
});

describe("parseFeed", () => {
  it("reads each video in the feed's order, decodes entities, skips a malformed id", () => {
    const got = parseFeed(FEED);
    expect(got.map((e) => e.youtubeId)).toEqual(["AAAAAAAAAA1", "BBBBBBBBBB2", "CCCCCCCCCC3"]);
    expect(got[0].title).toBe("Kenapa Hujan & Banjir? | Sirah Singkat");
    expect(got[0].description).toBe('Paragraf pertama, dengan "kutipan".\n\nParagraf kedua.');
    expect(got[0].link).toBe("https://www.youtube.com/shorts/AAAAAAAAAA1");
    expect(got[2].published).toBe("2026-12-03T10:00:00+00:00");
  });

  it("does not take the channel's own title for a video's", () => {
    expect(parseFeed(FEED).every((e) => e.title !== "Dakwah Lens")).toBe(true);
  });
});

describe("fromFeed", () => {
  const [sirah, tahukah, wide] = parseFeed(FEED);

  it("a series after ' | ' leaves the title", () => {
    const v = fromFeed(sirah);
    expect(v.title).toBe("Kenapa Hujan & Banjir?");
    expect(v.series).toBe("sirah");
    expect(v.about).toBeUndefined();
    expect(v.published).toBe("2026-12-07T18:30:00+00:00");
    expect(v.blurb).toBe('Paragraf pertama, dengan "kutipan".');
    expect(v.shape).toBe("vertical");
  });

  it("and so does a series at the start of it", () => {
    expect(fromFeed(tahukah)).toMatchObject({ title: "Garam Laut", series: "tahukah" });
    expect(fromFeed(fe("DT4FA5fBk98", { title: "Sirah Singkat: Gajah" }))).toMatchObject({ title: "Gajah", series: "sirah" });
  });

  it("knows the channel's other series, and shows the name of one it doesn't know", () => {
    const named = (title: string) => fromFeed(fe("AAAAAAAAAA1", { title }));
    expect(named("Bulan | Nikmat Mana yang Kamu Dustakan?").series).toBe("nikmat");
    expect(named("Banjir | Kabar Pekan Ini").series).toBe("kabar");
    expect(named("Fez | Cahaya yang Berpindah")).toMatchObject({ title: "Fez", about: "Cahaya yang Berpindah" });
  });

  it("a video with no series is news, and a /watch link is wide", () => {
    const v = fromFeed(wide);
    expect(v.series).toBe("kabar");
    expect(v.about).toBeUndefined();
    expect(v.shape).toBe("wide");
    expect(v.blurb).toBe("");
  });
});

describe("uploadDay", () => {
  it("is the day in Indonesia: Sunday 18:30 UTC is already Monday in Jakarta", () => {
    expect(uploadDay("2026-12-06T18:30:00+00:00", "id")).toBe("7 Desember 2026");
    expect(uploadDay("2026-12-06T16:59:00+00:00", "en")).toBe("6 December 2026");
  });
});

describe("firstParagraph", () => {
  it("cuts a long paragraph at a full stop, or at a word with an ellipsis", () => {
    const long = `${"Kalimat pertama yang cukup panjang untuk mengisi ruang. ".repeat(6)}Akhir.`;
    const cut = firstParagraph(long, 120);
    expect(cut.length).toBeLessThanOrEqual(120);
    expect(cut.endsWith(".")).toBe(true);
    expect(firstParagraph("a ".repeat(100) + "b", 50).endsWith("…")).toBe(true);
  });
});

describe("mergeVideos", () => {
  const old = { series: "kabar", published: "2026-11-23T00:00:00+00:00", shape: "vertical" } as const;
  const curated = [
    { ...old, youtubeId: "BBBBBBBBBB2", title: "Kurasi", blurb: "Teks kurasi." },
    { ...old, youtubeId: "OLDOLDOLD01", title: "Lama", blurb: "" },
  ];

  it("keeps the feed's order and puts a curated entry in place of the feed's text", () => {
    const got = mergeVideos(parseFeed(FEED), curated, []);
    expect(got.map((v) => v.youtubeId)).toEqual(["AAAAAAAAAA1", "BBBBBBBBBB2", "CCCCCCCCCC3"]);
    expect(got[1].title).toBe("Kurasi");
  });

  it("a short feed is the whole channel: a curated video missing from it was taken down", () => {
    const got = mergeVideos(parseFeed(FEED), curated, []);
    expect(got.some((v) => v.youtubeId === "OLDOLDOLD01")).toBe(false);
  });

  it("a full feed is only the latest uploads: older curated videos follow it", () => {
    const full = Array.from({ length: FEED_SIZE }, (_, i) => fe(`FULLFEED${String(i).padStart(3, "0")}`));
    const got = mergeVideos(full, curated, []);
    expect(got).toHaveLength(FEED_SIZE + 2);
    expect(got.at(-1)?.youtubeId).toBe("OLDOLDOLD01");
  });

  it("leaves out a hidden upload", () => {
    const got = mergeVideos(parseFeed(FEED), curated, ["CCCCCCCCCC3"]);
    expect(got.map((v) => v.youtubeId)).not.toContain("CCCCCCCCCC3");
  });
});

describe("CURATED, the whole catalogue", () => {
  it("has the channel's 33 videos of 26 Dec 2026, each once, newest first", () => {
    const ids = CURATED.map((v) => v.youtubeId);
    expect(ids.length).toBeGreaterThanOrEqual(33);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[A-Za-z0-9_-]{11}$/);
    const times = CURATED.map((v) => Date.parse(v.published));
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  it("gives each a series, a title without its name, and a short blurb", () => {
    for (const v of CURATED) {
      expect(SERIES, v.youtubeId).toContain(v.series);
      expect(v.title, v.youtubeId).not.toMatch(/^Tahukah Kamu|^Sirah Singkat| \| /);
      expect(v.blurb.length, v.youtubeId).toBeGreaterThan(40);
      expect(v.blurb.length, v.youtubeId).toBeLessThanOrEqual(280);
    }
  });

  it("names only places the atlas has", () => {
    const places = new Set(atlas.places.map((p) => p.i));
    const named = CURATED.flatMap((v) => (v.place ? [v.place.id] : []));
    expect(named.length).toBeGreaterThan(0);
    for (const id of named) expect(places, id).toContain(id);
  });
});

describe("mediaVideos", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearCache();
  });

  it("serves the feed, merged with the curated list", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(FEED, { status: 200 })));
    const got = await mediaVideos();
    expect(got[0].youtubeId).toBe("AAAAAAAAAA1");
  });

  it("shows the curated list, not an error, when YouTube cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("network down"); }));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const got = await mediaVideos();
    expect(got.map((v) => v.youtubeId)).toEqual(CURATED.map((v) => v.youtubeId));
  });

  it("treats an empty or failed answer as unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<feed></feed>", { status: 200 })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await mediaVideos()).length).toBe(CURATED.length);
    clearCache();
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 404 })));
    expect((await mediaVideos()).length).toBe(CURATED.length);
  });
});

describe("newestVideos (the home page)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearCache();
  });

  it("is the feed's first few", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(FEED, { status: 200 })));
    expect((await newestVideos(2)).map((v) => v.youtubeId)).toEqual(["AAAAAAAAAA1", "BBBBBBBBBB2"]);
  });

  // 2 January 2027: YouTube's feeds answered 503 for everyone, and the home page's videos were an empty place.
  it("is the newest of the curated list when YouTube does not answer", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    expect(await newestVideos(3)).toEqual(CURATED.slice(0, 3));
  });

  it("has the curated list newest first, so that its first ones are the newest", () => {
    const days = CURATED.map((v) => v.published);
    expect(days).toEqual([...days].sort().reverse());
  });

  it("does not hold the page for a slow YouTube, and has the feed for the next visitor", async () => {
    let answer: (r: Response) => void = () => {};
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>((done) => { answer = done; })));
    expect(await newestVideos(4, 5)).toEqual(CURATED.slice(0, 4));
    answer(new Response(FEED, { status: 200 }));
    expect(await newestVideos(4)).toHaveLength(3);
  });
});

describe("a video's addresses", () => {
  const upright = { youtubeId: "AAAAAAAAAA1", shape: "vertical" as const };
  const wide = { ...upright, shape: "wide" as const };

  it("a Short opens as a Short, a wide video on its watch page", () => {
    expect(watchUrl(upright)).toBe("https://www.youtube.com/shorts/AAAAAAAAAA1");
    expect(watchUrl(wide)).toBe("https://www.youtube.com/watch?v=AAAAAAAAAA1");
  });

  it("the small cover never has black bars: a wide video takes the size without them", () => {
    expect(coverUrl(upright, "small")).toBe("https://i.ytimg.com/vi/AAAAAAAAAA1/sddefault.jpg");
    expect(coverUrl(upright, "large")).toBe("https://i.ytimg.com/vi/AAAAAAAAAA1/hq720.jpg");
    expect(coverUrl(wide, "small")).toBe("https://i.ytimg.com/vi/AAAAAAAAAA1/hq720.jpg");
  });
});
