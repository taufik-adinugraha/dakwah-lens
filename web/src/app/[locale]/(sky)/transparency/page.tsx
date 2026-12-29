import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { db, schema } from "@/db";
import { DONATIONS_OPEN } from "@/lib/donations";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { booksOf } from "@/sky/pages/transparency/books";
import { TransparencyView } from "@/sky/pages/transparency/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/transparency">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return {
    title: t("Transparency.page_title"),
    description: t("Share.transparency_line"),
    openGraph: shared({ locale, picture: "/transparency" }),
    alternates: localeAlternates({ locale, canonicalPath: "/transparency" }),
  };
}

export default async function TransparencyPage({ params }: PageProps<"/[locale]/transparency">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { donations, manualCosts } = schema;
  // Both tables grow by a few rows a month: all of them, and every sum is made here.
  const [given, costs] = await Promise.all([
    db
      .select({
        receivedAt: donations.receivedAt,
        amountIdr: donations.amountIdr,
        donor: donations.donor,
        isAnonymous: donations.isAnonymous,
        channel: donations.channel,
      })
      .from(donations)
      .orderBy(desc(donations.receivedAt)),
    db.select({ periodStart: manualCosts.periodStart, amountIdr: manualCosts.amountIdr }).from(manualCosts),
  ]);
  return <TransparencyView books={booksOf(given, costs)} donationsOpen={DONATIONS_OPEN} />;
}
