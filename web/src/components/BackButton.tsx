"use client";

import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";

import { usePathname, useRouter } from "@/i18n/navigation";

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
 * On a phone or tablet it goes out of the way while the reader scrolls down (it lay on the links
 * underneath) and comes back on the way up.
 *
 * `usePathname()` from next-intl returns the path WITHOUT the locale
 * prefix, so the checks compare against unprefixed paths.
 *
 * Direct-entry fallback: when there's no prior history entry in this tab
 * (e.g. the page was opened from a shared link in a fresh tab), going
 * "back" would leave the site — so we route home instead.
 */
const OWN_BACK_LINK = /^\/(login(\/reset)?|media\/video(\/.+)?|d\/[^/]+\/.+|m\/[^/]+)$/;

export function BackButton({ label }: { label: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (Math.abs(y - last) < 8) return;
      setAway(y > last && y > 80);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (pathname === "/" || OWN_BACK_LINK.test(pathname)) return null;

  const onClick = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/");
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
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
