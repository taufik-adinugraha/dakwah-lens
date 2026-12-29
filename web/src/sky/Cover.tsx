import type { ReactNode } from "react";

import { coverUrl, type VideoCard, videoPath } from "@/lib/video";

import { SkyLink } from "./SkyLink";

import "./styles/film.css";

/**
 * The cover of a video as the way to its page. The cover carries its title itself, so the title stands under the picture:
 * it is what the link is called, what one sees when the picture cannot be loaded, and what stands below without scripts.
 */
export function Cover({
  video,
  small,
  sizes,
  first = false,
}: {
  video: Pick<VideoCard, "youtubeId" | "title" | "shape">;
  /** The series or the day, after the title. */
  small?: ReactNode;
  /** How wide it is on the screen, as in `<img sizes>`; written smaller for phones, it saves the visitor's data. */
  sizes: string;
  /** In sight from the start, so the browser need not wait. */
  first?: boolean;
}) {
  return (
    <SkyLink className="film" href={videoPath(video.youtubeId)} draggable={false} lang="id">
      <span className="nama-f">
        {video.title} {small && <small>{small}</small>}
      </span>
      <CoverPicture video={video} sizes={sizes} loading={first ? "eager" : "lazy"} />
      <i aria-hidden="true" /> <span className="tanda-f" />
    </SkyLink>
  );
}

/** YouTube's own copy of the cover: a wide picture with the upright one whole in its middle, 270 or 405 px wide. */
export function CoverPicture({
  video,
  sizes,
  loading,
  fetchPriority,
}: {
  video: Pick<VideoCard, "youtubeId" | "shape">;
  sizes: string;
  loading?: "eager" | "lazy";
  fetchPriority?: "high";
}) {
  const wide = video.shape === "wide";
  return (
    <img
      src={coverUrl(video, "small")}
      srcSet={wide ? undefined : `${coverUrl(video, "small")} 270w, ${coverUrl(video, "large")} 405w`}
      sizes={wide ? undefined : sizes}
      className={wide ? "lebar" : undefined}
      width={270}
      height={486}
      alt=""
      draggable={false}
      decoding="async"
      loading={loading}
      fetchPriority={fetchPriority}
    />
  );
}
