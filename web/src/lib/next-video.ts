import type { AtlasVisit } from "./progress";
import type { VideoCard } from "./video";
import { resumeAt, type VideoRecord } from "./video-record";

/**
 * Which video to offer next. A rule, not a model: everything it needs is in the browser, and it
 * can be read here.
 *
 *   1. the same series as the video it starts from; those about the same place or topic first;
 *   2. other series about the same place or topic;
 *   3. the newest.
 *
 * It starts from the video on the page, or else from the one watched last. For a visitor who has
 * watched nothing, a video about a place they visited in the atlas comes first. Never a video
 * already watched, nor one half watched: that is offered as "Lanjutkan" (`halfWatched`).
 */

/** The atlas's buildings in the cities the videos are about. */
const BUILDING_AT: Record<string, string> = {
  haram: "makkah",
  kabah: "makkah",
  nabawi: "madinah",
  nabawiawal: "madinah",
  quba: "madinah",
  qubaawal: "madinah",
  qibli: "baitulmaqdis",
  sakhrah: "baitulmaqdis",
};

/** What a video is about: its place and its topics, as one list of keywords. */
const keywords = (v: VideoCard) => [...(v.place ? [v.place.id] : []), ...(v.topics ?? [])];

/** `videos` is newest first, and so is each group of the answer. */
export function nextVideos(
  videos: VideoCard[],
  rec: VideoRecord,
  { current, visits = [] }: { current?: string; visits?: AtlasVisit[] } = {},
): VideoCard[] {
  const from = videos.find((v) => v.youtubeId === current) ?? watchedVideos(videos, rec)[0];
  const words = new Set(
    from ? keywords(from) : visits.map(({ at }) => BUILDING_AT[at.replace("ruang-", "")] ?? at.replace("-3d", "")),
  );
  const rank = (v: VideoCard) => {
    const shares = keywords(v).some((w) => words.has(w));
    if (v.series === from?.series) return shares ? 0 : 1;
    return shares ? 2 : 3;
  };
  return videos
    .filter((v) => v.youtubeId !== current && !rec[v.youtubeId]?.done && !resumeAt(rec[v.youtubeId]))
    .map((v) => ({ v, r: rank(v) }))
    .sort((a, b) => a.r - b.r)
    .map(({ v }) => v);
}

/** The videos in the record, the one watched last first. */
export function watchedVideos(videos: VideoCard[], rec: VideoRecord): VideoCard[] {
  return videos
    .filter((v) => rec[v.youtubeId]?.done || resumeAt(rec[v.youtubeId]))
    .sort((a, b) => rec[b.youtubeId].when - rec[a.youtubeId].when);
}

/** The videos to go on with, the one watched last first. */
export function halfWatched(videos: VideoCard[], rec: VideoRecord): VideoCard[] {
  return watchedVideos(videos, rec).filter((v) => !rec[v.youtubeId].done);
}
