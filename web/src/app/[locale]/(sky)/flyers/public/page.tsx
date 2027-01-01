import { sql } from "drizzle-orm";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { db } from "@/db";
import { BRIEFING_GROUPS, briefingSlug } from "@/lib/briefing-data";
import { withoutOlderEditions } from "@/lib/briefing-edition";
import { briefingListedSql } from "@/lib/briefing-listing";
import { localeAwareFormat } from "@/lib/date-id";
import { formatMonthLabel, monthIsoKey, monthRangeUtc, parseMonthParam } from "@/lib/month-filter";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { flyersOf } from "@/sky/pages/flyers/data";
import { FlyersView } from "@/sky/pages/flyers/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/flyers/public">): Promise<Metadata> {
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

type BriefingRow = {
  generated_at: Date | string;
  segment: string | null;
  occasion_slug: string | null;
  occasion_name: string | null;
  flyer_md: string;
};

export default async function FlyersPage({ params, searchParams }: PageProps<"/[locale]/flyers/public">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const month = parseMonthParam((await searchParams).month);

  // The months with a listed briefing. In Jakarta's time: 30 April 23:00 UTC is already May there.
  const months = (await db.execute(sql`
    SELECT DISTINCT
      EXTRACT(YEAR FROM (generated_at AT TIME ZONE 'Asia/Jakarta'))::int AS year,
      EXTRACT(MONTH FROM (generated_at AT TIME ZONE 'Asia/Jakarta'))::int AS month
    FROM briefings
    WHERE ${briefingListedSql()}
    ORDER BY year DESC, month DESC
  `)) as unknown as Array<{ year: number; month: number }>;

  // Without a month the newest weekly edition and the latest of each occasion; with one every listed briefing of it.
  // `flyer_md` is the briefing from its `## Pesan Flyer` heading on, a few KB instead of ~100 KB. Without that heading
  // it is the whole text, so the parser decides either way.
  const columns = sql`generated_at, theme_group AS segment, occasion_slug, headline_stats->>'occasion_name' AS occasion_name,
    substr(summary_md, greatest(strpos(summary_md, ${"\n## Pesan Flyer"}), 1)) AS flyer_md`;
  let rows: BriefingRow[];
  if (month) {
    const { startUtc, endUtc } = monthRangeUtc(month.year, month.month);
    rows = (await db.execute(sql`
      SELECT ${columns}
      FROM briefings
      WHERE generated_at >= ${startUtc.toISOString()}
        AND generated_at <  ${endUtc.toISOString()}
        AND ${briefingListedSql()}
      ORDER BY generated_at DESC, theme_group NULLS FIRST
    `)) as unknown as BriefingRow[];
  } else {
    const latest = (await db.execute(sql`
      SELECT DISTINCT ON (theme_group) ${columns}
      FROM briefings
      WHERE ${briefingListedSql()}
      ORDER BY theme_group NULLS FIRST, generated_at DESC
    `)) as unknown as BriefingRow[];
    rows = withoutOlderEditions(
      latest.map((r) => ({
        ...r,
        themeGroup: r.segment,
        generatedAt: new Date(r.generated_at),
        occasionSlug: r.occasion_slug,
      })),
      BRIEFING_GROUPS,
    );
  }

  return (
    <FlyersView
      month={month && monthIsoKey(month.year, month.month)}
      months={months.map(({ year, month: m }) => ({
        key: monthIsoKey(Number(year), Number(m)),
        name: formatMonthLabel(Number(year), Number(m), locale),
      }))}
      flyers={flyersOf(
        rows
          .map((row) => ({ ...row, at: new Date(row.generated_at) }))
          .sort((a, b) => b.at.getTime() - a.at.getTime())
          .map(({ at, segment, occasion_slug, occasion_name, flyer_md }) => ({
            slug: briefingSlug(at, segment, occasion_slug),
            theme: segment,
            occasion: occasion_name,
            day: localeAwareFormat(at, locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }),
            text: flyer_md,
          })),
        locale,
      )}
    />
  );
}
