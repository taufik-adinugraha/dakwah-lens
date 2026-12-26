"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { linkActivity, pageOf, READ_MAX_S, READ_MIN_S } from "@/lib/activity";
import { track } from "@/lib/track";

/** After this long without a scroll, touch, move or key, nobody is reading any more. */
const IDLE_MS = 90_000;
/** Copying a word or two is not taking the text along. */
const COPY_MIN_CHARS = 20;

/**
 * Counts what visitors do on a page (lib/activity.ts: what exactly, and since when): links pressed,
 * downloads, copied text and reading time. A link says where on the page it stands with
 * `data-zone` on it or around it. Buttons that are not links report themselves with `track()`.
 */
export function ActivityTracker() {
  const pathname = usePathname();

  useEffect(() => {
    // In the capture phase: menus and cards stop the click on its way up.
    const press = (e: MouseEvent) => {
      if (e.type === "auxclick" && e.button !== 1) return;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
      if (!link) return;
      const zone = link.closest<HTMLElement>("[data-zone]")?.dataset.zone ?? null;
      const what = linkActivity({ href: link.href, download: link.hasAttribute("download"), zone }, window.location);
      if (what) track(what.event, what.target);
    };
    document.addEventListener("click", press, true);
    document.addEventListener("auxclick", press, true);
    return () => {
      document.removeEventListener("click", press, true);
      document.removeEventListener("auxclick", press, true);
    };
  }, []);

  useEffect(() => {
    const path = pageOf(pathname);
    let seconds = 0;
    let last = Date.now();
    const alive = () => {
      last = Date.now();
    };
    const clock = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - last < IDLE_MS) seconds++;
    }, 1000);
    const send = () => {
      if (seconds < READ_MIN_S) return;
      track("read", null, { path, seconds: Math.min(seconds, READ_MAX_S) });
      seconds = 0;
    };
    const hidden = () => document.visibilityState === "hidden" && send();
    let copied = false;
    const copy = () => {
      if (copied || (document.getSelection()?.toString().length ?? 0) < COPY_MIN_CHARS) return;
      copied = true; // once a page; never what was copied
      track("copy", "selection", { path });
    };
    const signs = ["scroll", "pointerdown", "pointermove", "keydown"] as const;
    for (const s of signs) window.addEventListener(s, alive, { passive: true, capture: true });
    document.addEventListener("visibilitychange", hidden);
    document.addEventListener("copy", copy);
    return () => {
      clearInterval(clock);
      for (const s of signs) window.removeEventListener(s, alive, { capture: true });
      document.removeEventListener("visibilitychange", hidden);
      document.removeEventListener("copy", copy);
      send();
    };
  }, [pathname]);

  return null;
}
