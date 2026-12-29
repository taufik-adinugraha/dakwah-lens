import type { Metadata } from "next";

import { DeliverablePage, deliverableMetadata } from "@/sky/pages/deliverable/page-data";

/** One piece of a briefing at the address people share. What it shows: sky/pages/deliverable. */
type Props = PageProps<"/[locale]/d/[brief]/[deliverable]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, brief, deliverable } = await params;
  return deliverableMetadata(locale, brief, deliverable);
}

export default async function Page({ params, searchParams }: Props) {
  const { locale, brief, deliverable } = await params;
  const { print } = await searchParams;
  return <DeliverablePage locale={locale} briefing={brief} part={deliverable} paper={print === "1"} />;
}
