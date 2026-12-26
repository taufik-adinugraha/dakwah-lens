"use server";

/**
 * Page-view tracking server action.
 *
 * Called from `<PageTracker />` on every route render. We deliberately keep
 * this minimal:
 *  - No IP storage (UU PDP §15: personal data minimisation).
 *  - Anonymous sessions are an httpOnly random ID, never tied back to identity.
 *  - User agent is stored but you can strip it via SQL if PII rules tighten.
 *    It also sets `is_bot` (./bot-agent.ts): bot rows are kept, flagged.
 *  - Where a visit came from (operator 2026-12-11): on the first page of a
 *    visit only, the browser sends `arrival` (./page-view-arrival.ts) and we
 *    keep the referrer's HOST, the utm tags and a source bucket. Never the
 *    full referrer or its query (UU PDP). The request's own Referer header is
 *    no longer stored: for a server action it is always the page itself, and
 *    its query could hold what the visitor typed (a kitab search).
 *
 * Failures are swallowed — analytics must never break the page.
 */

import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";

import { auth } from "@/auth";
import { db, schema } from "@/db";
import { SESSION_COOKIE } from "@/lib/analytics-cookie";
import { isBotUserAgent } from "@/lib/bot-agent";
import { resolveRegion } from "@/lib/geolocation";
import { arrivalColumns, type ArrivalInput } from "@/lib/page-view-arrival";

// 1 year — long enough that repeat visitors get attributed to one session
// without identifying them.
const SESSION_COOKIE_MAX_AGE_S = 60 * 60 * 24 * 365;

export async function trackPageView(input: {
  path: string;
  locale?: string;
  /** Only on the first page of a visit; see arrivalToSend. */
  arrival?: ArrivalInput | null;
}): Promise<void> {
  try {
    const jar = await cookies();
    let sessionId = jar.get(SESSION_COOKIE)?.value;
    if (!sessionId) {
      sessionId = randomUUID();
      jar.set(SESSION_COOKIE, sessionId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: SESSION_COOKIE_MAX_AGE_S,
        secure: process.env.NODE_ENV === "production",
      });
    }

    const session = await auth();
    const hdrs = await headers();

    // Resolve IP → Indonesian region bucket via geoip-lite. The IP
    // itself is NEVER passed beyond this scope — only the region code
    // is persisted (PDP §15: personal-data minimisation).
    const region = resolveRegion(hdrs);
    const userAgent = hdrs.get("user-agent")?.slice(0, 500) ?? null;
    // Host, utm tags and bucket only; the referrer itself goes no further.
    const from = arrivalColumns(input.arrival);

    await db.insert(schema.pageViews).values({
      path: input.path,
      locale: input.locale ?? null,
      userId: session?.user?.id ?? null,
      sessionId,
      userAgent,
      region,
      isBot: isBotUserAgent(userAgent),
      refHost: from?.refHost ?? null,
      utmSource: from?.utmSource ?? null,
      utmMedium: from?.utmMedium ?? null,
      utmCampaign: from?.utmCampaign ?? null,
      source: from?.source ?? null,
    });
  } catch (err) {
    console.warn("[analytics] page view track failed:", err);
  }
}
