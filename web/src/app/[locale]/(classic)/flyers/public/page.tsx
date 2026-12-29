import { ForestWash } from "@/components/ForestWash";
import type { Metadata } from "next";
import { sql } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { MonthPickerPager } from "@/components/MonthPickerPager";
import { db } from "@/db";
import { withoutOlderEditions } from "@/lib/briefing-edition";
import { briefingListedSql } from "@/lib/briefing-listing";
import { BRIEFING_GROUPS, briefingSlug } from "@/lib/briefing-data";
import { isTwoCardSet, type FlyerVariant } from "@/lib/flyer/cards";
import { flyerVariantsIn } from "@/lib/flyer/content";
import {
  monthRangeUtc,
  parseMonthParam,
  parsePageParam,
} from "@/lib/month-filter";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";

import { FlyerGrid } from "../FlyerGrid";

// 60s revalidation — gallery is anon-readable, gets traffic, and the
// underlying data only changes when a briefing lands. 1-min cache keeps
// the page snappy without serving very stale state.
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
  const t = await getTranslations({ locale, namespace: "Flyers" });
  const title = t("meta_title_public");
  const description = t("meta_description_public");
  return {
    title,
    description,
    alternates: localeAlternates({ locale, canonicalPath: "/flyers/public" }),
    openGraph: shared({ locale, picture: "/flyers/public", title, description }),
  };
}

export default async function PublicFlyersPage({
  params,
  searchParams,
}: PageProps<"/[locale]/flyers/public">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("Flyers");
  const langParam = locale === "en" ? "en" : "id";
  const sp = await searchParams;
  const selectedMonth = parseMonthParam(sp.month);
  const page = parsePageParam(sp.page);
  // The type and topic filters are in the address, so they apply BEFORE the pages are cut:
  // picking a topic pages through all its cards instead of narrowing the visible page.
  const selectedType = typeof sp.type === "string" && sp.type ? sp.type : "";
  const selectedTopic = typeof sp.topic === "string" && sp.topic ? sp.topic : "";

  // ── Months available for the picker dropdown ──────────────────
  // Months with at least one listed briefing. WIB-anchored so a row at
  // 2026-04-30 23:00 UTC (= 2026-05-01 06:00 WIB) shows up under May.
  const monthRows = (await db.execute(sql`
    SELECT DISTINCT
      EXTRACT(YEAR FROM (generated_at AT TIME ZONE 'Asia/Jakarta'))::int AS year,
      EXTRACT(MONTH FROM (generated_at AT TIME ZONE 'Asia/Jakarta'))::int AS month
    FROM briefings
    WHERE ${briefingListedSql()}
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
  const flyers = briefingRows.flatMap((b) => {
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
      id: `${b.id}:${v}`,
      headline: `${cardLabel(v)} — ${segLabel}`,
      createdAt: generatedAt.toISOString(),
      // The gallery's Type and Topic filters.
      typeLabel: cardLabel(v),
      topicLabel: segLabel,
      pngUrl: `/api/briefings/${slug}/flyer?variant=${v}&lang=${langParam}`,
    }));
  });

  flyers.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  // The dropdowns name every type and topic there is, also after the view was narrowed.
  const typeOptions = Array.from(new Set(flyers.map((x) => x.typeLabel))).sort();
  const topicOptions = Array.from(new Set(flyers.map((x) => x.topicLabel))).sort();
  const filteredFlyers = flyers.filter(
    (x) =>
      (!selectedType || x.typeLabel === selectedType) &&
      (!selectedTopic || x.topicLabel === selectedTopic),
  );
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
      <header className="mb-6">
        <h1 className="text-balance font-display text-2xl font-medium tracking-[-0.015em] text-ink sm:text-3xl">
          {t("page_title_public")}
        </h1>
        <p className="mt-2 text-pretty text-sm leading-[1.7] text-ink-muted">{t("subtitle_public")}</p>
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
            type: selectedType,
            topic: selectedTopic,
          }}
          labels={{
            monthLabel: t("filter_month"),
            // Without a month the page shows the newest edition, not every flyer ever.
            allTime: t("pager_latest_week"),
            pageOf: t("pager_page_of", {
              current: safePage,
              total: totalPages,
            }),
            prev: t("pager_prev"),
            next: t("pager_next"),
          }}
        />
      )}

      {flyers.length === 0 ? (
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
          typeOptions={typeOptions}
          topicOptions={topicOptions}
          selected={{ type: selectedType, topic: selectedTopic }}
          labels={{
            openLarge: t("result_open_large"),
            close: t("result_close"),
            download: t("result_download"),
            type: t("filter_type"),
            topic: t("filter_topic"),
            all: t("filter_all"),
            empty: t("filter_empty"),
          }}
        />
      )}
    </div>
    </div>
  );
}
