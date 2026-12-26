import { ForestWash } from "@/components/ForestWash";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, CirclePlay } from "lucide-react";

import { Link } from "@/i18n/navigation";

// Always render on demand — this page queries `briefings` through
// getThemeBriefings(). Static pre-rendering at `next build` time has no DB
// available and would fail.
export const dynamic = "force-dynamic";
import { auth } from "@/auth";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { BriefingsGrid } from "@/components/BriefingsGrid";
import { localeAlternates } from "@/lib/seo";
import { DigestOptInPrompt } from "@/components/DigestOptInPrompt";
import {
  getGroupVolumes7d,
  getLatestFiqhBriefing,
  getLatestNationalBriefing,
  getLatestOccasionBriefing,
  getLatestTafsirBriefing,
  getThemeBriefings,
} from "@/lib/briefing-data";
import { WatchedRoomsNudge } from "./WatchedRoomsNudge";

/**
 * /briefings — the briefings hub.
 *
 * The page is intentionally minimal: a small hero, the newest weekly
 * edition as a grid (the actual product) with the other monitored themes
 * as number lines below it, an optional digest opt-in
 * for signed-in users, and an "Explore raw data" link to /radar
 * (where the trending/sentiment/category/per-platform widgets live).
 *
 * Briefings-first redesign 2026-05-23 — previously the page led with
 * one big "overall-view" hero and buried the 4 segment briefings as
 * small chips. User research showed first-time visitors didn't realize
 * we publish 5 distinct briefings per week.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[locale]/briefings">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Briefing" });
  return {
    title: t("page_title"),
    alternates: localeAlternates({ locale, canonicalPath: "/briefings" }),
  };
}

export default async function InsightsPage({
  params,
}: PageProps<"/[locale]/briefings">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Briefing");
  const [themeBriefings, volumes, occasion, fiqh, tafsir, national, session] =
    await Promise.all([
      getThemeBriefings(),
      getGroupVolumes7d(),
      getLatestOccasionBriefing(),
      getLatestFiqhBriefing(),
      getLatestTafsirBriefing(),
      getLatestNationalBriefing(),
      auth(),
    ]);

  let showDigestPrompt = false;
  if (session?.user?.id) {
    const [row] = await db
      .select({ optedIn: schema.users.emailDigestOptIn })
      .from(schema.users)
      .where(eq(schema.users.id, session.user.id))
      .limit(1);
    showDigestPrompt = !row?.optedIn;
  }

  return (
    <div className="relative isolate overflow-hidden bg-paper font-body text-ink">
      <ForestWash />
      <section className="pt-14 pb-10 sm:pt-20 sm:pb-12">
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink-faint">
            {t("badge")}
          </p>
          <h1 className="mt-5 text-balance font-display text-[clamp(2rem,4.5vw,3.25rem)] font-medium leading-[1.1] tracking-[-0.015em] text-ink">
            {t("title")}
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-pretty text-base leading-[1.7] text-ink-muted sm:text-lg">
            {t("hub_hero_subtitle")}
          </p>
          {/* Owner 2026-11-26: a highlighted way in to the weekly videos. */}
          <Link
            href="/media/video"
            className="mt-7 inline-flex min-h-11 max-w-full items-center justify-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-semibold text-paper shadow transition hover:bg-forest-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            <CirclePlay className="h-4 w-4 shrink-0" aria-hidden />
            <span className="text-balance">{t("hub_video_cta")}</span>
          </Link>
        </div>
      </section>

      <WatchedRoomsNudge />

      <BriefingsGrid
        edition={themeBriefings.edition}
        latest={themeBriefings.latest}
        volumes={volumes}
        occasion={occasion}
        fiqh={fiqh}
        tafsir={tafsir}
        national={national}
        locale={locale}
      />

      {showDigestPrompt && (
        <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6">
          <DigestOptInPrompt
            title={t("digest_prompt_title")}
            body={t("digest_prompt_body")}
            yesLabel={t("digest_prompt_yes")}
            noLabel={t("digest_prompt_no")}
          />
        </div>
      )}

      {/* "Explore raw data" — pointer to the secondary widgets that used
           to live below the briefings (trending topics, sentiment chart,
           per-platform breakdown). Demoted to a single link so the hub
           stays briefings-focused. */}
      <section className="pb-14 sm:pb-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <Link
            href="/radar"
            className="group flex flex-col items-start gap-3 border-t border-hairline pt-6 sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <h2 className="font-display text-lg font-medium tracking-[-0.015em] text-ink sm:text-xl">
                {t("hub_explore_title")}
              </h2>
              <p className="mt-1 max-w-xl text-pretty text-sm leading-[1.7] text-ink-muted">
                {t("hub_explore_body")}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest transition group-hover:text-forest-hover">
              {t("hub_explore_cta")}
              <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </span>
          </Link>
        </div>
      </section>

    </div>
  );
}
