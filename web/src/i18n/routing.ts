import { defineRouting } from "next-intl/routing";

/**
 * Is the site offered in English too? Off for now (owner, 2026-12-26: "temporarily disable language
 * selection in the app, all in bahasa only"). This one line is the whole switch. While it is false:
 *   - the header has no ID | EN buttons (components/LocaleSwitcher.tsx);
 *   - every /en address goes to the same page in Indonesian (englishAway below, used first thing in
 *     src/proxy.ts), with a temporary redirect, so the English addresses come back when it is true;
 *   - no page, sitemap entry or response header names an English version (lib/seo.ts,
 *     app/sitemap.ts, alternateLinks below).
 * The English texts stay in messages/en.json and are kept up to date as before. Belajar has its own
 * switch: BELAJAR_ENGLISH in deploy/belajar/docker-compose.yml. Turn both together.
 */
export const ENGLISH_ON: boolean = false;

export const routing = defineRouting({
  locales: ["id", "en"],
  defaultLocale: "id",
  localePrefix: "always",
  // Always land on `defaultLocale` (Indonesian — primary product
  // locale, per PRD) for unknown paths, regardless of the browser's
  // Accept-Language header. EN is available via the language switcher
  // for users who prefer it (while ENGLISH_ON), but the platform serves an
  // Indonesian Muslim audience first.
  localeDetection: false,
  alternateLinks: ENGLISH_ON,
});

export type Locale = (typeof routing.locales)[number];

/** The Indonesian address of an English one while English is off; null for every other address. */
export function englishAway(pathname: string, on: boolean = ENGLISH_ON): string | null {
  if (on || !/^\/en(?=\/|$)/.test(pathname)) return null;
  return `/id${pathname.slice("/en".length)}`;
}
