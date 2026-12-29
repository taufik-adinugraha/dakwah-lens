import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BackLink } from "@/components/BackLink";
import { SkyGlow } from "@/components/SkyGlow";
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
 * One surah: its ayat, each one whole-card link to its lesson. Design pass
 * (operator, 2026-10-10): the forest glow of the track and lesson pages
 * behind it, and one small "‹ Al-Qur'an" link instead of the breadcrumb
 * (the header's "Belajar" is the way back to the hub).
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
    <div className="relative isolate">
      <SkyGlow />
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
        <BackLink href={quranHref()} label={tb("quran")} />
        <header className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-forest">{t("eyebrow")}</p>
            <h1 className="mt-1 font-display text-4xl font-medium">{s.name_id}</h1>
            <p className="mt-1 text-base text-ink-muted">
              <MixedText text={t("meta", { ayat: s.ayat.length, words })} />
            </p>
          </div>
          <p lang="ar" dir="rtl" className="quran text-ar-xl text-ink">
            {s.name_ar}
          </p>
        </header>

        {/* Lesson zero first, on the page of the surah that hosts it (2026-10-13): before ayah 1,
            outside the numbered list of ayat (it is no ayah). */}
        {ZERO_HOST?.slug === s.slug && (
          <div className="mt-8">
            <IntroCard eyebrow={ti("eyebrow")} title={ti("title")} hint={ti("card_hint")} cta={ti("card_cta")} />
          </div>
        )}
        <ol className={ZERO_HOST?.slug === s.slug ? "mt-4 space-y-4" : "mt-8 space-y-4"}>
          {s.ayat.map((a) => (
            <li key={a.loc}>
              <Link
                href={ayahHref(s.slug, a.ayah)}
                className="glow-card block p-5"
              >
                <div className="flex items-start gap-3 sm:gap-4">
                  <span className="mt-2 inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-paper-deep px-2 text-sm font-semibold text-ink-muted">
                    <span className="sr-only">{t("ayah_label", { n: a.ayah })}</span>
                    <span aria-hidden="true">{a.ayah}</span>
                  </span>
                  <p lang="ar" dir="rtl" className="quran min-w-0 flex-1 text-ar-md text-ink sm:text-ar-lg">
                    {a.ar}
                  </p>
                </div>
                <p className="mt-3 text-pretty text-base text-ink sm:pl-13">
                  <MixedText text={withoutFootnoteMarks(a.translation.text)} />
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 sm:pl-13">
                  {/* A progress key in the learner's storage, not a URL: it
                      stays "{slug}/{ayah}" so saved progress survives the
                      move under /quran. */}
                  <AyahProgressMark
                    ids={availableExercises(quizAyah(s.slug, a.ayah)).map((k) => exerciseProgressId(`${s.slug}/${a.ayah}`, k))}
                  />
                  <span className="inline-flex items-center gap-1.5 text-base font-semibold text-action">
                    {t("learn_ayah")}
                    <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0" />
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-sm text-ink-muted">
          <MixedText text={t("translation_source", { source: s.ayat[0].translation.source_label })} />
        </p>

        {s.facts.length > 0 && (
          <section className="mt-12" aria-labelledby="facts">
            <h2 id="facts" className="font-display text-2xl font-medium">
              {t("facts_heading")}
            </h2>
            {/* Each location chip opens the ayah in the one dialog (operator 2026-10-12); the
                dialog gets the names of the surahs the chips point into, for its reference. */}
            <AyahDialogProvider names={surahNamesFor(s.facts.flatMap((f) => f.locations))}>
              <div className="@container mt-4">
                <ul className="grid grid-cols-1 gap-4 @2xl:grid-cols-2">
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
        )}

      </div>
    </div>
  );
}
