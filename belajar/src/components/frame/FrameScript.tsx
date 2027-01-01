"use client";

import { useEffect } from "react";

import { usePathname } from "@/i18n/navigation";

/**
 * Starts the sky behind the page (./frame.js). Its code comes after the page is there, so a lesson can be
 * read and played without waiting for it; until then, and without scripts, the sky is css (frame.css).
 * The frame stays while one goes from page to page, so a new page is only measured again.
 */
export function FrameScript() {
  const pathname = usePathname();
  useEffect(() => {
    let gone = false;
    let stop: (() => void) | undefined;
    void import("./frame").then(({ startFrame }) => {
      if (!gone) stop = startFrame(document.getElementById("panggung")!);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  useEffect(() => {
    document.dispatchEvent(new Event("halaman"));
  }, [pathname]);
  return null;
}
