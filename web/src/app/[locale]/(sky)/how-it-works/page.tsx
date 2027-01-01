import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { readRiver } from "@/sky/pages/how-it-works/river";
import { HowItWorksView } from "@/sky/pages/how-it-works/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/how-it-works">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t("HowItWorks.page_title"),
    description: t("Share.how_it_works_line"),
    openGraph: shared({ locale, picture: "/how-it-works" }),
    alternates: localeAlternates({ locale, canonicalPath: "/how-it-works" }),
  };
}

export default async function HowItWorksPage({ params }: PageProps<"/[locale]/how-it-works">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <HowItWorksView river={await readRiver()} />;
}
