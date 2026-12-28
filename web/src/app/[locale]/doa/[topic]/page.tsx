import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { BookOpen } from "lucide-react";

import { ForestWash } from "@/components/ForestWash";
import { Link } from "@/i18n/navigation";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { shared } from "@/lib/share";
import { breadcrumbSchema } from "@/lib/seo-schema";
import {
  TOPICS,
  getTopic,
  duasForTopic,
  corpusLabel,
  duaAnchor,
  hrCitation,
  sourcesOf,
  joinId,
  type Topic,
} from "@/lib/doa";

/**
 * A du'a topic page — the ranking target of the Halaman Doa track.
 *
 * Fully static: `generateStaticParams` prerenders all 16, since the library
 * is a build-time JSON import that changes rarely.
 *
 * Canonical is pinned to `/id` (`canonicalLocale`) because this content is
 * Indonesian-only. Without pinning, `/en/doa/<topic>` would self-canonicalise
 * while serving the same body — the duplicate-mirror pattern already sitting
 * in GSC as 59 + 12 pages.
 */
export function generateStaticParams() {
  return TOPICS.map((t) => ({ topic: t.slug }));
}

type Props = { params: Promise<{ locale: string; topic: string }> };

/**
 * Title + description, built from the topic's own data: the query people
 * type ("Doa Minta Rezeki"), how many du'a the page holds, and which kitab
 * they come from. "dari Hadits" is in the title because readers add it to
 * the query ("doa minta rezeki dari hadits") and most competing pages carry
 * no source at all.
 */
function topicSeo(t: Topic) {
  const duas = duasForTopic(t.slug);
  const n = duas.length;
  const sources = sourcesOf(duas);
  const named =
    sources.length > 2 ? `${sources.slice(0, 2).join(", ")}, dll.` : joinId(sources);
  return {
    title: `${t.query}: ${n} Doa Arab, Latin dan Artinya dari Hadits`,
    description:
      `${n} doa ${t.lead}: tulisan Arab, bacaan latin dan artinya, ` +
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
    alternates: localeAlternates({
      locale,
      canonicalPath: `/doa/${topic}`,
      hasEn: false,
      canonicalLocale: "id",
    }),
    openGraph: shared({ locale, picture: `/doa/${topic}`, title, description }),
  };
}

export default async function DoaTopicPage({ params }: Props) {
  const { locale, topic } = await params;
  setRequestLocale(locale);

  const t = getTopic(topic);
  if (!t) notFound();
  const duas = duasForTopic(topic);
  if (duas.length === 0) notFound();

  const others = TOPICS.filter((x) => x.slug !== topic);

  // CollectionPage + ItemList: this is a curated set of works, not one article.
  // Each item points at its own anchor on this page: there are no per-du'a
  // pages (docs/doa-pages-plan.md §3).
  const url = `${SITE_URL}/id/doa/${topic}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: t.query,
      description: topicSeo(t).description,
      inLanguage: "id",
      url,
      isPartOf: { "@type": "WebSite", name: "Dakwah-Lens", url: SITE_URL },
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: duas.length,
        itemListElement: duas.map((d, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: `${t.query} (${hrCitation(d)})`,
          url: `${url}#${duaAnchor(d)}`,
        })),
      },
    },
    breadcrumbSchema([
      { name: "Dakwah-Lens", url: `${SITE_URL}/id` },
      { name: "Kumpulan Doa Harian", url: `${SITE_URL}/id/doa` },
      { name: t.query, url },
    ]),
  ];

  return (
    <div className="relative isolate overflow-hidden bg-paper font-body text-ink">
      <ForestWash />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <article className="mx-auto max-w-3xl px-5 py-14 sm:py-20">
        {/* Visible twin of the BreadcrumbList above: back to the index. */}
        <p className="font-mono text-xs uppercase tracking-widest text-ink/50">
          <Link href="/doa" className="hover:text-forest">
            Pustaka Doa
          </Link>
        </p>
        <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">
          {t.query}
        </h1>

        <p className="mt-5 text-base leading-relaxed text-ink/80">
          Berikut {duas.length} doa {t.lead}, lengkap dengan tulisan Arab,
          bacaan latin, dan terjemahannya. Semua doa di halaman ini diambil
          dari kitab hadits — setiap doa dicantumkan rujukannya agar bisa
          ditelusuri sendiri, bukan sekadar disalin tanpa sumber.
        </p>

        {/* 31 citations are shared by 2-5 DISTINCT du'a (different fragments
            of one hadith), so `citation` is not a unique key — React would
            collapse siblings. Index-suffixed. */}
        <ol className="mt-10 space-y-10">
          {duas.map((d, i) => (
            <li
              key={`${d.citation}-${i}`}
              id={duaAnchor(d)}
              className="scroll-mt-24 border-t border-ink/10 pt-8"
            >
              <p
                dir="rtl"
                lang="ar"
                className="text-right font-arabic text-2xl leading-loose text-ink"
              >
                {d.arabic}
              </p>
              {d.transliteration ? (
                <p className="mt-4 text-sm italic leading-relaxed text-ink/70">
                  {d.transliteration}
                </p>
              ) : null}
              <p className="mt-3 text-base leading-relaxed text-ink/90">
                “{d.translation_id}”
              </p>
              <p className="mt-3 font-mono text-xs text-ink/55">
                {corpusLabel(d.corpus)} — {d.citation}
              </p>
            </li>
          ))}
        </ol>

        <section className="mt-16 border-t border-ink/10 pt-8">
          <h2 className="font-display text-xl text-ink">Doa lainnya</h2>
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {others.map((o) => (
              <li key={o.slug}>
                <Link
                  href={`/doa/${o.slug}`}
                  className="text-sm text-forest underline-offset-4 hover:underline"
                >
                  {o.query}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <p className="mt-12 flex items-start gap-2 text-xs leading-relaxed text-ink/55">
          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            Teks Arab dan terjemahan diambil dari kitab hadits yang dirujuk.
            Bacaan latin disediakan sebagai alat bantu, bukan pengganti belajar
            membaca Arab dari guru.
          </span>
        </p>
      </article>
    </div>
  );
}
