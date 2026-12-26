"use client";

import { ArrowRight, Check, ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { SiteLink } from "@/components/SiteLink";
import { useSeriesName, VideoCover, VideoOffer } from "@/components/VideoCover";
import { Link } from "@/i18n/navigation";
import { ATLAS_URL } from "@/lib/atlas";
import { halfWatched, nextVideos } from "@/lib/next-video";
import { changeVideoRecord, useVideoRecord } from "@/lib/use-stored";
import { uploadDay, type VideoCard, videoPath, watchUrl } from "@/lib/video";
import { marked, resumeAt, unmarked } from "@/lib/video-record";
import { Player } from "./Player";

const ACTION =
  "inline-flex min-h-11 items-center gap-2 rounded-3xl border border-hairline bg-white px-5 py-2 text-[15px] font-semibold leading-snug transition hover:border-forest hover:text-forest";

/** One video: the player, what it is about, and the next one by the rule of lib/next-video.ts. */
export function VideoWatch({ video, blurb, videos }: { video: VideoCard; blurb: string; videos: VideoCard[] }) {
  const t = useTranslations("MediaVideo");
  const locale = useLocale();
  const seriesName = useSeriesName();
  const rec = useVideoRecord();

  const id = video.youtubeId;
  const watched = rec[id];
  const next = nextVideos(videos, rec, { current: id });
  // Nothing new left: what is half watched is offered instead, as something to go on with.
  const half = next.length > 0 ? [] : halfWatched(videos, rec).filter((v) => v.youtubeId !== id);
  const [first, ...others] = (next.length > 0 ? next : half).slice(0, 4);

  return (
    <div
      className={`grid gap-x-[clamp(2rem,4vw,4rem)] gap-y-5 ${
        video.shape === "wide" ? "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : "md:grid-cols-[auto_minmax(0,1fr)]"
      }`}
    >
      <Player key={id} video={video} from={resumeAt(watched)} next={first} />

      <div className="min-w-0">
        <p className="text-sm font-medium text-ink-muted">
          <span className="text-forest">{seriesName(video)}</span> · {uploadDay(video.published, locale)}
        </p>
        <h1
          lang="id"
          className="mt-1.5 max-w-[24em] text-balance font-display text-[clamp(1.6rem,3vw,2.4rem)] font-semibold leading-[1.12] tracking-[-0.018em]"
        >
          {video.title}
        </h1>
        <p lang="id" className="mt-3 max-w-[38em] text-pretty leading-[1.65] text-ink-muted sm:text-[17px]">
          {blurb}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {watched?.done && (
            <span className="inline-flex min-h-11 items-center gap-2 pr-1 text-[15px] font-semibold text-forest">
              <Check aria-hidden className="h-5 w-5" />
              {t("watched")}
            </span>
          )}
          <button
            type="button"
            onClick={() => changeVideoRecord((r) => (r[id]?.done ? unmarked(r, id) : marked(r, id, Date.now())))}
            className={ACTION}
          >
            {watched?.done ? (
              t("watched_undo")
            ) : (
              <>
                <Check aria-hidden className="h-4 w-4 shrink-0" />
                {t("watched_mark")}
              </>
            )}
          </button>
          <a href={watchUrl(video)} target="_blank" rel="noopener noreferrer" className={ACTION}>
            {t("watch_on_youtube")}
            <ExternalLink aria-hidden className="h-4 w-4 shrink-0" />
          </a>
          {video.place && (
            <SiteLink href={`${ATLAS_URL}#${video.place.id}`} className={ACTION}>
              {t("atlas_place", { place: video.place.name })}
              <ArrowRight aria-hidden className="h-4 w-4 shrink-0" />
            </SiteLink>
          )}
        </div>

        <section className="mt-8 border-t border-hairline pt-6">
          <h2 className="font-display text-xl font-semibold">{t(half.length > 0 ? "continue" : "next_title")}</h2>
          {first ? (
            <div className="mt-4 grid items-start gap-x-8 gap-y-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
              <VideoOffer video={first} watched={rec[first.youtubeId]} />
              {others.length > 0 && (
                <ul className="grid max-w-md grid-cols-3 gap-3">
                  {others.map((v) => (
                    <li key={v.youtubeId}>
                      <Link href={videoPath(v.youtubeId)} prefetch={false} className="group block">
                        <VideoCover video={v} watched={rec[v.youtubeId]} />
                        <span lang="id" className="mt-2 line-clamp-4 text-[13px] font-medium leading-snug group-hover:text-forest">
                          {v.title}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="mt-2 max-w-[34em] text-pretty text-ink-muted">{t("next_none")}</p>
          )}
        </section>
      </div>
    </div>
  );
}
