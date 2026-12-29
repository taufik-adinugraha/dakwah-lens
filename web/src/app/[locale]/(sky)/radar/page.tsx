import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getRadarOverview } from "@/lib/radar-data";
import { shared } from "@/lib/share";
import { radarData } from "@/sky/pages/radar/data";
import { RadarView } from "@/sky/pages/radar/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/radar">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    // Its numbers change all day and answer no question of a search engine. `noindex`, not a line in
    // robots.txt: a page that is blocked there can't be seen to carry this.
    robots: { index: false, follow: true },
    title: t("Briefing.explore_page_title"),
    description: t("Share.radar_line"),
    openGraph: shared({ locale, picture: "/radar" }),
  };
}

export default async function RadarPage({ params }: PageProps<"/[locale]/radar">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Kept for 15 minutes and rebuilt behind a visit (lib/radar-data.ts): the page itself asks nothing.
  return <RadarView {...radarData(await getRadarOverview())} />;
}
