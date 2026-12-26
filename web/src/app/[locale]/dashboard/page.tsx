import type { Metadata } from "next";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { auth } from "@/auth";
import { ForestWash } from "@/components/ForestWash";
import { SiteLink } from "@/components/SiteLink";
import { db, schema } from "@/db";
import { getCurrentBriefings } from "@/lib/briefing-data";
import { mediaVideos, videoCards } from "@/lib/media-videos";
import { formatPanggilan } from "@/lib/panggilan";
import { SAVED_KINDS, savedTitle } from "@/lib/saved";
import { ProgressBoard } from "./ProgressBoard";

/** How many saved items the page shows; the rest are on /saved. */
const SAVED_SHOWN = 5;

export async function generateMetadata({ params }: PageProps<"/[locale]/dashboard">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Progress" });
  return { title: t("page_title"), robots: { index: false } };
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
export default async function ProgressPage({ params }: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await auth();
  const [t, tNav, videos, briefings, account] = await Promise.all([
    getTranslations("Progress"),
    getTranslations("Nav"),
    mediaVideos(),
    // Without them the part keeps its links; the rest of the page needs no database.
    getCurrentBriefings().catch((err) => {
      console.warn(`[progress] no briefings: ${err instanceof Error ? err.message : String(err)}`);
      return [];
    }),
    session?.user?.id ? accountOf(session.user.id) : null,
  ]);
  const name =
    account && (formatPanggilan(account.profile, session?.user?.name) || session?.user?.email?.split("@")[0]);

  return (
    <div className="relative isolate overflow-hidden bg-paper font-body text-ink">
      <ForestWash />
      <div className="mx-auto max-w-5xl px-4 pb-20 pt-14 sm:px-6">
        <p className="text-ink-muted">{name ? t("greeting", { name }) : t("greeting_guest")}</p>
        <h1 className="mt-1 font-display text-[clamp(2rem,4.5vw,3rem)] font-semibold leading-[1.1] tracking-[-0.018em]">
          {t("title")}
        </h1>

        <ProgressBoard videos={videoCards(videos)} briefings={briefings} />

        {account && (
          <section className="mt-5 rounded-2xl border border-hairline bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className="font-display text-xl font-semibold">{t("saved_title")}</h2>
              {account.total > account.saved.length && (
                <SiteLink href="/saved" className="py-1 text-[15px] font-semibold text-forest hover:text-forest-hover">
                  {t("saved_all", { count: account.total })}
                </SiteLink>
              )}
            </div>
            {account.saved.length > 0 ? (
              <ul className="mt-3 divide-y divide-hairline">
                {account.saved.map((s) => (
                  <li key={s.id}>
                    <SiteLink href="/saved" className="flex items-baseline justify-between gap-4 py-3 hover:text-forest">
                      <span className="min-w-0 truncate font-medium">{savedTitle(s.payload)}</span>
                      <span className="shrink-0 text-sm text-ink-faint">{t(s.kind === "kitab" ? "saved_kitab" : "saved_post")}</span>
                    </SiteLink>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-ink-muted">
                {t.rich("saved_empty", {
                  link: (chunks) => (
                    <SiteLink href="/kitab" className="font-semibold text-forest underline underline-offset-4">
                      {chunks}
                    </SiteLink>
                  ),
                  kitab: tNav("kitab_doa"),
                })}
              </p>
            )}
          </section>
        )}

        <p className="mt-6 max-w-2xl text-sm leading-relaxed text-ink-muted">{t("where_kept")}</p>
      </div>
    </div>
  );
}

/** What belongs to the account: the name it goes by and the newest saved items. */
async function accountOf(userId: string) {
  const mine = and(eq(schema.bookmarks.userId, userId), inArray(schema.bookmarks.kind, [...SAVED_KINDS]));
  const [[row], saved, [{ total }]] = await Promise.all([
    db.select({ profile: schema.users.profile }).from(schema.users).where(eq(schema.users.id, userId)).limit(1),
    db
      .select({ id: schema.bookmarks.id, kind: schema.bookmarks.kind, payload: schema.bookmarks.payload })
      .from(schema.bookmarks)
      .where(mine)
      .orderBy(desc(schema.bookmarks.createdAt))
      .limit(SAVED_SHOWN),
    db.select({ total: count() }).from(schema.bookmarks).where(mine),
  ]);
  return { profile: row?.profile ?? null, saved, total };
}
