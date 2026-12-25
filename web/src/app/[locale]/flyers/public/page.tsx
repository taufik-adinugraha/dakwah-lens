import { ForestWash } from "@/components/ForestWash";
import type { Metadata } from "next";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { auth } from "@/auth";
import { MonthPickerPager } from "@/components/MonthPickerPager";
import { db, schema } from "@/db";
import { withoutOlderEditions } from "@/lib/briefing-edition";
import { briefingListedSql } from "@/lib/briefing-listing";
import { Link } from "@/i18n/navigation";
import { BRIEFING_GROUPS, briefingSlug } from "@/lib/briefing-data";
import { isTwoCardSet, type FlyerVariant } from "@/lib/flyer/cards";
import { flyerVariantsIn } from "@/lib/flyer/content";
import {
  monthRangeUtc,
  parseMonthParam,
  parsePageParam,
} from "@/lib/month-filter";
import { localeAlternates } from "@/lib/seo";

import { FlyerGrid } from "../FlyerGrid";

// 60s revalidation — gallery is anon-readable, gets traffic, and the
// underlying data only changes when users publish new flyers or a
// fresh weekly briefing lands. 1-min cache keeps the page snappy
// without serving very stale state.
export const revalidate = 60;

// 6 per page (was 30) so the gallery is browsable in shorter scroll
// chunks: three briefings of two cards, or one older briefing of six.
const PAGE_SIZE = 6;

/**
 * Card names in the public gallery. A briefing contributes the cards it has
 * (flyerVariantsIn): six on older briefings, two from 31 December 2026, where
 * card 1 is TWO_CARD_MESSAGE_LABEL. The Mahasiswa poster is left out: A4
 * portrait doesn't fit the 1080×1080 share-tile model.
 */
const VARIANT_LABEL: Record<FlyerVariant, string> = {
  "general-a": "Khutbah",
  "general-b": "Aksi Sosial",
  "genz-a": "Hook Konten",
  "genz-b": "Refleksi Gen Z",
  "sunnah-a": "Ajakan Sunnah",
  "sunnah-b": "Doa Pekan Ini",
};
const TWO_CARD_MESSAGE_LABEL = "Pesan Pekan Ini";

const SEGMENT_LABEL_ID: Record<string, string> = {
  all: "Umum",
  spiritual: "Spiritual & Akhlaq",
  family: "Keluarga",
  youth: "Pemuda",
  justice: "Keadilan",
  "Acara Kalender Islam": "Acara",
  "Acara Nasional": "Nasional",
};

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/flyers/public">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "UserFlyers" });
  const title = t("meta_title_public");
  const description = t("meta_description_public");
  return {
    title,
    description,
    alternates: localeAlternates({ locale, canonicalPath: "/flyers/public" }),
    openGraph: { title, description, type: "website" },
  };
}

export default async function PublicFlyersPage({
  params,
  searchParams,
}: PageProps<"/[locale]/flyers/public">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("UserFlyers");
  const tBriefs = await getTranslations("Briefs");
  const session = await auth();
  const langParam = locale === "en" ? "en" : "id";
  const sp = await searchParams;
  const selectedMonth = parseMonthParam(sp.month);
  const page = parsePageParam(sp.page);
  // Source / type / topic filters are URL-driven (since 2026-06-07) so
  // they apply BEFORE pagination — picking a topic re-paginates the
  // matching subset instead of just narrowing the visible page.
  const rawSource = typeof sp.source === "string" ? sp.source : "";
  const selectedSource: "all" | "system" | "user" =
    rawSource === "system" || rawSource === "user" ? rawSource : "all";
  const selectedType = typeof sp.type === "string" && sp.type ? sp.type : "";
  const selectedTopic = typeof sp.topic === "string" && sp.topic ? sp.topic : "";

  // ── Months available for the picker dropdown ──────────────────
  // Union of months that have at least one briefing OR at least one
  // public user_flyer. WIB-anchored so a row at 2026-04-30 23:00 UTC
  // (= 2026-05-01 06:00 WIB) shows up under May, matching the user's
  // local-clock intuition.
  const monthRows = (await db.execute(sql`
    SELECT year, month FROM (
      SELECT DISTINCT
        EXTRACT(YEAR FROM (generated_at AT TIME ZONE 'Asia/Jakarta'))::int AS year,
        EXTRACT(MONTH FROM (generated_at AT TIME ZONE 'Asia/Jakarta'))::int AS month
      FROM briefings
      WHERE ${briefingListedSql()}
      UNION
      SELECT DISTINCT
        EXTRACT(YEAR FROM (created_at AT TIME ZONE 'Asia/Jakarta'))::int AS year,
        EXTRACT(MONTH FROM (created_at AT TIME ZONE 'Asia/Jakarta'))::int AS month
      FROM user_flyers
      WHERE visibility = 'public'
    ) months
    ORDER BY year DESC, month DESC
  `)) as unknown as Array<{ year: number; month: number }>;
  const monthsAvailable = monthRows.map((r) => ({
    year: Number(r.year),
    month: Number(r.month),
  }));

  // ── Briefings to render ───────────────────────────────────────
  // Default (no month selected): the newest weekly edition plus the
  // latest occasion editions. Picking a month switches to archive mode
  // and pulls every listed briefing within that WIB month.
  //
  // `flyer_md` is the briefing from its `## Pesan Flyer` heading on, a few
  // KB instead of ~100 KB, to see which cards it has. Without that heading
  // it is the whole text, so the parser decides either way.
  type BriefingRow = {
    id: string;
    generated_at: Date;
    segment: string | null;
    occasion_slug: string | null;
    flyer_md: string;
  };
  const flyerMd = sql`substr(summary_md, greatest(strpos(summary_md, ${"\n## Pesan Flyer"}), 1)) AS flyer_md`;
  let briefingRows: BriefingRow[];
  if (selectedMonth) {
    const { startUtc, endUtc } = monthRangeUtc(
      selectedMonth.year,
      selectedMonth.month,
    );
    briefingRows = (await db.execute(sql`
      SELECT id, generated_at, theme_group AS segment, occasion_slug, ${flyerMd}
      FROM briefings
      WHERE generated_at >= ${startUtc.toISOString()}
        AND generated_at <  ${endUtc.toISOString()}
        AND ${briefingListedSql()}
      ORDER BY generated_at DESC, theme_group NULLS FIRST
    `)) as unknown as BriefingRow[];
  } else {
    const latestPerTheme = (await db.execute(sql`
      SELECT DISTINCT ON (theme_group) id, generated_at, theme_group AS segment, occasion_slug, ${flyerMd}
      FROM briefings
      WHERE ${briefingListedSql()}
      ORDER BY theme_group NULLS FIRST, generated_at DESC
    `)) as unknown as BriefingRow[];
    briefingRows = withoutOlderEditions(
      latestPerTheme.map((r) => ({
        ...r,
        themeGroup: r.segment,
        generatedAt: new Date(r.generated_at),
        occasionSlug: r.occasion_slug,
      })),
      BRIEFING_GROUPS,
    );
  }

  // Fiqh Pekan Ini + Tafsir Pekan Ini have no flyers, so they add nothing
  // here. Never list a card a briefing doesn't have: its picture address
  // answers 404 and page 1 fills with broken images (2026-08-01, 08-11).
  const systemFlyers = briefingRows.flatMap((b) => {
    const generatedAt = new Date(b.generated_at);
    // Occasion briefings (15th-track: asyura-1448, ramadan-1448-w2, ...)
    // resolve via occasion_slug; weekly briefings via slugified theme
    // group. briefingSlug() applies that precedence — otherwise the
    // constructed URL would 404 because `acara-kalender-islam` isn't a
    // GROUP_BY_SLUG entry.
    const segmentRaw = b.segment ?? "all";
    const slug = briefingSlug(generatedAt, b.segment, b.occasion_slug);
    const segLabel = SEGMENT_LABEL_ID[segmentRaw] ?? segmentRaw;
    const variants = flyerVariantsIn(b.flyer_md);
    const twoCards = isTwoCardSet(variants);
    const cardLabel = (v: FlyerVariant) =>
      twoCards && v === "general-a" ? TWO_CARD_MESSAGE_LABEL : VARIANT_LABEL[v];
    return variants.map((v) => ({
      id: `system:${b.id}:${v}`,
      headline: `${cardLabel(v)} — ${segLabel}`,
      visibility: "public" as const,
      createdAt: generatedAt.toISOString(),
      kind: "system" as const,
      // Drives the gallery's Type + Topic filters. User flyers leave
      // these undefined (they have no fixed type/segment).
      typeLabel: cardLabel(v),
      topicLabel: segLabel,
      pngUrl: `/api/briefings/${slug}/flyer?variant=${v}&lang=${langParam}`,
    }));
  });

  // ── User-published flyers ─────────────────────────────────────
  // Same scoping rule as briefings: by-month when a month is picked,
  // otherwise last 60 days (current behavior).
  const userFlyerWhere = selectedMonth
    ? (() => {
        const { startUtc, endUtc } = monthRangeUtc(
          selectedMonth.year,
          selectedMonth.month,
        );
        return and(
          eq(schema.userFlyers.visibility, "public"),
          gte(schema.userFlyers.createdAt, startUtc),
          lt(schema.userFlyers.createdAt, endUtc),
        )!;
      })()
    : and(
        eq(schema.userFlyers.visibility, "public"),
        sql`${schema.userFlyers.createdAt} >= now() - interval '60 days'`,
      )!;

  const userRows = await db
    .select({
      id: schema.userFlyers.id,
      headline: schema.userFlyers.headline,
      visibility: schema.userFlyers.visibility,
      createdAt: schema.userFlyers.createdAt,
    })
    .from(schema.userFlyers)
    .where(userFlyerWhere)
    .orderBy(desc(schema.userFlyers.createdAt))
    .limit(selectedMonth ? 240 : 60);

  const userFlyers = userRows.map((r) => ({
    id: r.id,
    headline: r.headline,
    visibility: r.visibility as "private" | "public",
    createdAt: r.createdAt.toISOString(),
    kind: "user" as const,
  }));

  // Merge + sort newest first. Filter BEFORE paginating so picking a
  // topic on page 1 re-paginates the matching subset instead of
  // appearing to "find nothing" until the user clicks Next.
  const allFlyers = [...systemFlyers, ...userFlyers].sort((a, b) =>
    a.createdAt < b.createdAt ? 1 : -1,
  );
  // Filter dropdowns reflect the FULL pre-filter result set (across
  // all pages), so a user can always see what topics/types exist even
  // after they've narrowed the view.
  const allTypeOptions = Array.from(
    new Set(
      allFlyers
        .map((x) => ("typeLabel" in x ? x.typeLabel : undefined))
        .filter(Boolean) as string[],
    ),
  ).sort();
  const allTopicOptions = Array.from(
    new Set(
      allFlyers
        .map((x) => ("topicLabel" in x ? x.topicLabel : undefined))
        .filter(Boolean) as string[],
    ),
  ).sort();
  const filteredFlyers = allFlyers.filter((x) => {
    if (selectedSource !== "all" && (x.kind ?? "user") !== selectedSource)
      return false;
    if (
      selectedType &&
      ("typeLabel" in x ? x.typeLabel : undefined) !== selectedType
    )
      return false;
    if (
      selectedTopic &&
      ("topicLabel" in x ? x.topicLabel : undefined) !== selectedTopic
    )
      return false;
    return true;
  });
  const totalPages = Math.max(1, Math.ceil(filteredFlyers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageFlyers = filteredFlyers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="relative isolate overflow-hidden bg-paper font-body">
    <ForestWash />
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-balance font-display text-2xl font-medium tracking-[-0.015em] text-ink sm:text-3xl">
            {t("page_title_public")}
          </h1>
          <p className="mt-2 text-pretty text-sm leading-[1.7] text-ink-muted">
            {t("subtitle_public")}
          </p>
        </div>
        {session?.user?.id && (
          <Link
            href="/flyers/new"
            className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-sm font-semibold text-paper transition hover:bg-forest-hover"
          >
            {t("cta_new_flyer")}
          </Link>
        )}
      </header>

      {monthsAvailable.length > 0 && (
        <MonthPickerPager
          baseHref="/flyers/public"
          monthsAvailable={monthsAvailable}
          selectedMonth={selectedMonth}
          page={safePage}
          totalPages={totalPages}
          locale={locale}
          extraParams={{
            source: selectedSource === "all" ? undefined : selectedSource,
            type: selectedType,
            topic: selectedTopic,
          }}
          labels={{
            monthLabel: tBriefs("filter_month_label"),
            // Default ("no month") view is this-week's drop only, not
            // every public flyer ever — so override the picker's
            // generic "All time" label to match.
            allTime: tBriefs("filter_latest_week"),
            pageOf: tBriefs("filter_page_of", {
              current: safePage,
              total: totalPages,
            }),
            prev: tBriefs("filter_prev"),
            next: tBriefs("filter_next"),
          }}
        />
      )}

      {pageFlyers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-hairline bg-white px-6 py-10 text-center">
          <p className="text-sm font-semibold text-ink">
            {t("empty_public_title")}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-ink-faint">
            {t("empty_public_body")}
          </p>
        </div>
      ) : (
        <FlyerGrid
          flyers={pageFlyers}
          locale={locale}
          typeOptions={allTypeOptions}
          topicOptions={allTopicOptions}
          filterValues={{
            source: selectedSource,
            type: selectedType,
            topic: selectedTopic,
          }}
          filterBasePath="/flyers/public"
          labels={{
            visibilityBadgePublic: t("visibility_badge_public"),
            visibilityBadgePrivate: t("visibility_badge_private"),
            badgeSystem: t("badge_system"),
            deleteButton: t("delete_button"),
            deleteConfirm: t("delete_confirm"),
            openLarge: t("result_open_large"),
            download: t("result_download"),
            filters: {
              source: t("filter_source"),
              type: t("filter_type"),
              topic: t("filter_topic"),
              month: t("filter_month"),
              all: t("filter_all"),
              sourceWeekly: t("filter_source_weekly"),
              sourceUser: t("filter_source_user"),
              empty: t("filter_empty"),
            },
          }}
        />
      )}
    </div>
    </div>
  );
}
