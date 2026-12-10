"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { trackPageView } from "@/lib/analytics";
import { arrivalToSend } from "@/lib/page-view-arrival";

/**
 * Whether this document has reported its arrival yet. Module scope, not a ref: it must outlive a remount of
 * the layout (switching /id ↔ /en remounts it), because document.referrer and the first page's utm tags stay
 * the same for the document's whole life, and the arrival is counted once.
 */
let arrivalReported = false;

/**
 * Fires one `trackPageView` server action per client-route change.
 *
 * Mount this once near the root of the locale layout. The `useRef` guard
 * prevents double-firing under React strict mode and during the initial
 * hydration when the same effect runs twice. Each distinct `pathname`
 * counts once per mount lifecycle.
 *
 * The first page of a document also says where the visit came from
 * (operator 2026-12-11): the referrer (origin + path, no query) and the
 * address's utm_* tags, when it is an arrival (another site, no referrer,
 * Belajar, or a tagged address; not a reload, Back, or a link from another
 * page of the main site). The server keeps the host, never the address.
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
    let arrival = null;
    if (!arrivalReported) {
      arrivalReported = true;
      try {
        const nav = performance.getEntriesByType("navigation")[0] as
          | PerformanceNavigationTiming
          | undefined;
        arrival = arrivalToSend({
          referrer: document.referrer,
          href: window.location.href,
          navigationType: nav?.type,
        });
      } catch {
        arrival = null;
      }
    }
    // Fire-and-forget — page views are nice-to-have, never block UX.
    // The .catch swallows transient fetch failures (HMR mid-flight,
    // server restart, navigation race) so they don't surface as
    // unhandledRejection in the browser console.
    trackPageView({ path: normalized, locale, arrival }).catch((err) => {
      if (process.env.NODE_ENV !== "production") {
        console.debug("[page-tracker] silent failure:", err);
      }
    });
  }, [pathname, locale]);

  return null;
}
