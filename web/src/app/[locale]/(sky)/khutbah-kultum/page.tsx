import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/JsonLd";
import { getKhutbahKultumBriefings, getKhutbahKultumWeeks } from "@/lib/briefing-data";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/seo-schema";
import { shared } from "@/lib/share";
import { getLibrary } from "@/lib/site-search";
import { parseWeekParam, wibWeekOf } from "@/lib/week-filter";
import { askedOf, isPlain, isScroll, type Shown } from "@/sky/pages/khutbah-kultum/asked";
import { scriptsOf, weekName } from "@/sky/pages/khutbah-kultum/scripts";
import { LibraryView } from "@/sky/pages/khutbah-kultum/View";

/**
 * The library of all materials. First the two texts visitors come for, khutbah and kultum, as scrolls on a rack: those
 * of one WIB week, the newest by default (?week=2026-12-21), khutbah first (?tab=kultum). Below it every kind there is
 * (?jenis=kajian), by theme (?tema=ekonomi-bisnis) and by its words (?q=utang). Each leads to its own page.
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
  const weeks = await getKhutbahKultumWeeks();
  const wanted = parseWeekParam(query.week);
  const pinned = wanted !== null && weeks.includes(wanted);
  // A week without texts, or one that isn't a week, opens the newest.
  const week = pinned ? wanted : (weeks[0] ?? null);

  const library = await getLibrary(week);
  const themes = library?.themes() ?? [];
  const { scroll, ...choice } = askedOf(query, themes);
  const asked = { ...choice, week };
  const shown = async (): Promise<Shown> => {
    // The scrolls of the week stand in the page already.
    if (isPlain(asked) && isScroll(asked.kind)) return { asked, shelf: null };
    const ip = await getClientIp();
    if (ip && !checkRateLimit(`cari:${ip}`, 240, 60_000).ok) return { asked, shelf: null, trouble: "busy" };
    return library ? { asked, shelf: library.shelf(asked) } : { asked, shelf: null, trouble: "broken" };
  };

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
              numberOfItems: scripts[scroll].length,
              itemListElement: scripts[scroll].map((s, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: s.title ? `${t(`tab_${scroll}`)}: ${s.title} (${s.name})` : `${t(`tab_${scroll}`)} (${s.name})`,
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
        scroll={scroll}
        week={week ? named(week) : null}
        pinned={pinned}
        scripts={scripts}
        others={weeks.filter((w) => w !== week).map(named)}
        shown={await shown()}
        themes={themes}
      />
    </>
  );
}
