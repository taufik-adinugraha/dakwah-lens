import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHead, Sheet } from "@/components/frame/PageHead";
import { Star } from "@/components/Star";
import { IntroCard } from "@/components/lesson/IntroCard";
import { MixedText } from "@/components/library/MixedText";
import { AyahDialogProvider } from "@/components/surah/AyahDialog";
import { AyahProgressMark } from "@/components/surah/AyahProgressMark";
import { FactCard } from "@/components/surah/FactCard";
import { Link } from "@/i18n/navigation";
import { availableExercises, exerciseProgressId } from "@/lib/autoplay/exercises";
import { surahNamesFor } from "@/lib/ayat";
import { getSurah, SURAHS } from "@/lib/content";
import { ZERO_HOST } from "@/lib/curriculum";
import { withoutFootnoteMarks } from "@/lib/footnotes";
import { TERMS } from "@/lib/library";
import { quizAyah } from "@/lib/quiz-content";
import { ayahHref, quranHref, surahHref } from "@/lib/routes";
import { alternatesFor } from "@/lib/share";
import { arabicNumber } from "@/lib/star";
import { lessonLookup } from "@/lib/terms";

export const dynamicParams = false;

export function generateStaticParams() {
  return SURAHS.map((s) => ({ surah: s.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/quran/[surah]">): Promise<Metadata> {
  const { locale, surah: slug } = await params;
  const s = getSurah(slug);
  if (!s) return { title: "—" };
  const t = await getTranslations({ locale, namespace: "Seo" });
  // Whether this surah may be indexed is not decided here: the page is prerendered, so the switch that
  // publishes surahs (BELAJAR_SURAHS) is answered per request by the proxy's X-Robots-Tag header and by
  // the sitemap (lib/indexing.ts), which follow it with no rebuild.
  return {
    // "Surah Al-Fatihah: arti per kata …", the words people search with; was the bare name until 2026-12-11.
    title: t("surah_title", { name: s.name_id }),
    description: t("surah", { name: s.name_id, ayat: s.ayat.length }),
    alternates: alternatesFor(locale, surahHref(s.slug)),
  };
}

/**
 * One surah: its ayat as stars on a thread in the sky, each row one link to its lesson; below them, on the
 * reading sheet, what is worth knowing about the surah. One way up, to the list of surahs.
 */
export default async function SurahPage({ params }: PageProps<"/[locale]/quran/[surah]">) {
  const { locale, surah: slug } = await params;
  setRequestLocale(locale);
  const s = getSurah(slug);
  if (!s) notFound();
  const t = await getTranslations("Surah");
  const tb = await getTranslations("Breadcrumb");
  const ti = await getTranslations("Intro");
  const words = s.ayat.reduce((n, a) => n + a.words.length, 0);

  return (
    <div className="[--kolom:52rem]">
      <PageHead
        up={{ href: quranHref(), label: tb("quran") }}
        meta={<MixedText text={t("meta", { ayat: s.ayat.length, words })} />}
        title={
          <span className="flex flex-wrap items-center justify-between gap-x-6">
            <span>
              <span className="sr-only">{t("eyebrow")} </span>
              {s.name_id}
            </span>
            <span lang="ar" dir="rtl" className="quran text-ar-xl">
              {s.name_ar}
            </span>
          </span>
        }
      />

      <div className="kolom-h">
        {/* Lesson zero first, on the page of the surah that hosts it (2026-10-13): before ayah 1,
            outside the numbered list of ayat (it is no ayah). */}
        {ZERO_HOST?.slug === s.slug && (
          <div className="mt-4">
            <IntroCard eyebrow={ti("eyebrow")} title={ti("title")} hint={ti("card_hint")} cta={ti("card_cta")} />
          </div>
        )}
        {/* The ayat, one star under the other on their thread; each row is ONE link to its lesson. */}
        <ol className="untai-turun mt-10">
          {s.ayat.map((a) => (
            <li key={a.loc} className="pb-10">
              <Link href={ayahHref(s.slug, a.ayah)} className="group flex items-start gap-4 sm:gap-6">
                <Star>{arabicNumber(a.ayah)}</Star>
                <span className="min-w-0 flex-1">
                  <span className="sr-only">{t("ayah_label", { n: a.ayah })}</span>
                  <span lang="ar" dir="rtl" className="quran block text-right text-ar-md text-ink sm:text-ar-lg">
                    {a.ar}
                  </span>
                  <span className="mt-2 block text-pretty text-base text-ink group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">
                    <MixedText text={withoutFootnoteMarks(a.translation.text)} />
                  </span>
                  <span className="sr-only">{t("learn_ayah")}</span>
                  {/* A progress key in the learner's storage, not a URL: it
                      stays "{slug}/{ayah}" so saved progress survives the
                      move under /quran. */}
                  <AyahProgressMark
                    ids={availableExercises(quizAyah(s.slug, a.ayah)).map((k) => exerciseProgressId(`${s.slug}/${a.ayah}`, k))}
                  />
                </span>
              </Link>
            </li>
          ))}
        </ol>
        <p className="text-sm text-ink-muted">
          <MixedText text={t("translation_source", { source: s.ayat[0].translation.source_label })} />
        </p>
      </div>

      {s.facts.length > 0 && (
        <Sheet wide>
          <section aria-labelledby="facts">
            <h2 id="facts" className="font-display text-2xl font-medium">
              {t("facts_heading")}
            </h2>
            {/* Each location opens the ayah in the one dialog (operator 2026-10-12); the
                dialog gets the names of the surahs they point into, for its reference. */}
            <AyahDialogProvider names={surahNamesFor(s.facts.flatMap((f) => f.locations))}>
              <div className="@container mt-4">
                <ul className="grid grid-cols-1 gap-x-10 @2xl:grid-cols-2">
                  {s.facts.map((f) => (
                    <li key={f.id}>
                      <FactCard
                        fact={f}
                        lookup={lessonLookup(TERMS, s)}
                        labels={{
                          method: t("fact_method"),
                          where: t("fact_where"),
                          sources: t("sources"),
                        }}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </AyahDialogProvider>
          </section>
        </Sheet>
      )}
    </div>
  );
}
