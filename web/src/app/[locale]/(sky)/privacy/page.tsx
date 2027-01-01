import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { PrivacyView } from "@/sky/pages/privacy/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/privacy">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t("Privacy.page_title"),
    description: t("Share.privacy_line"),
    openGraph: shared({ locale, picture: "/privacy" }),
    alternates: localeAlternates({ locale, canonicalPath: "/privacy" }),
  };
}

export default async function PrivacyPage({ params }: PageProps<"/[locale]/privacy">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <PrivacyView />;
}
