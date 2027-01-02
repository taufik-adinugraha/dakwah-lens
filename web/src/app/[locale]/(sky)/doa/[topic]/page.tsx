import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/JsonLd";
import { anchorsOf, duasForTopic, getTopic, hrCitation, joinId, sourceName, sourcesOf, TOPICS, type Topic } from "@/lib/doa";
import { doaVoice } from "@/lib/doa-voice";
import { DZIKIR_TOPIC } from "@/lib/dzikir";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/seo-schema";
import { shared } from "@/lib/share";
import { DoaTopicView } from "@/sky/pages/doa-topic/View";
import { lanterns } from "@/sky/pages/doa/topics";

/**
 * One topic of the du'a library, what people search for: "doa minta rezeki". The library is a file of the build, so all
 * are made at build time; that of the dzikir has a page of its own (../pagi-petang).
 *
 * The canonical address is the Indonesian one: these texts are in Indonesian only, and /en/doa/<topic> has the same body.
 */
export function generateStaticParams() {
  return TOPICS.filter((t) => t.slug !== DZIKIR_TOPIC).map((t) => ({ topic: t.slug }));
}

type Props = PageProps<"/[locale]/doa/[topic]">;

/**
 * Title and description from the topic's own data: what people type ("Doa Minta Rezeki"), how many du'a there are, and
 * which kitab they come from. "dari Hadits" is in the title because readers add it to their search, and most other
 * pages name no source.
 */
function topicSeo(t: Topic) {
  const duas = duasForTopic(t.slug);
  const sources = sourcesOf(duas);
  const named = sources.length > 2 ? `${sources.slice(0, 2).join(", ")}, dll.` : joinId(sources);
  return {
    title: `${t.query}: ${duas.length} Doa Arab, Latin dan Artinya dari Hadits`,
    description:
      `${duas.length} doa ${t.lead}: tulisan Arab, bacaan latin dan artinya, ` +
      `masing-masing dengan nomor haditsnya (${named}).`,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, topic } = await params;
  const t = getTopic(topic);
  if (!t) return { title: { absolute: "Dakwah-Lens" } };
  const { title, description } = topicSeo(t);
  return {
    title,
    description,
    alternates: localeAlternates({ locale, canonicalPath: `/doa/${topic}`, hasEn: false, canonicalLocale: "id" }),
    openGraph: shared({ locale, picture: `/doa/${topic}`, title, description }),
  };
}

export default async function DoaTopicPage({ params }: Props) {
  const { locale, topic } = await params;
  setRequestLocale(locale);

  const topics = lanterns();
  const t = getTopic(topic);
  const lantern = topics.find((l) => l.slug === topic);
  if (!t || !lantern?.count) notFound();
  const duas = duasForTopic(topic);

  const url = `${SITE_URL}/id/doa/${topic}`;
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "CollectionPage",
            name: t.query,
            description: topicSeo(t).description,
            inLanguage: "id",
            url,
            isPartOf: { "@type": "WebSite", name: "Dakwah-Lens", url: SITE_URL },
            // A du'a has no page of its own: each one is a place on this page.
            mainEntity: {
              "@type": "ItemList",
              numberOfItems: duas.length,
              itemListElement: duas.map((d, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: `${t.query} (${joinId(d.entries.map(hrCitation))})`,
                url: `${url}#${anchorsOf(d)[0]}`,
              })),
            },
          },
          breadcrumbSchema([
            { name: "Dakwah-Lens", url: `${SITE_URL}/id` },
            { name: "Kumpulan Doa Harian", url: `${SITE_URL}/id/doa` },
            { name: t.query, url },
          ]),
        ]}
      />
      <DoaTopicView
        topic={lantern}
        topics={topics}
        url={url}
        duas={duas.map((d) => ({
          anchors: anchorsOf(d),
          arabic: d.arabic,
          latin: d.transliteration,
          meaning: d.translation_id,
          voice: doaVoice(anchorsOf(d)[0], d.arabic),
          sources: d.entries.map((e) => ({ name: sourceName(e), citation: e.citation })),
        }))}
      />
    </>
  );
}
