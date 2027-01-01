import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getSpecialBriefings, getThemeBriefings } from "@/lib/briefing-data";
import { getBriefingHub } from "@/lib/briefing-hub";
import { BRIEFING_LISTED_DAYS } from "@/lib/briefing-listing";
import { localeAwareFormat } from "@/lib/date-id";
import { getRadarOverview, type RadarOverview } from "@/lib/radar-data";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { materials } from "@/sky/pages/briefings/data";
import { BriefingsView } from "@/sky/pages/briefings/View";

// Rendered on demand: the build has no database.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/briefings">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Briefing" });
  const title = t("page_title");
  const description = t("page_description");
  return {
    title,
    description,
    alternates: localeAlternates({ locale, canonicalPath: "/briefings" }),
    openGraph: shared({ locale, picture: "/briefings", title, description }),
  };
}

/** The figures of /radar are kept in memory and usually there at once. Nobody waits for them here: a server
 *  that has just started counts for seconds, and the page is whole without them. */
const RADAR_WAIT_MS = 1500;
const radarIfReady = (): Promise<RadarOverview | null> =>
  Promise.race([
    getRadarOverview().catch(() => null),
    new Promise<null>((done) => setTimeout(done, RADAR_WAIT_MS, null)),
  ]);

/**
 * /briefings: the week's da'wah material. The themes of the newest edition as objects, each with all its
 * pieces on one line (owner 2026-12-26: faster, simpler themes, and none of the pieces left out), then the way
 * into the whole briefing, the week in numbers, the Fiqh and Tafsir articles, and the other themes.
 *
 * The two queries behind the lists read no text; the texts come from memory (lib/briefing-hub.ts).
 */
export default async function BriefingsPage({ params }: PageProps<"/[locale]/briefings">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [{ edition, latest }, special, overview] = await Promise.all([
    getThemeBriefings(),
    getSpecialBriefings(),
    radarIfReady(),
  ]);
  const hub = await getBriefingHub([...edition.values()], special);

  return (
    <BriefingsView
      {...materials({
        edition,
        latest,
        special,
        hub,
        overview,
        now: new Date().getTime(),
        listedDays: BRIEFING_LISTED_DAYS,
        day: (date, options) => localeAwareFormat(date, locale, { timeZone: "Asia/Jakarta", ...options }),
      })}
    />
  );
}
