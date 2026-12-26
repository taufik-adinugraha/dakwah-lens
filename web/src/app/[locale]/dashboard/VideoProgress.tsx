"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { VideoCover, VideoOffer } from "@/components/VideoCover";
import { Link } from "@/i18n/navigation";
import { halfWatched, nextVideos, watchedVideos } from "@/lib/next-video";
import type { AtlasVisit } from "@/lib/progress";
import { changeVideoRecord, useVideoRecord } from "@/lib/use-stored";
import { type VideoCard, videoPath } from "@/lib/video";
import { clock, resumeAt } from "@/lib/video-record";

/** The latest watched videos shown as covers. */
const LATEST = 6;

const QUIET = "min-h-11 text-sm font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline";

/** The videos this browser has watched: how many, the one to go on with, the next one, the latest. */
export function VideoProgress({ videos, visits }: { videos: VideoCard[]; visits: AtlasVisit[] }) {
  const t = useTranslations("Progress");
  const tVideo = useTranslations("MediaVideo");
  const rec = useVideoRecord();
  const [asking, setAsking] = useState(false);
  const section = useRef<HTMLElement>(null);

  /** The question goes, and the focus with it: it lands on the section, which is in sight again. */
  const answer = (clear: boolean) => {
    if (clear) changeVideoRecord(null);
    setAsking(false);
    section.current?.focus({ preventScroll: !clear });
  };

  const watched = watchedVideos(videos, rec);
  const done = watched.filter((v) => rec[v.youtubeId].done).length;
  const goOn = halfWatched(videos, rec)[0];
  const next = nextVideos(videos, rec, { visits })[0];
  const offers = [goOn, next].filter((v) => v !== undefined);
  const latest = watched.filter((v) => v !== goOn).slice(0, LATEST);

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-labelledby="video-title"
      className="mt-5 scroll-mt-24 rounded-2xl border border-hairline bg-white p-5 outline-none sm:p-8"
    >
      {/* A single offer stands beside the heading; two of them stand side by side under it. */}
      <div className={`grid gap-x-10 gap-y-6 ${offers.length === 1 ? "md:grid-cols-2" : ""}`}>
        <div className="flex flex-wrap items-end content-start justify-between gap-x-6">
          <div>
            <h2 id="video-title" className="font-display text-xl font-semibold">
              {t("video_title")}
            </h2>
            <p className="mt-1 text-pretty text-ink-muted">
              {watched.length === 0
                ? t("video_empty")
                : t.rich("video_count", {
                    count: done,
                    total: videos.length,
                    big: (chunks) => (
                      <span className="mr-1 font-display text-[2.75rem] font-semibold leading-tight tracking-[-0.02em] text-forest tabular-nums">
                        {chunks}
                      </span>
                    ),
                  })}
            </p>
            {offers.length === 0 && <p className="mt-2 text-pretty font-semibold text-forest">{t("video_all_done")}</p>}
          </div>
          <Link
            href="/media/video"
            className="group inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-forest hover:text-forest-hover"
          >
            {tVideo("all_videos")}
            <ArrowRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
        {offers.length > 0 && (
          <ul className={`grid gap-x-10 gap-y-7 ${offers.length > 1 ? "md:grid-cols-2" : ""}`}>
            {offers.map((v) => (
              <li key={v.youtubeId}>
                <h3 className="mb-3 font-semibold">{tVideo(v === goOn ? "continue" : "next_title")}</h3>
                <VideoOffer video={v} watched={rec[v.youtubeId]} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {latest.length > 0 && (
        <>
          <h3 className="mb-3 mt-8 font-semibold">{t("video_latest")}</h3>
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6 sm:gap-4">
            {latest.map((v, i) => {
              const from = resumeAt(rec[v.youtubeId]);
              return (
                <li key={v.youtubeId} className={i > 2 ? "max-sm:hidden" : ""}>
                  <Link href={videoPath(v.youtubeId)} prefetch={false} className="group block">
                    <VideoCover video={v} watched={from ? rec[v.youtubeId] : undefined} />
                    <span lang="id" className="mt-2 line-clamp-3 text-[13px] font-medium leading-snug group-hover:text-forest">
                      {v.title}
                    </span>
                    {from > 0 && (
                      <span className="mt-1 block text-[13px] font-semibold text-forest">
                        {tVideo("resume", { time: clock(from) })}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {watched.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1">
          {asking ? (
            <>
              <p className="mr-3 text-sm text-ink">{t("video_clear_ask")}</p>
              <button
                type="button"
                onClick={() => answer(true)}
                className="-ml-3 min-h-11 px-3 text-sm font-semibold text-forest underline underline-offset-4 hover:text-forest-hover"
              >
                {t("video_clear_yes")}
              </button>
              <button type="button" autoFocus onClick={() => answer(false)} className={`${QUIET} px-3`}>
                {t("video_clear_no")}
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className={QUIET}>
              {t("video_clear")}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
