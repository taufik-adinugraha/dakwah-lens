import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/JsonLd";
import { getKhutbahKultumBriefings, getKhutbahKultumWeeks } from "@/lib/briefing-data";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/seo-schema";
import { shared } from "@/lib/share";
import { parseWeekParam, wibWeekOf } from "@/lib/week-filter";
import { scriptsOf, weekName } from "@/sky/pages/khutbah-kultum/scripts";
import { LibraryView } from "@/sky/pages/khutbah-kultum/View";

/**
 * Khutbah and kultum: the two texts visitors come for, lifted out of the briefings onto one page. All of one WIB week,
 * the newest by default (?week=2026-12-21), khutbah first (?tab=kultum); each leads to its own page under /d.
 */

// Week and kind come from the address, and the texts from the database.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[locale]/khutbah-kultum">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "KhutbahKultum" });
  const title = t("meta_title");
  const description = t("meta_description");
  return {
    title,
    description,
    // Another week or the other kind is another view of the same page.
    alternates: localeAlternates({ locale, canonicalPath: "/khutbah-kultum" }),
    openGraph: shared({ locale, picture: "/khutbah-kultum", title, description }),
  };
}

export default async function KhutbahKultumPage({ params, searchParams }: PageProps<"/[locale]/khutbah-kultum">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const query = await searchParams;
  const kind = query.tab === "kultum" ? "kultum" : "khutbah";

  const weeks = await getKhutbahKultumWeeks();
  const asked = parseWeekParam(query.week);
  const pinned = asked !== null && weeks.includes(asked);
  // A week without texts, or one that isn't a week, opens the newest.
  const week = pinned ? asked : (weeks[0] ?? null);

  const briefings = week ? await getKhutbahKultumBriefings(week) : [];
  const scripts = {
    khutbah: scriptsOf(briefings, "khutbah", locale),
    kultum: scriptsOf(briefings, "kultum", locale),
  };
  const thisWeek = wibWeekOf(new Date());
  const named = (start: string) => ({ start, name: weekName(start, locale), now: start === thisWeek });

  const t = await getTranslations("KhutbahKultum");
  const url = `${SITE_URL}/${locale}/khutbah-kultum`;
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: t("heading"),
            description: t("meta_description"),
            inLanguage: locale,
            url,
            isPartOf: { "@type": "WebSite", name: "Dakwah-Lens", url: SITE_URL },
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: scripts[kind].length,
              itemListElement: scripts[kind].map((s, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: s.title ? `${t(`tab_${kind}`)}: ${s.title} (${s.name})` : `${t(`tab_${kind}`)} (${s.name})`,
                url: `${SITE_URL}/${locale}${s.href}`,
              })),
            },
          },
          breadcrumbSchema([
            { name: "Dakwah-Lens", url: `${SITE_URL}/${locale}` },
            { name: t("heading"), url },
          ]),
        ]}
      />
      <LibraryView
        kind={kind}
        week={week ? named(week) : null}
        pinned={pinned}
        scripts={scripts}
        others={weeks.filter((w) => w !== week).map(named)}
      />
    </>
  );
}
