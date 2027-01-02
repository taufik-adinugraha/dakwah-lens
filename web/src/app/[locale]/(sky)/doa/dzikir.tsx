import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/JsonLd";
import { joinId } from "@/lib/doa";
import { dzikirOf, dzikirPath, type Time } from "@/lib/dzikir";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/seo-schema";
import { shared } from "@/lib/share";
import { DzikirView } from "@/sky/pages/dzikir/View";

/**
 * The page of the dzikir of the morning, and that of the evening: both are made here, at build time. Like the topics of the
 * du'a library their texts are in Indonesian only, so the Indonesian address is the canonical one.
 */
const WORDS: Record<Time, string> = {
  pagi: "dibaca setelah Subuh",
  petang: "dibaca setelah Ashar",
};

function seo(time: Time) {
  const list = dzikirOf(time);
  const name = time === "pagi" ? "Dzikir Pagi" : "Dzikir Petang";
  return {
    title: `${name}: ${list.length} Bacaan Arab, Latin dan Artinya Sesuai Sunnah`,
    description:
      `${list.length} bacaan ${name.toLowerCase()} berurutan, ${WORDS[time]}: tulisan Arab, latin, arti, jumlah bacaan dan ` +
      `sumber haditsnya, dengan audio dan penghitung. Mulai dari ${joinId(list.slice(0, 2).map((d) => d.name))}.`,
  };
}

type Params = { params: Promise<{ locale: string }> };

export const metadataOf =
  (time: Time) =>
  async ({ params }: Params): Promise<Metadata> => {
    const { locale } = await params;
    const { title, description } = seo(time);
    const path = dzikirPath(time);
    return {
      title,
      description,
      alternates: localeAlternates({ locale, canonicalPath: path, hasEn: false, canonicalLocale: "id" }),
      openGraph: shared({ locale, picture: path, title, description }),
    };
  };

export const pageOf = (time: Time) =>
  async function DzikirPage({ params }: Params) {
    const { locale } = await params;
    setRequestLocale(locale);
    const t = await getTranslations({ locale: "id", namespace: "Dzikir" });
    const list = dzikirOf(time);
    const url = `${SITE_URL}/id${dzikirPath(time)}`;
    return (
      <>
        <JsonLd
          data={[
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              name: t(time),
              description: seo(time).description,
              inLanguage: "id",
              url,
              isPartOf: { "@type": "WebSite", name: "Dakwah-Lens", url: SITE_URL },
              mainEntity: {
                "@type": "ItemList",
                itemListOrder: "https://schema.org/ItemListOrderAscending",
                numberOfItems: list.length,
                itemListElement: list.map((d, i) => ({
                  "@type": "ListItem",
                  position: i + 1,
                  name: d.name,
                  url: `${url}#${d.id}`,
                })),
              },
            },
            breadcrumbSchema([
              { name: "Dakwah-Lens", url: `${SITE_URL}/id` },
              { name: "Kumpulan Doa Harian", url: `${SITE_URL}/id/doa` },
              { name: t("title"), url: `${SITE_URL}/id/doa/pagi-petang` },
              { name: t(time), url },
            ]),
          ]}
        />
        <DzikirView time={time} list={list} url={url} />
      </>
    );
  };
