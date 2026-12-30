import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHead } from "@/components/frame/PageHead";
import { Star } from "@/components/Star";
import { IntroCard } from "@/components/lesson/IntroCard";
import { MixedText } from "@/components/library/MixedText";
import { MainSiteBridge } from "@/components/MainSiteBridge";
import { Link } from "@/i18n/navigation";
import { comingUnits } from "@/lib/comingUnits";
import { SURAHS } from "@/lib/content";
import { CURRICULUM, introOpen } from "@/lib/curriculum";
import { visibleSurahs } from "@/lib/features";
import { surahNamesFor } from "@/lib/ayat";
import { ayahHref, curriculumHref, rumusHref, surahHref } from "@/lib/routes";
import { alternatesFor, shareMetadata } from "@/lib/share";
import { arabicNumber } from "@/lib/star";

/** This page's path, lib/routes.ts quranHref() (src/lib/share.test.ts holds them equal), for
 *  its canonical address and its share card. */
const TRACK_PATH = "/quran";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/quran">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Quran" });
  const ta = await getTranslations({ locale, namespace: "App" });
  const to = await getTranslations({ locale, namespace: "Og" });
  return {
    title: t("title"),
    description: t("intro"),
    // The canonical address, and hreflang only while every locale is indexed (lib/share.ts).
    alternates: alternatesFor(locale, TRACK_PATH),
    // Share preview with the track's card (quran/og/route.ts); og:url = the canonical.
    ...shareMetadata({
      locale,
      path: TRACK_PATH,
      title: ta("title_template").replace("%s", t("title")),
      description: t("intro"),
      imageAlt: to("image_alt"),
    }),
  };
}

/**
 * Landing page of the Qur'anic Arabic track (plan L9, L13): what
 * the track is, the surahs available now, how a lesson works and how the
 * material is built. All of it stands in the sky (owner 2026-12-29): the introduction with the one golden
 * button, each open surah with its ayat as stars, as on the front page.
 * Al-Fatihah first (operator, 2026-10-10: "show cards for other surah as
 * 'segera hadir', but not clickable"; plan L14): a surah BELAJAR_SURAHS does
 * not publish (lib/features.ts) is only named, under "Segera hadir". The switch
 * is read per request, so this page renders at request time.
 * Under the surahs, one short block introduces the basic curriculum and links
 * to its page (operator, 2026-10-13: "we should also explain this curriculum
 * in the page"; plan L30): its two figures are counted from
 * content/curriculum.json, and it names no surah but the file's last unit.
 */
export default async function QuranTrackPage({ params }: PageProps<"/[locale]/quran">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Quran");
  // The hub owns the status labels, so the hub card and this page show the
  // same words for the same state.
  const tl = await getTranslations("Lesson");
  const published = new Set(await visibleSurahs());
  const available = SURAHS.filter((s) => published.has(s.slug));
  const coming = SURAHS.filter((s) => !published.has(s.slug));
  const wordsOf = (s: (typeof SURAHS)[number]) => s.ayat.reduce((n, a) => n + a.words.length, 0);

  // Authored per surah; a surah without an estimate shows only its counts.
  const pace: Record<string, string> = { "al-fatihah": t("fatihah_pace") };

  const steps = [t("how_1"), t("how_2"), t("how_3")];
  const principles = [
    { title: t("p1_title"), body: t("p1_body") },
    { title: t("p2_title"), body: t("p2_body") },
    { title: t("p3_title"), body: t("p3_body") },
  ];
  const ti = await getTranslations("Intro");
  // The curriculum block: the most new steps any lesson teaches and the unit the basic level
  // ends with, both read from the file.
  const maxNew = CURRICULUM.lessons.reduce((n, l) => Math.max(n, l.steps.length), 0);
  const lastUnit = CURRICULUM.units.find((u) => u.id === CURRICULUM.lessons.at(-1)?.unit)?.name ?? "";
  // The curriculum's units with no lessons of their own yet (Ayat Kursi), listed as "Segera hadir"
  // after the surahs (operator 2026-10-14: "write as ayat kursi (albaqarah: XXX)"): the surah's
  // name and the ayah number come from the data.
  const comingUnit = comingUnits().map((u) => {
    const surah = surahNamesFor([`${u.surah}:${u.ayah ?? 1}`])[String(u.surah)];
    return { ...u, label: surah && u.ayah !== null ? t("coming_unit", { name: u.name, surah, ayah: u.ayah }) : u.name };
  });

  return (
    <div className="[--kolom:56rem]">
      {/* Copy naming surahs goes through MixedText: "Al-Qur'an", "Al-Fatihah"
          are never cut at the hyphen, "·" never starts a line (line breaks,
          operator 2026-10-10). */}
      <PageHead title={<MixedText text={t("title")} />}>
        <p className="mt-3 max-w-prose text-pretty text-lg">
          <MixedText text={t("intro")} />
        </p>
      </PageHead>

      <section className="kolom-h mt-10" aria-labelledby="start">
        <h2 id="start" className="sr-only">
          {t("start_heading")}
        </h2>
        <ul className="space-y-10">
          {/* Lesson zero first (2026-10-13): the lesson with no ayah that opens the course. */}
          {introOpen(published) && (
            <li>
              <IntroCard eyebrow={ti("eyebrow")} title={ti("title")} hint={ti("card_hint")} cta={ti("card_cta")} />
            </li>
          )}
          {available.map((s) => (
            <li key={s.slug} data-surah={s.slug}>
              <Link href={surahHref(s.slug)} className="group block">
                <span className="flex flex-wrap items-center justify-between gap-x-6">
                  <span className="font-display text-3xl text-ink group-hover:underline group-hover:decoration-1 group-hover:underline-offset-8">{s.name_id}</span>
                  <span lang="ar" dir="rtl" className="quran text-ar-lg text-ink sm:text-ar-xl">
                    {s.name_ar}
                  </span>
                </span>
                <span className="block text-base text-ink-muted">
                  <MixedText text={[t("surah_meta", { ayat: s.ayat.length, words: wordsOf(s) }), pace[s.slug]].filter(Boolean).join(" · ")} />
                </span>
              </Link>
              {/* Straight to any ayah: its star, as on the front page. */}
              <nav aria-label={t("ayat_nav", { name: s.name_id })}>
                <ul className="untai mt-4 flex flex-wrap gap-1.5 sm:gap-4">
                  {s.ayat.map((a) => (
                    <li key={a.loc}>
                      <Link href={ayahHref(s.slug, a.ayah)} className="block">
                        <Star>{arabicNumber(a.ayah)}</Star>
                        <span className="sr-only">{tl("ayah", { n: a.ayah })}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </li>
          ))}
        </ul>

        {/* What is not published yet: no link, nothing to focus or click, and the words "Segera hadir". A unit
            with no lessons of its own has its own attribute (not data-coming-soon, one per hidden SURAH). */}
        {coming.length + comingUnit.length > 0 && (
          <div className="mt-12">
            <h2 className="text-base text-ink-muted">{t("coming_soon")}</h2>
            <ul className="mt-1 flex flex-wrap items-center gap-x-8 gap-y-1 text-ink-muted">
              {coming.map((s) => (
                <li key={s.slug} data-coming-soon={s.slug} className="flex items-center gap-x-3">
                  <span className="font-display text-xl">{s.name_id}</span>
                  <span lang="ar" dir="rtl" className="quran text-ar-sm">
                    {s.name_ar}
                  </span>
                  <span className="sr-only">{t("coming_soon")}</span>
                </li>
              ))}
              {comingUnit.map((u) => (
                <li key={u.id} data-coming-unit={u.id}>
                  <span className="font-display text-xl">
                    <MixedText text={u.label} />
                  </span>
                  <span className="sr-only">{t("coming_soon")}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* The basic curriculum, in one short block with ONE link (plan L30), and beside it the cheat sheet
          (plan L32): one sentence and ONE link. */}
      <div className="@container kolom-h mt-16">
        <div className="grid gap-x-14 gap-y-10 @2xl:grid-cols-2">
          <section aria-labelledby="curriculum">
            <h2 id="curriculum" className="font-display text-2xl">
              {t("curriculum_heading")}
            </h2>
            <p className="mt-2 max-w-prose text-pretty text-base">
              <MixedText text={t("curriculum_body", { max: maxNew, last: lastUnit })} />
            </p>
            <Link href={curriculumHref()} data-curriculum-link="" className="taut mt-2">
              {t("curriculum_link")}
            </Link>
          </section>
          <section aria-labelledby="rumus">
            <h2 id="rumus" className="font-display text-2xl">
              {t("rumus_heading")}
            </h2>
            <p className="mt-2 max-w-prose text-pretty text-base">
              <MixedText text={t("rumus_body")} />
            </p>
            <Link href={rumusHref()} data-rumus-link="" className="taut mt-2">
              {t("rumus_link")}
            </Link>
          </section>
        </div>
      </div>

      {/* "Cara belajarnya" and "Cara kami menyusun materi" fold away (operator 2026-10-14:
          "make these sections collapsable"), closed until opened. The heading stays a real h2, inside its
          summary. */}
      <div className="kolom-h mt-14">
        <section aria-labelledby="how">
          <details className="border-t border-hairline">
            <summary className="disclosure-row min-h-14!">
              <h2 id="how" className="text-lg font-normal">
                {t("how_heading")}
              </h2>
              <ChevronDown aria-hidden className="chev h-5 w-5 shrink-0" />
            </summary>
            <ol className="max-w-prose list-decimal space-y-3 pt-1 pb-6 pl-6 text-base">
              {steps.map((step) => (
                <li key={step} className="pl-1">
                  <MixedText text={step} />
                </li>
              ))}
            </ol>
          </details>
        </section>

        <section aria-labelledby="principles">
          <details className="border-y border-hairline">
            <summary className="disclosure-row min-h-14!">
              <h2 id="principles" className="text-lg font-normal">
                {t("principles_heading")}
              </h2>
              <ChevronDown aria-hidden className="chev h-5 w-5 shrink-0" />
            </summary>
            {/* Container query, not a media query: columns collapse as the
                learner's text size grows (senior-ux.md §3.4). */}
            <div className="@container pt-1 pb-6">
              <ul className="grid gap-x-10 gap-y-6 @3xl:grid-cols-3">
                {principles.map(({ title, body }) => (
                  <li key={title} className="max-w-prose">
                    <p className="font-display text-xl">
                      <MixedText text={title} />
                    </p>
                    <p className="mt-1 text-base">
                      <MixedText text={body} />
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </details>
          {/* One line to the main site's kitab search, under the principles
              (operator, 2026-10-10): the next step for a reader who wants the
              texts themselves. */}
          <MainSiteBridge id="track" className="mt-6" />
        </section>
      </div>
    </div>
  );
}
