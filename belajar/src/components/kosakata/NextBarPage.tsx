"use client";

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";

/**
 * The bar of the next step (operator 2026-11-04: "current design we need to scroll down, better to use
 * sticky button so it always appear in the bottom of the screen"), as the lesson's controls bar: stuck to
 * the bottom of the screen while the page runs on below it, at its own place at the page's end, so nothing
 * stays under it for good. It is the foot of the paper.
 *
 * 2.4.11, as html's scroll-padding-top does for the sticky header: what is focused or scrolled to stays
 * above the bar. Measured, because the bar's height follows the text size and whether its buttons fit side
 * by side. A layout effect, so it holds before PathTest's verdict scrolls itself into view in the same commit.
 */
function NextBar({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const root = document.documentElement;
    const fit = () => root.style.setProperty("scroll-padding-bottom", `${bar.getBoundingClientRect().height + 16}px`);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty("scroll-padding-bottom");
    };
  }, []);
  return (
    <div
      ref={ref}
      data-next-bar=""
      className="sticky bottom-0 z-20 bg-white/95 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-12px_28px_-14px_rgb(2_8_40/0.3)] backdrop-blur-sm sm:rounded-b-2xl sm:px-7 low:pt-2 low:pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      {children}
    </div>
  );
}

/**
 * A page of the learning path: its head in the sky, then white paper with a card or a question on it and the bar
 * at its foot, as in the guided lesson (LessonStage.tsx). While it is open the lower edge of the screen is the
 * bar's (`data-lower-edge`, frame.css), and the site's header is the way out. The bar is a direct child of the
 * paper because a sticky element cannot leave its parent. On a phone the page is at least a screen tall and the
 * paper goes from edge to edge, so the bar stands at the same place from card to card, whatever each card's
 * height. svh, not dvh: the page does not change height as the browser's toolbar slides away.
 */
export function NextBarPage({ head, bar, children, ...attributes }: { head: ReactNode; bar: ReactNode } & ComponentProps<"div">) {
  return (
    <div {...attributes} data-lower-edge="" className="flex min-h-svh flex-col sm:min-h-0">
      {head}
      <div className="mt-4 stage-card flex flex-1 flex-col max-sm:rounded-b-none sm:mx-auto sm:w-[min(var(--kolom),100%-2*var(--m))]">
        <div className="flex-1 px-4 pt-4 pb-6 sm:px-7 sm:pt-6">{children}</div>
        {bar ? <NextBar>{bar}</NextBar> : null}
      </div>
    </div>
  );
}
