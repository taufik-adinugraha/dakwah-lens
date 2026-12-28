import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";

import { ForestWash } from "@/components/ForestWash";
import { Link } from "@/i18n/navigation";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { shared } from "@/lib/share";
import { breadcrumbSchema } from "@/lib/seo-schema";
import { TOPICS, DUAS, duasForTopic } from "@/lib/doa";

/** Index for the du'a topic pages. See `docs/doa-pages-plan.md`. */
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const title = `Kumpulan Doa Harian dari Hadits: Arab, Latin dan Artinya`;
  const description =
    `${DUAS.length} doa dari kitab hadits, dikelompokkan per tema: rezeki, ` +
    `ampunan, perlindungan, kesembuhan, dan lainnya. Lengkap dengan tulisan ` +
    `Arab, latin, terjemahan, dan rujukan haditsnya.`;
  return {
    title,
    description,
    alternates: localeAlternates({
      locale,
      canonicalPath: "/doa",
      hasEn: false,
      canonicalLocale: "id",
    }),
    openGraph: shared({ locale, picture: "/doa", title, description }),
  };
}

export default async function DoaIndexPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  // The index had no structured data; the topic pages did. CollectionPage
  // listing the 16 topic pages + a breadcrumb, same shapes as theirs.
  const url = `${SITE_URL}/id/doa`;
  const jsonLd = [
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
      <section className="mx-auto max-w-3xl px-5 py-14 sm:py-20">
        <p className="font-mono text-xs uppercase tracking-widest text-ink/50">
          Pustaka Doa
        </p>
        <h1 className="mt-3 font-display text-3xl leading-tight text-ink sm:text-4xl">
          Kumpulan Doa Harian
        </h1>
        <p className="mt-5 text-base leading-relaxed text-ink/80">
          {DUAS.length} doa yang bersumber dari kitab hadits, dikelompokkan
          menurut kebutuhan sehari-hari. Setiap doa disertai tulisan Arab,
          bacaan latin, terjemahan, dan rujukan haditsnya — supaya bisa
          ditelusuri sendiri.
        </p>

        <ul className="mt-10 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {TOPICS.map((t) => (
            <li key={t.slug} className="border-t border-ink/10 pt-4">
              <Link href={`/doa/${t.slug}`} className="group block">
                <span className="font-display text-lg text-ink group-hover:text-forest">
                  {t.query}
                </span>
                <span className="mt-1 block text-sm text-ink/60">
                  {duasForTopic(t.slug).length} doa · {t.lead}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-12 border-t border-ink/10 pt-6 text-sm leading-relaxed text-ink/70">
          Mencari dalil lain, tafsir, atau penjelasan fiqh?{" "}
          <Link href="/kitab" className="font-semibold text-forest underline">
            Telusuri Pustaka Kitab
          </Link>
          , tempat setiap kutipan bisa ditelusuri sampai ke sumber aslinya.
        </p>
      </section>
    </div>
  );
}
