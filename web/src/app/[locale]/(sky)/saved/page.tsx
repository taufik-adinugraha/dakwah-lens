import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";

import { auth } from "@/auth";
import { db, schema } from "@/db";
import { SAVED_KINDS, type SavedKind } from "@/lib/saved";
import { itemOf, SHOWN, type SavedRow } from "@/sky/pages/saved/data";
import { SavedView } from "@/sky/pages/saved/View";

export const dynamic = "force-dynamic";

/** As many as the page has always shown. */
const NEWEST = 200;

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "SavedBook" });
  return { title: t("meta_title"), robots: { index: false, follow: true } };
}

/**
 * Somebody who isn't signed in is not sent away: the readings saved on this device can be read without an
 * account, and the page says where the rest is.
 */
export default async function SavedPage({ params, searchParams }: Props) {
  const { locale: given } = await params;
  const { kind, buka } = await searchParams;
  setRequestLocale(given);
  const locale = given === "en" ? "en" : "id";
  const only = SHOWN.find((k) => k === kind) ?? null;

  const userId = (await auth())?.user?.id;
  if (!userId) return <SavedView items={null} only={only} counts={{ kitab: 0, post: 0 }} opened={false} />;

  const id = z.uuid().safeParse(buka).data ?? null;
  const { bookmarks } = schema;
  const mine = and(eq(bookmarks.userId, userId), inArray(bookmarks.kind, [...SAVED_KINDS]));
  const newest = (kinds: readonly SavedKind[], one: string | null = null) =>
    db
      .select()
      .from(bookmarks)
      .where(and(mine, inArray(bookmarks.kind, [...kinds]), one ? eq(bookmarks.id, one) : undefined))
      .orderBy(desc(bookmarks.createdAt))
      .limit(NEWEST);
  const [found, sums] = await Promise.all([
    newest(SAVED_KINDS, id),
    db.select({ kind: bookmarks.kind, n: sql<number>`count(*)::int` }).from(bookmarks).where(mine).groupBy(bookmarks.kind),
  ]);
  const count = (k: SavedKind) => sums.find((s) => s.kind === k)?.n ?? 0;
  const counts = { kitab: count("kitab"), post: count("post") };

  const opened = id !== null && found.length > 0;

  // A third question only when a passage was let go since its link was made, or when there are more than
  // fit on the page and one kind of them is asked for.
  const more = !opened && counts.kitab + counts.post > NEWEST && (only === "kitab" || only === "post");
  const rows = more ? await newest([only]) : id && !opened ? await newest(SAVED_KINDS) : found;
  const items = rows.flatMap((row) => itemOf(row as SavedRow, { locale, whole: opened }) ?? []);
  return <SavedView items={items} only={opened ? null : only} counts={counts} opened={opened} />;
}
