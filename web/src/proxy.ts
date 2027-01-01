import createIntlMiddleware from "next-intl/middleware";
import { NextResponse } from "next/server";
import type { NextFetchEvent, NextMiddleware, NextRequest } from "next/server";

import { auth } from "@/auth";
import { englishAway, routing } from "@/i18n/routing";
import { readyPagePath } from "@/lib/ready-page";

const intl = createIntlMiddleware(routing);

const PROTECTED_PREFIXES = ["/admin"];
const ADMINS = ["admin", "superadmin"];

/**
 * Pages that were retired on 2026-12-26 (owner: "retire custom briefings, including custom flyer
 * etc"), with the address that answers now. The registration questions went with them: their
 * answers only steered the custom briefings.
 */
const RETIRED: Array<[string, string]> = [
  ["/briefs", "/briefings"],
  ["/kajian", "/briefings"],
  ["/pustaka-kajian", "/briefings"],
  ["/flyers/new", "/flyers/public"],
  ["/flyers/mine", "/flyers/public"],
  ["/onboarding", "/dashboard"],
];

function stripLocale(pathname: string): string {
  return pathname.replace(/^\/(en|id)(?=\/|$)/, "") || "/";
}

function under(prefix: string, stripped: string): boolean {
  return stripped === prefix || stripped.startsWith(`${prefix}/`);
}

function isProtected(pathname: string): boolean {
  const stripped = stripLocale(pathname);
  return PROTECTED_PREFIXES.some((p) => under(p, stripped));
}

// Back-compat redirects for the 2026-06-05 URL restructure (Scope C
// terminology cleanup). The /insights/* URL tree was split into:
//   /briefings/         ← weekly briefings list (was /insights)
//   /briefings/[id]     ← briefing detail (was /insights/brief/[id])
//   /briefings/[id]/[deliverable]  (was /insights/brief/[id]/[deliverable])
//   /groups/[slug]      ← theme-group landing (was /insights/group/[slug])
//   /radar              ← data dashboard (was /insights/explore)
//   /radar/[platform]   ← per-platform radar (was /insights/[platform])
// Deleted: /insights/category/* (legacy 9-PRD page) — redirects to /radar.
//
// Returns a 308 (permanent) so search engines + bookmarks reflow.
// Preserves query string + locale prefix.
function rewriteLegacyInsightsPath(stripped: string): string | null {
  // Order matters: longest prefix first to avoid partial-match
  // misroutes (e.g. `/insights/explore` must match before `/insights`).
  if (stripped === "/insights" || stripped === "/insights/") return "/briefings";
  if (stripped.startsWith("/insights/brief/")) {
    return "/briefings/" + stripped.slice("/insights/brief/".length);
  }
  if (stripped.startsWith("/insights/group/")) {
    return "/groups/" + stripped.slice("/insights/group/".length);
  }
  if (stripped === "/insights/explore") return "/radar";
  if (stripped.startsWith("/insights/category/")) return "/radar";
  // /insights/[platform] — only mainstream / x / youtube / tiktok /
  // instagram are real platforms; everything else falls through.
  const platMatch = stripped.match(
    /^\/insights\/(mainstream|x|youtube|tiktok|instagram)(\/.*)?$/,
  );
  if (platMatch) {
    return "/radar/" + platMatch[1] + (platMatch[2] ?? "");
  }
  return null;
}

const site = auth((req) => {
  const { pathname, search } = req.nextUrl;

  // English is off for now (i18n/routing.ts): the same page in Indonesian, query and all. Temporary
  // (307), so neither browsers nor search engines forget the English address.
  const indonesian = englishAway(pathname);
  if (indonesian) {
    return NextResponse.redirect(new URL(indonesian + search, req.nextUrl), 307);
  }

  const stripped = stripLocale(pathname);

  // Legacy /insights/* → /briefings or /radar or /groups (Scope C).
  const legacyTarget = rewriteLegacyInsightsPath(stripped);
  if (legacyTarget) {
    // Preserve the locale prefix so /id/insights/* lands at /id/briefings/*.
    const localePrefix = pathname.slice(0, pathname.length - stripped.length);
    const target = new URL(localePrefix + legacyTarget + search, req.nextUrl);
    return NextResponse.redirect(target, 308);
  }

  const retired = RETIRED.find(([from]) => under(from, stripped));
  if (retired) {
    // Without the old query: its filters mean nothing on the new page.
    const localePrefix = pathname.slice(0, pathname.length - stripped.length);
    return NextResponse.redirect(new URL(localePrefix + retired[1], req.nextUrl), 308);
  }

  if (isProtected(pathname) && !req.auth) {
    const loginUrl = new URL("/login", req.nextUrl);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }
  // The pages say no themselves too. Decided here because /dashboard has another root layout: sent there while a page
  // of /admin is already on its way, the browser showed "This page couldn't load".
  if (isProtected(pathname) && !ADMINS.includes(req.auth?.user?.role ?? "")) {
    const localePrefix = pathname.slice(0, pathname.length - stripped.length);
    return NextResponse.redirect(new URL(`${localePrefix}/dashboard?error=forbidden`, req.nextUrl));
  }

  return intl(req as NextRequest);
}) as unknown as NextMiddleware;

/**
 * A public page for somebody who is not signed in is handed over ready (lib/ready-page.ts). This is
 * decided before `auth()`: that gives the request the site's public address, and Next would then send
 * the rewrite out through the internet instead of to this server.
 */
export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const path = readyPagePath(req);
  if (path) return NextResponse.rewrite(new URL(`/api/ready-page${path}`, req.url));
  return site(req, event);
}

export const config = {
  matcher: [
    // Skip API routes, Next internals, static files.
    "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
  ],
};
