import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { LostView } from "@/sky/pages/lost/View";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("Errors");
  return { title: t("lost_meta") };
}

/** What isn't there: an address without a page (`[...slug]`), a briefing or a room that is gone. */
export default LostView;
