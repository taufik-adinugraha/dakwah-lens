"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";

import { usePathname, useRouter } from "@/i18n/navigation";
import { backStaysHere } from "@/lib/step-back";

/**
 * Dynamic "back" control — a FLOATING fixed pill at the top-left, just
 * below the sticky header (conventional "back" placement). The
 * BackToTop button floats at the bottom-right, so the two never collide.
 *
 * It mirrors the browser's own back button — `router.back()` returns the
 * user to whatever page they actually came from, so the destination is
 * dynamic rather than a hard-coded parent route.
 *
 * Hidden on routes where "back" makes no sense:
 *   - the locale home page (`/`) — there's nothing before it in-app
 *   - pages with a back link of their own at the top (OWN_BACK_LINK): on a
 *     phone this button lay right on it
 *
 * The reading pages (a khutbah, a kultum, a student article) carry `PageBack` at
 * their top; there this button appears only once that one is scrolled away.
 *
 * On a phone or tablet it goes out of the way while the reader scrolls down (it lay on the links
 * underneath) and comes back on the way up.
 *
 * `usePathname()` from next-intl returns the path WITHOUT the locale
 * prefix, so the checks compare against unprefixed paths.
 *
 * Direct-entry fallback: when the step before was not on this site
 * (a shared link, Google, WhatsApp), going "back" would leave the site — so we route home instead, and from a
 * reading page to the briefings.
 */
const OWN_BACK_LINK = /^\/(login(\/reset)?|media\/video(\/.+)?)$/;
const READING_PAGE = /^\/(d\/[^/]+\/.+|m\/[^/]+)$/;

function useGoBack() {
  const pathname = usePathname();
  const router = useRouter();
  return () => {
    if (backStaysHere(window)) router.back();
    else router.push(READING_PAGE.test(pathname) ? "/briefings" : "/");
  };
}

/** The back button at the top of a reading page, in the page itself. */
export function PageBack({ label }: { label: string }) {
  const goBack = useGoBack();
  return (
    <button
      type="button"
      onClick={goBack}
      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/95 py-2 pl-4 pr-5 text-sm font-semibold text-ink shadow-sm transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      {label}
    </button>
  );
}

export function BackButton({ label }: { label: string }) {
  const pathname = usePathname();
  const goBack = useGoBack();
  const [away, setAway] = useState(false);
  const [atTop, setAtTop] = useState(true);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setAtTop(y < 200);
      if (Math.abs(y - last) < 8) return;
      setAway(y > last && y > 80);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname === "/" || OWN_BACK_LINK.test(pathname)) return null;
  if (atTop && READING_PAGE.test(pathname)) return null;

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label={label}
      title={label}
      className={`fixed left-4 top-20 z-40 inline-flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white shadow-lg shadow-ink/25 transition hover:bg-forest sm:left-6 ${
        away ? "max-lg:pointer-events-none max-lg:opacity-0" : ""
      }`}
    >
      <ArrowLeft className="h-4 w-4" />
    </button>
  );
}
