import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { TERMS_UPDATED_AT } from "@/lib/terms-version";
import { TermsView } from "@/sky/pages/terms/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/terms">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t("Terms.page_title"),
    description: t("Share.terms_line"),
    openGraph: shared({ locale, picture: "/terms" }),
    alternates: localeAlternates({ locale, canonicalPath: "/terms" }),
  };
}

export default async function TermsPage({ params }: PageProps<"/[locale]/terms">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const updated = new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(TERMS_UPDATED_AT);
  return <TermsView updated={updated} />;
}
