import { desc, eq } from "drizzle-orm";

import { db, schema } from "@/db";

/**
 * Published community kajian — what /pustaka-kajian lists and what the
 * sitemap submits. On 2026-12-11 there were none: the hub was in the sitemap
 * as an indexable page saying "Belum ada kajian yang dipublikasikan", the
 * thin-page shape Google files under "Crawled – currently not indexed".
 * So the hub is noindexed and left out of the sitemap while it is empty, and
 * comes back by itself with the first published kajian.
 */

/** Upper bound for the sitemap's item list (the hub itself shows 50). */
const SITEMAP_LIMIT = 1000;

export async function hasPublishedKajian(): Promise<boolean> {
  const [row] = await db
    .select({ id: schema.deliverables.id })
    .from(schema.deliverables)
    .where(eq(schema.deliverables.status, "published"))
    .limit(1);
  return Boolean(row);
}

export async function publishedKajianForSitemap(): Promise<
  Array<{ id: string; publishedAt: Date | null }>
> {
  return db
    .select({
      id: schema.deliverables.id,
      publishedAt: schema.deliverables.publishedAt,
    })
    .from(schema.deliverables)
    .where(eq(schema.deliverables.status, "published"))
    .orderBy(desc(schema.deliverables.publishedAt))
    .limit(SITEMAP_LIMIT);
}
