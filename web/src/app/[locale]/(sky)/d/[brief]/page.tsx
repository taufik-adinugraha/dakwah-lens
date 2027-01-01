import type { Metadata } from "next";

import { briefingMetadata } from "@/lib/briefing-metadata";
import { BriefingPage } from "@/sky/pages/briefing/page-data";

/** One briefing at the address people share, and the one search engines are told of. `/briefings/[id]` shows the same page;
 *  every briefing has named this address since 2026-08-18, so it has to stay. */
type Props = PageProps<"/[locale]/d/[brief]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, brief } = await params;
  return briefingMetadata(locale, brief);
}

export default async function Page({ params }: Props) {
  const { locale, brief } = await params;
  return <BriefingPage locale={locale} id={brief} />;
}
