import { ENGLISH_ON } from "@/i18n/routing";

/**
 * Which visits may be answered with a page that is kept ready (app/api/ready-page).
 *
 * Every page under `[locale]` is drawn anew for each visit, because the layout reads the session
 * and the flash message from the cookies; `export const revalidate` does nothing here. Drawing a
 * page costs 65 to 225 ms of the one processor core the server has, the database part of it only
 * 1 to 29 ms (28 Dec 2026), so keeping the data would hardly help: the page itself is kept.
 *
 * Nothing personal can get into a kept page, for two separate reasons:
 *   - it is drawn from a request without a single cookie, so it has no session, no flash message
 *     and no visitor in it, whoever asked first;
 *   - somebody who is signed in, or has a flash message waiting, never gets one (`PERSONAL`).
 *
 * This file is what `src/proxy.ts` asks; it reads nothing and keeps nothing itself.
 */

/** Marks the request with which the server draws the page for itself; it must not be answered from
 *  the same store. Sent by anybody else it only means: draw this page as before. */
export const DRAW_HEADER = "x-draw-page";

/** Auth.js's session (any name and any part of it) and the flash message (lib/flash.ts). */
const PERSONAL = /session-token|^dl_flash$/;

/** Tags that other sites add to a shared link. The browser reads them (PageTracker), no page does. */
const TRACKING = /^(utm_[a-z_]+|fbclid|gclid|igsh|igshid|ttclid|mibextid)$/;

/**
 * The public pages, without the language. Left out on purpose: `/m/<briefing>` (its comment form
 * carries a key made for each visit, and people want to see their comment), `/login`, `/auth`,
 * `/dashboard`, `/saved` and `/admin`. A new page is drawn for each visit until it is added here.
 */
const PAGES: RegExp[] = [
  /^$/,
  /^\/(briefings|khutbah-kultum|media|media\/video|flyers\/public|discussions|cari|kitab|doa|radar)$/,
  /^\/(about|how-it-works|transparency|contact|privacy|terms)$/,
  /^\/briefings\/[a-z0-9-]+$/,
  /^\/d\/[a-z0-9-]+(\/[a-z0-9-]+)?$/,
  /^\/doa\/[a-z0-9-]+$/,
  /^\/groups\/[a-z0-9-]+$/,
  /^\/radar\/[a-z]+$/,
  /^\/media\/video\/[A-Za-z0-9_-]{11}$/,
];
const LOCALE = ENGLISH_ON ? /^\/(?:id|en)(?=\/|$)/ : /^\/id(?=\/|$)/;

export function isReadyPage(path: string): boolean {
  return LOCALE.test(path) && PAGES.some((page) => page.test(path.replace(LOCALE, "")));
}

type Visit = {
  method: string;
  headers: { get(name: string): string | null };
  cookies: { getAll(): Array<{ name: string }> };
  nextUrl: { pathname: string; searchParams: URLSearchParams };
};

/** The address of the page to hand over ready, or null when this visit gets a page of its own. */
export function readyPagePath(visit: Visit): string | null {
  if (process.env.READY_PAGES === "off") return null;
  if (visit.method !== "GET" || visit.headers.get(DRAW_HEADER)) return null;
  // Only a browser that opens a page. A click inside the site asks for a part of the page (RSC),
  // and Next hides the headers that say so from the proxy; those requests accept anything.
  if (!visit.headers.get("accept")?.includes("text/html")) return null;
  const dest = visit.headers.get("sec-fetch-dest");
  if (dest && dest !== "document") return null;
  if (visit.cookies.getAll().some(({ name }) => PERSONAL.test(name))) return null;
  for (const key of visit.nextUrl.searchParams.keys()) if (!TRACKING.test(key)) return null;
  const { pathname } = visit.nextUrl;
  return isReadyPage(pathname) ? pathname : null;
}
