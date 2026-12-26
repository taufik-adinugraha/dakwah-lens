import { ArrowRight, Check } from "lucide-react";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import { coverUrl, type VideoCard, videoPath } from "@/lib/video";
import { clock, resumeAt, type Watched, watchedShare } from "@/lib/video-record";

/** The name of a video's series, in the page's language. */
export function useSeriesName() {
  const t = useTranslations("MediaVideo");
  return (v: VideoCard) => v.about ?? t(`series_${v.series}`);
}

/**
 * A video's cover, with what this browser has watched of it: a mark when it is done, a thin line
 * when it is half watched. The cover carries the title, so the link around it says it too.
 */
export function VideoCover({
  video,
  watched,
  size = "small",
}: {
  video: VideoCard;
  watched?: Watched;
  size?: "small" | "large";
}) {
  const t = useTranslations("MediaVideo");
  return (
    <span
      className={`relative block aspect-[5/9] overflow-hidden rounded-xl ${video.shape === "wide" ? "bg-ink" : "bg-hairline"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own copy of the cover */}
      <img
        src={coverUrl(video, size)}
        alt=""
        loading="lazy"
        decoding="async"
        className={`h-full w-full transition duration-500 group-hover:scale-[1.02] motion-reduce:transition-none ${
          video.shape === "wide" ? "object-contain" : "object-cover"
        }`}
      />
      {watched?.done && (
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-paper px-2 py-1.5 text-[13px] font-semibold leading-tight text-forest">
          <Check aria-hidden className="h-4 w-4 shrink-0" />
          {t("watched")}
        </span>
      )}
      {resumeAt(watched) > 0 && watched && (
        <span className="absolute inset-x-0 bottom-0 h-1.5 bg-paper/50">
          <span className="block h-full bg-[#ecc878]" style={{ width: `${watchedShare(watched)}%` }} />
        </span>
      )}
    </span>
  );
}

/** One video offered with its cover and its title beside it: the next one, or one to go on with.
 *  `compact` for a strip above something else. */
export function VideoOffer({ video, watched, compact }: { video: VideoCard; watched?: Watched; compact?: boolean }) {
  const t = useTranslations("MediaVideo");
  const seriesName = useSeriesName();
  const from = resumeAt(watched);
  return (
    <Link
      href={videoPath(video.youtubeId)}
      prefetch={false}
      className={`group grid items-center gap-4 sm:gap-5 ${
        compact ? "grid-cols-[5.5rem_minmax(0,1fr)]" : "grid-cols-[clamp(6.5rem,38%,9.5rem)_minmax(0,1fr)]"
      }`}
    >
      <VideoCover video={video} watched={watched} size="large" />
      <span className="block">
        <span className="block text-sm text-ink-muted">{seriesName(video)}</span>
        <span
          lang="id"
          className="mt-1 block text-balance font-display text-[1.2rem] font-semibold leading-[1.2] tracking-[-0.01em] text-ink"
        >
          {video.title}
        </span>
        <span className="mt-2.5 inline-flex items-center gap-1.5 text-[15px] font-semibold text-forest group-hover:text-forest-hover">
          {from ? t("resume", { time: clock(from) }) : t("watch")}
          <ArrowRight aria-hidden className="h-4 w-4 shrink-0 transition group-hover:translate-x-0.5" />
        </span>
      </span>
    </Link>
  );
}
