"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { headScript } from "../light";
import { pageLook } from "../pages";

/**
 * <html> of the sky pages, with everything css and engine want to know from the first moment: the page,
 * its colour and its kind of sky (pages.ts). The light starts as the day's, which is also what a reader
 * without scripts keeps; the head script puts the light of the hour there before anything is drawn.
 */
export function SkyHtml({ lang, fonts, children }: { lang: string; fonts: string; children: ReactNode }) {
  const look = pageLook(usePathname());
  return (
    <html
      lang={lang}
      className={fonts}
      data-lapang=""
      data-ruang={look.sky === "ruang" ? "" : undefined}
      data-bilah={look.sky === "bilah" ? "" : undefined}
      data-halaman={look.name}
      data-bagian={look.part}
      data-baca={look.reading}
      data-cahaya="siang"
      // Script and engine write on it: the light, the classes `hidup`, `siap`, `turun` …
      suppressHydrationWarning
    >
      {/* eslint-disable-next-line @next/next/no-head-element -- this is the <head> of a root layout */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript() }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
