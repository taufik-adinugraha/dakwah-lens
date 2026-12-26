import { cookies, headers } from "next/headers";

import { auth } from "@/auth";
import { db, schema } from "@/db";
import { ACTIVITY_FROM, parseActivity } from "@/lib/activity";
import { SESSION_COOKIE } from "@/lib/analytics-cookie";
import { isBotUserAgent } from "@/lib/bot-agent";

/**
 * One thing a visitor did, sent by lib/track.ts and by the atlas. Kept: what lib/activity.ts allows,
 * the language and the anonymous cookie value of the page views. Bots and our own admins are not
 * counted. Always answers 204, so a visitor never notices a failure.
 */
export async function POST(req: Request): Promise<Response> {
  const done = new Response(null, { status: 204 });
  try {
    const hdrs = await headers();
    const site = hdrs.get("sec-fetch-site");
    if (site && site !== "same-origin") return new Response(null, { status: 403 });
    if (Date.now() < ACTIVITY_FROM || isBotUserAgent(hdrs.get("user-agent"))) return done;
    const raw = await req.text();
    if (raw.length > 1500) return new Response(null, { status: 413 });
    const input: unknown = JSON.parse(raw);
    const activity = parseActivity(input);
    if (!activity) return done;
    const session = await auth();
    if (session?.user && session.user.role !== "user") return done;
    const { locale } = input as { locale?: unknown };
    await db.insert(schema.activityEvents).values({
      ...activity,
      locale: locale === "id" || locale === "en" ? locale : null,
      sessionId: (await cookies()).get(SESSION_COOKIE)?.value.slice(0, 64) ?? null,
    });
  } catch (err) {
    if (!(err instanceof SyntaxError)) console.warn("[activity] not stored:", err);
  }
  return done;
}
