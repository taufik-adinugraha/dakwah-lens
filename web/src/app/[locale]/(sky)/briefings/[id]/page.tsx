import type { Metadata } from "next";

import { briefingMetadata } from "@/lib/briefing-metadata";
import { BriefingPage } from "@/sky/pages/briefing/page-data";

/** One briefing inside the app: `/briefings/2026-12-24-sosial-keluarga`, or `/briefings/sosial-keluarga` for the newest of
 *  a theme. The same page as `/d/[brief]`, which both name as the one address. */
type Props = PageProps<"/[locale]/briefings/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  return briefingMetadata(locale, id);
}

export default async function Page({ params }: Props) {
  const { locale, id } = await params;
  return <BriefingPage locale={locale} id={id} />;
}
