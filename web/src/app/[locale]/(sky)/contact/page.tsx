import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { ContactView } from "@/sky/pages/contact/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t("Contact.page_title"),
    description: t("Share.contact_line"),
    openGraph: shared({ locale, picture: "/contact" }),
    alternates: localeAlternates({ locale, canonicalPath: "/contact" }),
  };
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ContactView />;
}
