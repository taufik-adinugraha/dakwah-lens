import type { WeekKhutbah } from "@/lib/landing-khutbah";
import type { MediaVideo } from "@/lib/media-videos";
import { coverUrl, videoPath } from "@/lib/video";

/** What the page needs of a video. `wide`: a lying one, which the upright screens show whole and small. */
export type HomeVideo = { title: string; href: string; small: string; large: string; wide: boolean };
/** A khutbah of the newest edition; `slug`: its theme, for the object that stands for it. */
export type HomeKhutbah = { title: string; href: string; slug: string };

export const homeVideo = (v: MediaVideo): HomeVideo => ({
  title: v.title,
  href: videoPath(v.youtubeId),
  small: coverUrl(v, "small"),
  large: coverUrl(v, "large"),
  wide: v.shape === "wide",
});

/** `/d/2026-12-24-sosial-keluarga/khutbah`: the day of the edition and the slug of its theme. */
const ADDRESS = /^\/d\/(\d{4}-\d{2}-\d{2})-([^/]+)\//;

export const homeKhutbah = ({ title, href }: Pick<WeekKhutbah, "title" | "href">): HomeKhutbah => ({
  title,
  href,
  slug: ADDRESS.exec(href)?.[2] ?? "",
});

const DAY = 24 * 60 * 60 * 1000;

/** An edition comes out on a Thursday and is this week's until the next one: seven days, and one more in case
 *  that one is late. After that the page no longer says "Jumat ini". */
export function isThisWeek(khutbah: Pick<WeekKhutbah, "href">[], now: number): boolean {
  const day = khutbah[0] && ADDRESS.exec(khutbah[0].href)?.[1];
  return !!day && now - Date.parse(`${day}T00:00:00+07:00`) < 8 * DAY;
}
