"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { trackPageView } from "@/lib/analytics";
import { type EntrySource, readEntrySource } from "@/lib/entry-source";

// Module-level, so a remount of the layout (a locale switch) does not send the
// visit's source a second time: document.referrer keeps its first value for the
// whole page lifetime, and only the visit's first page should carry it.
let entrySent = false;

/**
 * Fires one `trackPageView` server action per client-route change.
 *
 * Mount this once near the root of the locale layout. The `useRef` guard
 * prevents double-firing under React strict mode and during the initial
 * hydration when the same effect runs twice. Each distinct `pathname`
 * counts once per mount lifecycle.
 *
 * The first page of a visit also sends where the visit came from (the other
 * site's host and the link's utm_* tags; see lib/entry-source.ts).
 */
export function PageTracker({ locale }: { locale: string }) {
  const pathname = usePathname();
  const lastTracked = useRef<string | null>(null);

  useEffect(() => {
    if (lastTracked.current === pathname) return;
    lastTracked.current = pathname;
    // Strip locale prefix so the path is consistent across `id`/`en` for
    // aggregation. `/en/radar/x` → `/radar/x`.
    const normalized =
      pathname.replace(/^\/(en|id)(?=\/|$)/, "") || "/";
    let entry: EntrySource | null = null;
    if (!entrySent) {
      entrySent = true;
      entry = readEntrySource(document.referrer, window.location.href);
    }
    // Fire-and-forget — page views are nice-to-have, never block UX.
    // The .catch swallows transient fetch failures (HMR mid-flight,
    // server restart, navigation race) so they don't surface as
    // unhandledRejection in the browser console.
    trackPageView({ path: normalized, locale, entry }).catch((err) => {
      if (process.env.NODE_ENV !== "production") {
        console.debug("[page-tracker] silent failure:", err);
      }
    });
  }, [pathname, locale]);

  return null;
}
