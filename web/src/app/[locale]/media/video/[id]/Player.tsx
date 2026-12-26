"use client";

import { ArrowRight, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { VideoCover } from "@/components/VideoCover";
import { Link } from "@/i18n/navigation";
import {
  CAPTIONS_OFF,
  ENDED,
  LISTENING,
  PAUSED,
  PLAYER_ORIGIN,
  PLAYING,
  playerNews,
  playerUrl,
} from "@/lib/player-messages";
import { changeVideoRecord } from "@/lib/use-stored";
import { track } from "@/lib/track";
import { coverUrl, type VideoCard, videoPath } from "@/lib/video";
import { clock, watchedTo } from "@/lib/video-record";

/** How far apart two saves are while the video plays, in seconds of the video. */
const SAVE_EVERY = 5;

const BIG_BUTTON =
  "inline-flex min-h-11 items-center gap-2 rounded-3xl bg-paper px-5 py-2 text-[15px] font-semibold leading-snug text-forest transition hover:bg-white";

/**
 * The cover, then YouTube's player, then the next video. Nothing but the cover comes from YouTube
 * until the visitor presses play, and nothing starts by itself when the video ends.
 */
export function Player({ video, from, next }: { video: VideoCard; from: number; next?: VideoCard }) {
  const t = useTranslations("MediaVideo");
  const [phase, setPhase] = useState<"cover" | "player" | "ended">("cover");
  const [start, setStart] = useState(0);
  const wide = video.shape === "wide";

  const play = (at: number) => {
    setStart(at);
    setPhase("player");
  };

  return (
    <div
      className={`relative overflow-hidden max-md:-mx-4 max-md:sm:-mx-6 md:rounded-2xl ${
        phase === "player" || wide ? "bg-ink" : ""
      } ${
        wide
          ? "aspect-video"
          : // On a phone the title below stays in sight; from md the box is the video's own shape.
            "h-[clamp(20rem,calc(100svh-65px-11rem),177.78vw)] md:aspect-[9/16] md:h-[clamp(22rem,calc(100svh-9rem),46rem)]"
      }`}
    >
      {phase === "player" ? (
        <Frame video={video} start={start} onEnd={() => setPhase("ended")} />
      ) : phase === "ended" ? (
        <End next={next} onReplay={() => play(0)} />
      ) : (
        <button
          type="button"
          onClick={() => play(from)}
          className="group absolute inset-0 grid place-items-center active:transform-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own copy of the cover */}
          <img
            src={coverUrl(video, "large")}
            alt=""
            fetchPriority="high"
            className={`absolute inset-0 h-full w-full ${wide ? "object-contain" : "scale-[1.02] object-cover"}`}
          />
          <span className="relative flex flex-col items-center gap-3">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-paper text-forest shadow-[0_8px_30px_rgb(0_0_0/0.35)] outline-accent-500 transition group-hover:scale-105 group-focus-visible:outline-4 group-focus-visible:outline-offset-4 motion-reduce:transition-none">
              <Play aria-hidden className="ml-1 h-8 w-8 fill-current" />
            </span>
            {from > 0 ? (
              <span className="rounded-full bg-paper px-4 py-1.5 text-[15px] font-semibold text-forest shadow-[0_4px_16px_rgb(0_0_0/0.3)]">
                {t("resume", { time: clock(from) })}
              </span>
            ) : (
              <span className="sr-only">{t("play")}</span>
            )}
          </span>
        </button>
      )}
    </div>
  );
}

/** YouTube's player, and the ear for what it tells: the record is written here. */
function Frame({ video, start, onEnd }: { video: VideoCard; start: number; onEnd: () => void }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const ended = useRef(onEnd);
  useEffect(() => {
    ended.current = onEnd;
  });

  useEffect(() => {
    const player = frame.current;
    if (!player) return;
    player.focus({ preventScroll: true }); // the button that was pressed is gone

    let second = start;
    let length = 0;
    let saved = start;
    let counted = false;
    let captions = video.shape !== "wide"; // only the vertical videos always carry their words in the picture
    const save = (done = false) => {
      if (second === saved && !done) return;
      saved = second;
      changeVideoRecord((rec) => watchedTo(rec, video.youtubeId, { second, length, ended: done }, Date.now()));
    };

    let hello: ReturnType<typeof setInterval> | undefined;
    const greet = () => {
      clearInterval(hello);
      let left = 40; // ten seconds; a player that never answers still plays
      hello = setInterval(() => {
        if (left-- === 0) clearInterval(hello);
        player.contentWindow?.postMessage(LISTENING, PLAYER_ORIGIN);
      }, 250);
    };
    const hear = (e: MessageEvent) => {
      const news = playerNews(e, player.contentWindow);
      if (!news) return;
      clearInterval(hello);
      if (news.length) length = news.length;
      if (news.second !== undefined) second = news.second;
      if (!counted && news.state === PLAYING) {
        counted = true;
        track("video_play", video.youtubeId);
      }
      if (captions && news.state === PLAYING) {
        captions = false;
        player.contentWindow?.postMessage(CAPTIONS_OFF, PLAYER_ORIGIN);
      }
      if (news.state === ENDED) {
        save(true);
        track("video_end", video.youtubeId);
        ended.current();
      } else if (news.state === PAUSED || Math.abs(second - saved) >= SAVE_EVERY) {
        save();
      }
    };
    const leave = () => save();

    player.addEventListener("load", greet);
    window.addEventListener("message", hear);
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", leave);
    return () => {
      clearInterval(hello);
      player.removeEventListener("load", greet);
      window.removeEventListener("message", hear);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", leave);
      save();
    };
  }, [video.youtubeId, video.shape, start]);

  return (
    <iframe
      ref={frame}
      src={playerUrl(video.youtubeId, start, window.location.origin)}
      title={video.title}
      allow="autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      className="absolute inset-0 h-full w-full border-0"
    />
  );
}

/** What stands in the player's place when the video is over. It has to fit whole, so the cover takes the
 *  height the words and buttons leave (17rem), and goes when that is too little. */
function End({ next, onReplay }: { next?: VideoCard; onReplay: () => void }) {
  const t = useTranslations("MediaVideo");
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.focus({ preventScroll: true }), []); // the player that had it is gone
  return (
    <div
      ref={box}
      tabIndex={-1}
      className="absolute inset-0 flex flex-col items-center justify-center-safe gap-4 overflow-y-auto bg-forest p-5 text-center text-paper outline-none [container-type:size]"
    >
      {next ? (
        <>
          <p className="text-[15px] font-medium text-[#cfe6d8]">{t("next_title")}</p>
          <Link href={videoPath(next.youtubeId)} prefetch={false} className="group flex flex-col items-center gap-4">
            <span className="block w-[min(11rem,calc((100cqh-17rem)*5/9))] rounded-xl ring-1 ring-paper/30 [@container(max-height:26rem)]:hidden">
              <VideoCover video={next} size="large" />
            </span>
            <span lang="id" className="max-w-[17em] text-balance font-display text-xl font-semibold leading-tight">
              {next.title}
            </span>
            <span className={BIG_BUTTON}>
              {t("watch")}
              <ArrowRight aria-hidden className="h-4 w-4" />
            </span>
          </Link>
        </>
      ) : (
        <p className="max-w-[20em] text-balance font-display text-xl font-semibold leading-snug">{t("next_none")}</p>
      )}
      <button
        type="button"
        onClick={onReplay}
        className="min-h-11 px-3 text-[15px] font-semibold text-[#cfe6d8] underline-offset-4 hover:underline"
      >
        {t("replay")}
      </button>
    </div>
  );
}
