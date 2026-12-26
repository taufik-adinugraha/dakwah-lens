/**
 * What the browser needs of a video: the covers, the marks and the "watch next" work from this.
 * The list itself, with the blurbs, stays on the server (media-videos.ts).
 */

/** The channel's series, in the order the gallery's filter shows them. */
export const SERIES = ["sirah", "tahukah", "nikmat", "kabar", "tentang"] as const;
export type Series = (typeof SERIES)[number];

export type VideoCard = {
  /** YouTube video id, 11 characters. */
  youtubeId: string;
  /** Without the series' name. */
  title: string;
  series: Series;
  /** The label of an upload that names a series this site doesn't know yet, as YouTube gives it. */
  about?: string;
  /** ISO time of the upload, e.g. 2026-12-01T02:30:04+00:00. */
  published: string;
  /** The place in the atlas the video is about: its id there (atlas/#makkah) and its name. */
  place?: { id: string; name: string };
  /** A few keywords; a video with the same one, or with a place of that id, is a good next one. */
  topics?: string[];
  /** Vertical (Shorts, 9:16) or wide (16:9). */
  shape: "vertical" | "wide";
};

export const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** The video's own page on this site, without a locale. */
export function videoPath(youtubeId: string): string {
  return `/media/video/${youtubeId}`;
}

/** The day of the upload in Indonesia, written out. */
export function uploadDay(published: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date(published));
}

type Watchable = Pick<VideoCard, "youtubeId" | "shape">;

/** The video's own page on YouTube. */
export function watchUrl({ youtubeId, shape }: Watchable): string {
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
export function coverUrl({ youtubeId, shape }: Watchable, size: "small" | "large"): string {
  const name = size === "small" && shape === "vertical" ? "sddefault" : "hq720";
  return `https://i.ytimg.com/vi/${youtubeId}/${name}.jpg`;
}
