import type { Metadata } from "next";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { auth } from "@/auth";
import { db, schema } from "@/db";
import { getCurrentBriefings } from "@/lib/briefing-data";
import { mediaVideos } from "@/lib/media-videos";
import { formatPanggilan } from "@/lib/panggilan";
import { SAVED_KINDS, type SavedKind, savedTitle } from "@/lib/saved";
import { filmOf } from "@/sky/films";
import { ProgressView } from "@/sky/pages/dashboard/View";

/** How many saved items the ribbon shows; the rest are on /saved. */
const SAVED_SHOWN = 12;

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "MyProgress" });
  return { title: t("meta_title"), robots: { index: false } };
}

/**
 * What the visitor has learned, watched, opened, visited and saved, and nothing else (owner
 * 2026-12-26: "simplify the page for login user, mainly to track progress"): the media figures are
 * on /radar.
 *
 * It opens for everyone. The progress comes from this browser, never from our server
 * (lib/progress.ts); only the name and the saved items belong to an account, and only somebody who
 * is signed in gets them.
 */
export default async function ProgressPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { error } = await searchParams;
  setRequestLocale(locale);

  const session = await auth();
  const [videos, week, account] = await Promise.all([
    mediaVideos(),
    // Without them the ring leads to the list; the rest of the page needs no database.
    getCurrentBriefings().catch((err) => {
      console.warn(`[progress] no briefings: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }),
    session?.user?.id ? accountOf(session.user.id) : null,
  ]);
  const name =
    account && (formatPanggilan(account.profile, session?.user?.name) || session?.user?.email?.split("@")[0]);

  return (
    <ProgressView
      name={name || null}
      videos={videos.map(filmOf)}
      week={week.map(({ slug, name }) => ({ slug, name }))}
      saved={account && { total: account.total, newest: account.newest }}
      refused={error === "forbidden"}
    />
  );
}

/** What belongs to the account: the name it goes by and the newest saved items. */
async function accountOf(userId: string) {
  const { bookmarks, users } = schema;
  const mine = and(eq(bookmarks.userId, userId), inArray(bookmarks.kind, [...SAVED_KINDS]));
  const [[row], saved, [{ total }]] = await Promise.all([
    db.select({ profile: users.profile }).from(users).where(eq(users.id, userId)).limit(1),
    db
      .select({ id: bookmarks.id, kind: bookmarks.kind, payload: bookmarks.payload, createdAt: bookmarks.createdAt })
      .from(bookmarks)
      .where(mine)
      .orderBy(desc(bookmarks.createdAt))
      .limit(SAVED_SHOWN),
    db.select({ total: count() }).from(bookmarks).where(mine),
  ]);
  const newest = saved.map((s) => ({
    id: s.id,
    kind: s.kind as SavedKind,
    name: savedTitle(s.payload as Record<string, unknown>),
    when: s.createdAt.getTime(),
  }));
  return { profile: row?.profile ?? null, newest, total };
}
