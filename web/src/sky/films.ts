import type { VideoCard } from "@/lib/video";
import { clock, resumeAt, type Watched, watchedShare } from "@/lib/video-record";

/** What the browser needs of a video to choose the next one (lib/next-video.ts) and to show it: no blurb and no date. */
export type Film = Pick<VideoCard, "youtubeId" | "title" | "series" | "about" | "place" | "topics" | "shape">;

export const filmOf = ({ youtubeId, title, series, about, place, topics, shape }: VideoCard): Film => ({
  youtubeId,
  title,
  series,
  shape,
  ...(about ? { about } : {}),
  ...(place ? { place } : {}),
  ...(topics?.length ? { topics } : {}),
});

/** The words of `showWatched`: "Sudah ditonton" and "Lanjutkan dari {time}". */
export type WatchedWords = { watched: string; resume: string };

/** Marks the cover inside `li` (Cover.tsx) with what this browser has watched; `otherwise` is said of a video that wasn't. */
export function showWatched(li: HTMLElement, w: Watched | undefined, words: WatchedWords, otherwise = "") {
  const from = resumeAt(w);
  li.classList.toggle("sudah", !!w?.done);
  li.classList.toggle("separuh", from > 0);
  if (w && from) li.style.setProperty("--sampai", `${watchedShare(w).toFixed(1)}%`);
  li.querySelector(".tanda-f")!.textContent = w?.done
    ? words.watched
    : from
      ? words.resume.replace("{time}", clock(from))
      : otherwise;
}
