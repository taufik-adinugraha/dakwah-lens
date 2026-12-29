import "server-only";

import { and, desc, gte, lte } from "drizzle-orm";

import { db, schema } from "@/db";

/** The newest message to everybody that is switched on right now (`app_notices`), or null. */
export async function readActiveNotice(locale: string) {
  const now = new Date();
  const [notice] = await db
    .select()
    .from(schema.appNotices)
    .where(and(lte(schema.appNotices.startsAt, now), gte(schema.appNotices.endsAt, now)))
    .orderBy(desc(schema.appNotices.createdAt))
    .limit(1);
  if (!notice) return null;
  return {
    message: locale === "id" ? notice.messageId : notice.messageEn,
    severity: notice.severity,
    aboutTerms: notice.kind === "terms_update",
  };
}
