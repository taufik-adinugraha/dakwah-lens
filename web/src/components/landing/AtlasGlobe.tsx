"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { ATLAS_URL } from "@/lib/atlas";
import { YEAR_START, type GlobeData, type GlobeHandle } from "./globe/globe";

type Labels = {
  /** what the still picture shows, for a screen reader */
  picture: string;
  play: string;
  pause: string;
  /** what stands after the running year ("M"), so that a first-time visitor reads the number as a year */
  era: string;
};

/**
 * The first screen's globe with its running year. The still picture (the globe in 1240) is in the
 * page from the first byte, so the screen is complete before any script runs and stays that way
 * without WebGL, without JavaScript and on a data-saving connection. The moving globe (about
 * 6 KB of script, 37 KB of history and one picture of the Earth) comes after the page is idle
 * and fades in on top.
 *
 * It is as large as the space it is given, wide or high (container units), and always whole
 * (owner 2026-12-25 on the atlas: "now it's cut both horizontal and vertical"). `children` sits
 * in the same box, for a link next to the globe.
 */
export function AtlasGlobe({ labels, children }: { labels: Labels; children?: ReactNode }) {
  const stage = useRef<HTMLDivElement | null>(null);
  const globe = useRef<GlobeHandle | null>(null);
  const [year, setYear] = useState(YEAR_START);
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
        data,
        earthUrl: `/atlas-globe/bumi-${window.innerWidth < 760 ? 2048 : 3072}.webp`,
        calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onYear: setYear,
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
    <div className="grid min-h-0 place-items-center py-1 [container-type:size] lg:py-3.5">
      <div className="relative">
        {/* On a phone 7rem of the width stays free for what stands left and right of the globe.
            pan-y keeps the page's scroll under a thumb. */}
        <div
          ref={stage}
          className="relative aspect-square w-[min(calc(100cqw-7rem),calc(100cqh-0.5rem))] touch-pan-y select-none lg:w-[min(100cqw,calc(100cqh-1.25rem))]"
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
        <div
          className={`absolute bottom-1 -left-[3.875rem] flex flex-col items-start gap-1.5 transition-opacity duration-500 lg:bottom-0 lg:-left-[2.125rem] lg:flex-row lg:items-center lg:gap-3 ${live ? "" : "invisible opacity-0"}`}
        >
          <button
            type="button"
            onClick={() => globe.current?.play(!playing)}
            aria-label={playing ? labels.pause : labels.play}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-forest text-paper transition hover:bg-forest-hover"
          >
            {playing ? <Pause aria-hidden className="h-5 w-5 fill-current" strokeWidth={0} /> : <Play aria-hidden className="h-5 w-5 translate-x-px fill-current" strokeWidth={0} />}
          </button>
          <span className="font-display text-2xl font-semibold whitespace-nowrap leading-none tracking-tight text-ink tabular-nums lining-nums lg:text-[2rem]">
            {year}
            <span className="ml-1 text-sm font-medium tracking-normal text-ink-muted lg:ml-1.5 lg:text-lg">{labels.era}</span>
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}
