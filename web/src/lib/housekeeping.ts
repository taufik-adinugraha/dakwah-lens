import "server-only";

import { and, isNull, lt, sql } from "drizzle-orm";

import { db, schema } from "@/db";
import { purgeExpiredTokens } from "@/lib/auth-tokens";
import { CONFIRM_DAYS } from "@/lib/room-subscription";

/**
 * What the privacy page says is deleted after a while, deleted: once at the start of the server and
 * then every day (src/instrumentation.ts). Change a period here and on the page together
 * (messages: Privacy.s7_*).
 */
const DAY_MS = 86_400_000;
export const VISITS_KEPT_MONTHS = 18;

export async function runHousekeeping(): Promise<void> {
  const { mahasiswaSubscribers: subs, pageViews, activityEvents } = schema;
  const oldVisit = sql`now() - make_interval(months => ${VISITS_KEPT_MONTHS})`;
  const jobs: Array<[string, () => Promise<unknown>]> = [
    ["used-up links", purgeExpiredTokens],
    [
      "unconfirmed room addresses",
      () =>
        db
          .delete(subs)
          .where(
            and(
              isNull(subs.confirmedAt),
              isNull(subs.unsubscribedAt),
              lt(
                sql`coalesce(${subs.confirmSentAt}, ${subs.subscribedAt})`,
                sql`now() - make_interval(days => ${CONFIRM_DAYS})`,
              ),
            ),
          ),
    ],
    ["old page views", () => db.delete(pageViews).where(lt(pageViews.occurredAt, oldVisit))],
    ["old activity", () => db.delete(activityEvents).where(lt(activityEvents.occurredAt, oldVisit))],
  ];
  // One after the other and each on its own: a failure must not keep the rest from running.
  for (const [name, run] of jobs) {
    try {
      await run();
    } catch (err) {
      console.warn(`[housekeeping] ${name} not deleted:`, err instanceof Error ? err.message : err);
    }
  }
}

export function startHousekeeping(): void {
  void runHousekeeping();
  setInterval(() => void runHousekeeping(), DAY_MS).unref();
}
