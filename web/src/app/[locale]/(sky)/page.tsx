import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/JsonLd";
import { DONATIONS_OPEN } from "@/lib/donations";
import { KITAB_COUNT } from "@/lib/kitab-retrieval";
import { getWeekKhutbah } from "@/lib/landing-khutbah";
import { newestVideos } from "@/lib/media-videos";
import { localeAlternates } from "@/lib/seo";
import { organizationSchema, websiteSchema } from "@/lib/seo-schema";
import { homeKhutbah, homeVideo, isThisWeek } from "@/sky/pages/home/data";
import { HomeView } from "@/sky/pages/home/View";

/**
 * The home page: the front of the whole site. Five objects on one ring come first, then one thing after the
 * other from each part of the site, all of the same weight (owner 2026-12-26: "mainpage still highlight
 * briefings feature, make it more balance for all feature as well").
 *
 * Everybody gets the same page, signed in or not.
 */
export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Landing" });
  return { title: { absolute: t("meta_title") }, alternates: localeAlternates({ locale, canonicalPath: "" }) };
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // The khutbah titles and the video feed are kept for an hour; both come back empty when their
  // source fails, and the page opens without them. No other query belongs in this file.
  const [videos, khutbah] = await Promise.all([newestVideos(3), getWeekKhutbah()]);

  return (
    <>
      <JsonLd data={[organizationSchema(), websiteSchema()]} />
      <HomeView
        videos={videos.map(homeVideo)}
        khutbah={khutbah.map(homeKhutbah)}
        thisWeek={isThisWeek(khutbah, new Date().getTime())}
        kitabCount={KITAB_COUNT}
        donationsOpen={DONATIONS_OPEN}
      />
    </>
  );
}
