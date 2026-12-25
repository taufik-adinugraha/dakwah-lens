"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { ATLAS_URL } from "@/lib/atlas";
import { YEAR_MAX, YEAR_MIN, YEAR_START, type GlobeData, type GlobeEvent, type GlobeHandle } from "./globe/globe";

type Labels = {
  /** what the still picture shows, for a screen reader */
  picture: string;
  play: string;
  pause: string;
  year: string;
};

/**
 * The hero's globe with its strip of years. The still picture (the globe in 1240) is in the
 * page from the first byte, so the hero is complete before any script runs and stays that way
 * without WebGL, without JavaScript and on a data-saving connection. The moving globe (about
 * 6 KB of script, 37 KB of history and one picture of the Earth) comes after the page is idle
 * and fades in on top.
 */
export function AtlasGlobe({
  labels,
  text,
  actions,
}: {
  labels: Labels;
  text: ReactNode;
  actions: ReactNode;
}) {
  const stage = useRef<HTMLDivElement | null>(null);
  const strip = useRef<HTMLCanvasElement | null>(null);
  const globe = useRef<GlobeHandle | null>(null);
  const [year, setYear] = useState(YEAR_START);
  const [event, setEvent] = useState<GlobeEvent | null>(null);
  const [playing, setPlaying] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let gone = false;
    const start = async () => {
      const [m, data] = await Promise.all([
        import("./globe/globe"),
        fetch("/atlas-globe/dunia.json").then((r) => (r.ok ? (r.json() as Promise<GlobeData>) : Promise.reject(new Error(String(r.status))))),
      ]);
      if (gone || !stage.current) return;
      globe.current = m.mountGlobe({
        stage: stage.current,
        strip: strip.current,
        data,
        earthUrl: `/atlas-globe/bumi-${window.innerWidth < 760 ? 2048 : 3072}.webp`,
        calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onYear: setYear,
        onEvent: setEvent,
        onPlaying: setPlaying,
        onPick: (id) => window.location.assign(`${ATLAS_URL}#${id}`),
        onReady: () => setLive(true),
      });
    };
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving) return;
    const go = () => void start().catch(() => {});
    const idle = typeof window.requestIdleCallback === "function";
    const id = idle ? window.requestIdleCallback(go, { timeout: 1500 }) : window.setTimeout(go, 300);
    return () => {
      gone = true;
      if (idle) window.cancelIdleCallback(id);
      else window.clearTimeout(id);
      globe.current?.destroy();
      globe.current = null;
    };
  }, []);

  return (
    <div className="grid grid-cols-1 gap-x-10 px-4 pt-6 pb-8 sm:pt-10 sm:pr-6 sm:pl-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))] lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:grid-rows-[1fr_auto_auto_1fr_auto] lg:pt-4 lg:pb-6">
      <div className="lg:col-start-1 lg:row-start-2">{text}</div>

      <div className="relative mt-4 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:mt-0">
        {/* Square, and always whole on the screen (owner 2026-12-25 on the atlas: "now it's cut
            both horizontal and vertical"): as wide as the column, never taller than what the
            header and the strip leave. pan-y keeps the page's scroll under a thumb. */}
        <div
          ref={stage}
          className="relative mx-auto aspect-square w-full max-w-[min(100%,calc(100svh-28rem))] touch-pan-y select-none max-sm:max-w-[min(100%,calc(100svh-24rem))] max-lg:min-w-[min(100%,18rem)] lg:max-w-[min(100%,calc(100svh-12.5rem))]"
        >
          <picture>
            <source media="(max-width: 759px)" srcSet="/atlas-globe/awal-700.webp" />
            <img
              src="/atlas-globe/awal-1240.webp"
              alt={labels.picture}
              width={1240}
              height={1240}
              fetchPriority="high"
              draggable={false}
              className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${live ? "opacity-0" : ""}`}
            />
          </picture>
        </div>
      </div>

      <div
        className={`mt-3 grid grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 transition-opacity duration-500 lg:col-span-2 lg:row-start-5 lg:mt-2 lg:grid-cols-[auto_auto_minmax(0,17rem)_minmax(0,1fr)] lg:gap-x-4 ${live ? "" : "pointer-events-none opacity-0"}`}
      >
        <button
          type="button"
          onClick={() => globe.current?.play(!playing)}
          aria-label={playing ? labels.pause : labels.play}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-forest text-paper transition hover:bg-forest-hover"
        >
          {playing ? <Pause aria-hidden className="h-5 w-5 fill-current" strokeWidth={0} /> : <Play aria-hidden className="h-5 w-5 translate-x-px fill-current" strokeWidth={0} />}
        </button>
        <span className="min-w-[2.35em] font-display text-4xl font-semibold leading-none tabular-nums tracking-tight text-ink lining-nums">
          {year}
        </span>
        <span
          className={`truncate text-[15px] font-semibold leading-snug transition-opacity duration-300 ${event ? "" : "opacity-0"} ${event && !event[1] ? "text-[#a4472c]" : "text-[#85590b]"}`}
        >
          {event?.[2] ?? "\u00a0"}
        </span>
        <div className="relative col-span-3 h-14 rounded-md focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-forest lg:col-span-1">
          <canvas ref={strip} aria-hidden className="absolute inset-0 h-full w-full" />
          <input
            type="range"
            min={YEAR_MIN}
            max={YEAR_MAX}
            step={1}
            value={year}
            aria-label={labels.year}
            onChange={(e) => globe.current?.setYear(Number(e.target.value))}
            className="absolute inset-0 m-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
          />
        </div>
      </div>

      <div className="mt-5 lg:col-start-1 lg:row-start-3 lg:mt-7">{actions}</div>
    </div>
  );
}
