import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DONATIONS_OPEN } from "@/lib/donations";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { AboutView } from "@/sky/pages/about/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t("About.page_title"),
    description: t("Share.about_line"),
    openGraph: shared({ locale, picture: "/about" }),
    alternates: localeAlternates({ locale, canonicalPath: "/about" }),
  };
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <AboutView donationsOpen={DONATIONS_OPEN} />;
}
