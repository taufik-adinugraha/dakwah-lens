"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { useSeriesName, VideoCover, VideoOffer } from "@/components/VideoCover";
import { Link } from "@/i18n/navigation";
import { halfWatched, nextVideos, watchedVideos } from "@/lib/next-video";
import { useVideoRecord } from "@/lib/use-stored";
import { SERIES, type Series, uploadDay, type VideoCard, videoPath } from "@/lib/video";

/** Every video as its cover, by series, with what this browser has watched. Somebody who has
 *  watched one here gets the one to go on with and the next one on top. */
export function VideoGallery({ videos }: { videos: VideoCard[] }) {
  const t = useTranslations("MediaVideo");
  const locale = useLocale();
  const seriesName = useSeriesName();
  const rec = useVideoRecord();
  const [series, setSeries] = useState<Series | null>(null);

  const offers =
    watchedVideos(videos, rec).length > 0
      ? [...halfWatched(videos, rec).slice(0, 1), ...nextVideos(videos, rec)].slice(0, 2)
      : [];
  const shown = series ? videos.filter((v) => v.series === series) : videos;

  return (
    <>
      {offers.length > 0 && (
        <ul className="mt-6 grid gap-x-10 gap-y-6 border-y border-hairline py-5 md:grid-cols-2">
          {offers.map((v) => (
            <li key={v.youtubeId}>
              <h2 className="mb-3 font-display text-lg font-semibold">
                {t(rec[v.youtubeId] ? "continue" : "next_title")}
              </h2>
              <VideoOffer video={v} watched={rec[v.youtubeId]} compact />
            </li>
          ))}
        </ul>
      )}

      <div role="group" aria-label={t("filter")} className="mt-8 flex flex-wrap gap-2">
        {[null, ...SERIES].map((s) => (
          <button
            key={s ?? "all"}
            type="button"
            aria-pressed={series === s}
            onClick={() => setSeries(s)}
            className={`min-h-11 rounded-full border px-4 text-[15px] font-medium transition ${
              series === s
                ? "border-forest bg-forest text-paper"
                : "border-hairline bg-white hover:border-forest hover:text-forest"
            }`}
          >
            {t(s ? `series_${s}` : "series_all")}
          </button>
        ))}
      </div>

      <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-8 md:grid-cols-4 lg:grid-cols-5">
        {shown.map((v) => (
          <li key={v.youtubeId}>
            <Link href={videoPath(v.youtubeId)} prefetch={false} className="group block">
              <VideoCover video={v} watched={rec[v.youtubeId]} size="large" />
              <span lang="id" className="mt-2.5 block text-pretty text-[15px] font-semibold leading-snug text-ink group-hover:text-forest">
                {v.title}
              </span>
              <span className="mt-1 block text-[13px] text-ink-muted">
                {v.series === "kabar" ? uploadDay(v.published, locale) : seriesName(v)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
