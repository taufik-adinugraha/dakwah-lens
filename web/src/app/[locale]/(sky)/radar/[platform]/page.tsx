import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DRILLDOWN_CONFIGS, PLATFORM_SLUGS, type PlatformKey } from "@/data/drilldowns";
import { routing } from "@/i18n/routing";
import type { InsightsFilters } from "@/lib/briefing-data";
import { isPausedPlatform } from "@/lib/ingest-status";
import { getCachedPlatformExtras, getCachedPlatformInsights, getRadarOverview } from "@/lib/radar-data";
import { shared } from "@/lib/share";
import { sourceData, sourceQuery } from "@/sky/pages/radar-source/data";
import { RadarSourceView } from "@/sky/pages/radar-source/View";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => PLATFORM_SLUGS.map((platform) => ({ locale, platform })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/radar/[platform]">): Promise<Metadata> {
  const { locale, platform } = await params;
  const config = DRILLDOWN_CONFIGS[platform as PlatformKey];
  if (!config) return {};
  const t = await getTranslations({ locale });
  const platformName = t(`${config.namespace}.page_title`);
  return {
    title: platformName,
    description: t("Share.radar_platform_line", { platform: platformName }),
    openGraph: shared({ locale, picture: "/radar" }),
    // As on /radar: out of the index, but crawlable, so that the noindex can be seen.
    robots: { index: false, follow: true },
  };
}

export default async function RadarSourcePage({ params, searchParams }: PageProps<"/[locale]/radar/[platform]">) {
  const { locale, platform } = await params;
  setRequestLocale(locale);
  if (!Object.hasOwn(DRILLDOWN_CONFIGS, platform)) notFound();

  const query = sourceQuery(platform, await searchParams);
  const filters: InsightsFilters = { scope: query.scope, region: query.region };
  // All of it is kept for 15 minutes in lib/radar-data.ts. The third is what /radar shows: its topics day
  // after day, which exist for a platform as a whole only.
  const [live, extras, overview] = await Promise.all([
    getCachedPlatformInsights(platform, filters),
    getCachedPlatformExtras(platform),
    query.scope === "all" && !isPausedPlatform(platform) ? getRadarOverview() : null,
  ]);
  return <RadarSourceView {...sourceData(platform as PlatformKey, query, live, extras, overview)} />;
}
