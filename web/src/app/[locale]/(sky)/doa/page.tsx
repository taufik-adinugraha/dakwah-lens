import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/JsonLd";
import { PUBLISHED, TOPICS } from "@/lib/doa";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/seo-schema";
import { shared } from "@/lib/share";
import { lanterns } from "@/sky/pages/doa/topics";
import { DoaView } from "@/sky/pages/doa/View";

/** The du'a library: its sixteen topics, and a search through all of them. See `docs/doa-pages-plan.md`. */
type Props = PageProps<"/[locale]/doa">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const title = `Kumpulan Doa Harian dari Hadits: Arab, Latin dan Artinya`;
  const description =
    `${PUBLISHED.length} doa dari kitab hadits, dikelompokkan per tema: rezeki, ` +
    `ampunan, perlindungan, kesembuhan, dan lainnya. Lengkap dengan tulisan ` +
    `Arab, latin, terjemahan, dan rujukan haditsnya.`;
  return {
    title,
    description,
    // The du'a and their meanings are in Indonesian only.
    alternates: localeAlternates({ locale, canonicalPath: "/doa", hasEn: false, canonicalLocale: "id" }),
    openGraph: shared({ locale, picture: "/doa", title, description }),
  };
}

export default async function DoaPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const url = `${SITE_URL}/id/doa`;
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: "Kumpulan Doa Harian",
            inLanguage: "id",
            url,
            isPartOf: { "@type": "WebSite", name: "Dakwah-Lens", url: SITE_URL },
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: TOPICS.length,
              itemListElement: TOPICS.map((t, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: t.query,
                url: `${url}/${t.slug}`,
              })),
            },
          },
          breadcrumbSchema([
            { name: "Dakwah-Lens", url: `${SITE_URL}/id` },
            { name: "Kumpulan Doa Harian", url },
          ]),
        ]}
      />
      <DoaView topics={lanterns()} total={PUBLISHED.length} />
    </>
  );
}
