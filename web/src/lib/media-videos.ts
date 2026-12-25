/**
 * The videos shown on /media/video, newest first, embedded with the
 * privacy-enhanced player (youtube-nocookie.com, allowed by frame-src in
 * next.config.ts).
 *
 * Since 2026-12-01 the list comes from the Dakwah-Lens channel's public
 * YouTube feed, so a new upload appears by itself within an hour, with no
 * deploy (owner: "everytime we add new video we need to restart the
 * server?"). Before that every video was typed in below and needed a deploy.
 *
 * From the feed, each video gets:
 *   - its title; a series label after " | " ("… | Sirah Singkat") or at the
 *     start ("Tahukah Kamu? …") becomes the card's small label;
 *   - its description's first paragraph as the blurb;
 *   - the Monday of the week it was published (WIB) when it has no label;
 *   - vertical when YouTube links it as a Short.
 *
 * CURATED below is optional: an entry there replaces what the feed says about
 * that video (a better title or blurb, the week it is about, a label such as
 * "Tentang Dakwah-Lens"). It is also the whole list when YouTube cannot be
 * reached. HIDDEN keeps an upload off the page. Both still need a deploy.
 *
 * The feed holds a channel's latest 15 uploads. While it holds fewer, it is
 * the whole channel, so a curated video missing from it was taken down and is
 * not shown. Once it is full, older curated videos are listed after it.
 *
 * The videos are in Indonesian, so the title and blurb are not translated.
 */
import { cached } from "@/lib/stale-while-revalidate";

export type MediaVideo = {
  /** YouTube video id, 11 characters. */
  youtubeId: string;
  title: string;
  /** One or two sentences: what the video explains. */
  blurb: string;
  /** Monday of the week the video is about, YYYY-MM-DD. A video about the site itself (no week)
   *  leaves it out and names its subject in `about` instead. */
  week?: string;
  /** For a video about Dakwah-Lens or Belajar, or a series, rather than a week's news: the card's small label. */
  about?: string;
  /** Vertical (Shorts, 9:16) or wide (16:9). */
  shape: "vertical" | "wide";
};

/** The Dakwah-Lens channel, youtube.com/@dakwahlens. */
export const CHANNEL_ID = "UCKVgUgirFlpWDYbTECkNmXw";
export const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

/** How long a copy of the feed counts as fresh: a new upload shows at most this late. */
export const MEDIA_FEED_TTL_MS = 60 * 60 * 1000;

/** YouTube returns a channel's latest 15 uploads; fewer means the feed is the whole channel. */
export const FEED_SIZE = 15;

/** Series named at the start of a title rather than after " | ". */
const TITLE_PREFIX_SERIES = ["Tahukah Kamu?"];

/** Uploads to keep off the page (a test upload, a video withdrawn from the site). */
export const HIDDEN: string[] = [];

export const CURATED: MediaVideo[] = [
  {
    youtubeId: "G0N9sTKBaCg",
    title: "Tahukah Kamu? Mikroplastik",
    blurb:
      "Partikel plastik sudah ditemukan di darah 17 dari 22 orang sehat. Dari mana datangnya, kenapa kresek daur ulang tidak untuk membungkus makanan siap santap, dan amal kecil yang Allah syukuri.",
    about: "Tahukah Kamu?",
    shape: "vertical",
  },
  {
    youtubeId: "HLKk9377fh8",
    title: "Kenapa Kiblat Pernah Menghadap Baitul Maqdis?",
    blurb:
      "Setelah hijrah, selama 16 bulan Nabi ﷺ dan para sahabat salat menghadap Baitul Maqdis. Kenapa kiblat sempat ke sana, bagaimana para sahabat berputar di tengah salat, dan pelajaran tentang bersegera menjalankan perintah Allah.",
    about: "Sirah Singkat",
    shape: "vertical",
  },
  {
    youtubeId: "ukdmzbrLGms",
    title: "Tahukah Kamu? Seleksi CPNS",
    blurb:
      "Seleksi CPNS 2026 diperkirakan diikuti sekitar 3 juta orang untuk sekitar 154 ribu formasi. Kenapa jalan pintas berbayar itu penipuan, dan kenapa takdir bukan alasan untuk tidak berusaha.",
    about: "Tahukah Kamu?",
    shape: "vertical",
  },
  {
    youtubeId: "jGSlhTQlZBc",
    title: "Apa Itu Dakwah-Lens?",
    blurb:
      "Apa yang dibutuhkan umat pekan ini, dan apa dalilnya? Cara Dakwah-Lens membaca berita, memilahnya ke 14 tema, dan menerbitkan briefing setiap Kamis dengan 8 bahan siap pakai, dalilnya diambil dari kitab.",
    about: "Tentang Dakwah-Lens",
    shape: "vertical",
  },
  {
    youtubeId: "69AP9M8Kxd0",
    title: "Berapa Kata di Dalam Al-Qur'an?",
    blurb:
      "Al-Qur'an memuat lebih dari 77.000 kata, tapi kata dasarnya hanya 4.832, dan 60 kata yang paling sering muncul sudah mencakup separuhnya. Cara mulai memahaminya di Belajar, 10 kata sekali belajar.",
    about: "Tentang Belajar",
    shape: "vertical",
  },
  {
    youtubeId: "3Eu5n4gqGEM",
    title: "Kenapa Banjir Datang di Akhir Tahun?",
    blurb:
      "Banjir sudah datang, padahal puncak musim hujan secara umum baru Desember sampai Februari. Kenapa hujan datang di akhir tahun, kenapa arus yang tampak tenang bisa menyeret kita, dan doa Rasulullah ﷺ saat hujan membawa bahaya.",
    week: "2026-11-23",
    shape: "vertical",
  },
  {
    youtubeId: "HFwVVbLqPY8",
    title: "Kenapa Badak Jawa Mau Dipindah?",
    blurb:
      "Badak Jawa tinggal kurang dari seratus ekor, semuanya di Ujung Kulon. Kenapa ada wacana memindahkan sebagian, kenapa banyak yang menolak, dan pesan Islam tentang menjaga satwa.",
    week: "2026-11-23",
    shape: "vertical",
  },
];

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** One video as the feed describes it. */
export type FeedEntry = {
  youtubeId: string;
  title: string;
  /** ISO time, e.g. 2026-12-01T02:30:04+00:00. */
  published: string;
  link: string;
  description: string;
};

function decodeXml(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function tag(block: string, name: string): string {
  const m = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(block);
  return m ? decodeXml(m[1]).trim() : "";
}

/** The entries of a YouTube channel feed (Atom), in the feed's order (newest first). */
export function parseFeed(xml: string): FeedEntry[] {
  const out: FeedEntry[] = [];
  for (const block of xml.split("<entry>").slice(1)) {
    const entry = block.split("</entry>")[0];
    const youtubeId = tag(entry, "yt:videoId");
    if (!YOUTUBE_ID.test(youtubeId)) continue;
    const link = /<link rel="alternate" href="([^"]+)"/.exec(entry)?.[1] ?? "";
    out.push({
      youtubeId,
      title: tag(entry, "title"),
      published: tag(entry, "published"),
      link: decodeXml(link),
      description: tag(entry, "media:description"),
    });
  }
  return out;
}

/** Monday of the week (in WIB, UTC+7, no daylight saving) that holds `iso`, as YYYY-MM-DD. */
export function mondayWib(iso: string): string | undefined {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return undefined;
  const wib = new Date(t + 7 * 3_600_000);
  const back = (wib.getUTCDay() + 6) % 7;
  return new Date(wib.getTime() - back * 86_400_000).toISOString().slice(0, 10);
}

/** The description's first paragraph, no longer than `max` characters, cut at a sentence or a word. */
export function firstParagraph(description: string, max = 280): string {
  const para = (description.split(/\n\s*\n/).find((p) => p.trim()) ?? "").replace(/\s+/g, " ").trim();
  if (para.length <= max) return para;
  const head = para.slice(0, max);
  const stop = head.lastIndexOf(". ");
  if (stop > max / 2) return head.slice(0, stop + 1);
  return `${head.slice(0, head.lastIndexOf(" "))}…`;
}

/** A card from the feed alone, for a video CURATED does not describe. */
export function fromFeed(e: FeedEntry): MediaVideo {
  let title = e.title;
  let about: string | undefined;
  const bar = title.lastIndexOf(" | ");
  if (bar > 0) {
    about = title.slice(bar + 3).trim();
    title = title.slice(0, bar).trim();
  } else {
    about = TITLE_PREFIX_SERIES.find((s) => title.startsWith(s));
  }
  return {
    youtubeId: e.youtubeId,
    title,
    blurb: firstParagraph(e.description),
    ...(about ? { about } : { week: mondayWib(e.published) }),
    shape: e.link.includes("/shorts/") ? "vertical" : "wide",
  };
}

/** The page's list: the feed's order, CURATED entries in place of the feed's own text. */
export function mergeVideos(
  feed: FeedEntry[],
  curated: MediaVideo[] = CURATED,
  hidden: string[] = HIDDEN,
): MediaVideo[] {
  const byId = new Map(curated.map((v) => [v.youtubeId, v]));
  const out: MediaVideo[] = [];
  const seen = new Set<string>(hidden);
  for (const e of feed) {
    if (seen.has(e.youtubeId)) continue;
    seen.add(e.youtubeId);
    out.push(byId.get(e.youtubeId) ?? fromFeed(e));
  }
  if (feed.length >= FEED_SIZE) {
    for (const v of curated) {
      if (seen.has(v.youtubeId)) continue;
      seen.add(v.youtubeId);
      out.push(v);
    }
  }
  return out.filter((v) => YOUTUBE_ID.test(v.youtubeId));
}

/** CURATED alone, with malformed ids dropped so a typo can never embed a broken frame. */
export function curatedVideos(): MediaVideo[] {
  return CURATED.filter((v) => YOUTUBE_ID.test(v.youtubeId) && !HIDDEN.includes(v.youtubeId));
}

async function loadFeed(): Promise<MediaVideo[]> {
  const res = await fetch(FEED_URL, { cache: "no-store", signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`YouTube feed answered ${res.status}`);
  const feed = parseFeed(await res.text());
  if (feed.length === 0) throw new Error("YouTube feed has no videos");
  return mergeVideos(feed);
}

/** The feed, read at most once an hour (stale-while-revalidate.ts: a visitor gets the last copy at
 *  once and a new one is fetched behind the visit). Fails when YouTube cannot be reached and no
 *  copy is held yet. */
function feedVideos(): Promise<MediaVideo[]> {
  return cached("media:videos", loadFeed, {
    ttlMs: MEDIA_FEED_TTL_MS,
    maxStaleMs: 7 * 24 * 3_600_000,
  });
}

/** The list for /media/video. When there is no feed, the page shows CURATED instead of an error. */
export async function mediaVideos(): Promise<MediaVideo[]> {
  try {
    return await feedVideos();
  } catch (err) {
    console.warn(`[media] YouTube feed unavailable, showing the curated list: ${err instanceof Error ? err.message : String(err)}`);
    return curatedVideos();
  }
}

/**
 * The newest `n` uploads, for the home page. Empty when there is no feed: CURATED is not "the
 * newest". The home page does not wait for YouTube longer than `waitMs`; a feed that comes later
 * is there for the next visitor.
 */
export async function newestVideos(n: number, waitMs = 1_500): Promise<MediaVideo[]> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<MediaVideo[]>((done) => {
    timer = setTimeout(() => done([]), waitMs);
  });
  const feed = feedVideos().catch(() => []);
  return (await Promise.race([feed, late]).finally(() => clearTimeout(timer))).slice(0, n);
}

/** The video's own page on YouTube. */
export function watchUrl({ youtubeId, shape }: MediaVideo): string {
  return shape === "vertical"
    ? `https://www.youtube.com/shorts/${youtubeId}`
    : `https://www.youtube.com/watch?v=${youtubeId}`;
}

/**
 * The cover the owner designed, as YouTube keeps it. YouTube has no upright picture of it: every
 * size is wide, with the upright cover whole in the middle, so an upright box with object-cover
 * shows the cover (405x720 of hq720, 270x480 of sddefault). A 5:9 box and not 9:16: exactly at the
 * cover's edge a dark line of what lies beside it shows. `oar2.jpg` is upright but is a
 * frame of the video, not the cover. sddefault has black bars around a wide video, hq720 has none.
 */
export function coverUrl({ youtubeId, shape }: MediaVideo, size: "small" | "large"): string {
  const name = size === "small" && shape === "vertical" ? "sddefault" : "hq720";
  return `https://i.ytimg.com/vi/${youtubeId}/${name}.jpg`;
}
