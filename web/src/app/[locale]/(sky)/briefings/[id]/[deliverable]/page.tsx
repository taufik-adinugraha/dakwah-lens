import type { Metadata } from "next";

import { DeliverablePage, deliverableMetadata } from "@/sky/pages/deliverable/page-data";

/** The same page as `/d/{briefing}/{part}`, for links from the days when this opened a window on the briefing. */
type Props = PageProps<"/[locale]/briefings/[id]/[deliverable]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id, deliverable } = await params;
  return deliverableMetadata(locale, id, deliverable);
}

export default async function Page({ params }: Props) {
  const { locale, id, deliverable } = await params;
  return <DeliverablePage locale={locale} briefing={id} part={deliverable} twin />;
}
