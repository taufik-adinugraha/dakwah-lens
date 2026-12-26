import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo";
import { JsonLd } from "@/components/JsonLd";
import { organizationSchema, websiteSchema } from "@/lib/seo-schema";
import { AtlasRooms } from "@/components/landing/AtlasRooms";
import { BelajarWords } from "@/components/landing/BelajarWords";
import { DaleelMoment } from "@/components/landing/DaleelMoment";
import { FirstScreen } from "@/components/landing/FirstScreen";
import { KhutbahList } from "@/components/landing/KhutbahList";
import { KitabDoa } from "@/components/landing/KitabDoa";
import { NewVideos } from "@/components/landing/NewVideos";
import { Support } from "@/components/landing/Support";
import { getWeekKhutbah } from "@/lib/landing-khutbah";
import { newestVideos } from "@/lib/media-videos";

/**
 * The home page: the front of the whole site. The globe and four doors come first (FirstScreen),
 * then one section for each part of the site, all of the same weight (owner 2026-12-26: "mainpage
 * still highlight briefings feature, make it more balance for all feature as well"). A new feature
 * goes inside one of the parts; how the dakwah material is made is told on /how-it-works.
 *
 * Everybody gets the same page, signed in or not: until 2026-12-26 an approved account was sent on
 * to /dashboard, and had to add ?view=marketing to see this one.
 */
export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return { alternates: localeAlternates({ locale, canonicalPath: "" }) };
}

export default async function LandingPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // The khutbah titles and the video feed are kept for an hour; both come back empty when their
  // source fails, and the page opens without them. No other query belongs in this file.
  const [t, tNav, tDaleel, tDonate, videos, khutbah] = await Promise.all([
    getTranslations("Landing"),
    getTranslations("Nav"),
    getTranslations("Daleel"),
    getTranslations("Donate"),
    newestVideos(4),
    getWeekKhutbah(),
  ]);

  return (
    <div className="bg-paper font-body">
      <JsonLd data={[organizationSchema(), websiteSchema()]} />
      <FirstScreen t={t} tNav={tNav} locale={locale} videos={videos} khutbah={khutbah[0]} />
      <NewVideos t={t} videos={videos} />
      <AtlasRooms t={t} locale={locale} />
      <BelajarWords t={t} locale={locale} />
      <KhutbahList t={t} khutbah={khutbah} />
      <KitabDoa t={t} locale={locale} />
      <DaleelMoment t={t} tDaleel={tDaleel} />
      <Support t={t} tDonate={tDonate} />
    </div>
  );
}
