import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { frontData, type FrontData } from "@/components/front/data";
import { FrontPage } from "@/components/front/FrontPage";
import { FrontScript } from "@/components/front/FrontScript";
import { scriptData } from "@/components/front/scriptData";
import type { SurahContent } from "@/content/schema";
import { comingUnits } from "@/lib/comingUnits";
import { SURAHS } from "@/lib/content";
import { kosakataEnglishOn, kosakataPathListed, visibleSurahs, warisVisible } from "@/lib/features";
import { kosakataAyah, kosakataIndex, kosakataPath } from "@/lib/kosakata";
import { LIBRARY } from "@/lib/library";
import { quizAyah } from "@/lib/quiz-content";
import { hubHref, warisHref } from "@/lib/routes";
import { alternatesFor, shareMetadata } from "@/lib/share";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Hub" });
  const ta = await getTranslations({ locale, namespace: "App" });
  const to = await getTranslations({ locale, namespace: "Og" });
  const title = `${t("heading")} · Dakwah-Lens`;
  return {
    title: { absolute: title },
    description: ta("description"),
    // The canonical address, and hreflang only while every locale is indexed (lib/share.ts).
    alternates: alternatesFor(locale, hubHref()),
    // Share preview with the hub's card (app/[locale]/og/route.ts); og:url = the canonical.
    ...shareMetadata({ locale, path: hubHref(), title, description: ta("description"), imageAlt: to("image_alt") }),
  };
}

/** The verse in which the words one knows light up. */
const VERSE = "2:255";

/** Made once for each surah and language: the files behind it do not change while the server runs. */
const made = new Map<string, FrontData>();
function dataFor(surah: SurahContent, locale: string): FrontData {
  const key = `${surah.slug} ${locale}`;
  let data = made.get(key);
  if (!data) {
    data = frontData({
      surah,
      quizOf: (ayah) => quizAyah(surah.slug, ayah),
      index: kosakataIndex(),
      path: kosakataPath(),
      verse: kosakataAyah(VERSE)!,
      concepts: LIBRARY.concepts,
      locale,
    });
    made.set(key, data);
  }
  return data;
}

/**
 * The front page of Belajar (plan L9; the design approved 2026-12-29): components/front/FrontPage.tsx. This
 * file only gathers what it shows, from the content, and asks the switches (lib/features.ts): they are read
 * per request, so the page renders at request time instead of being prerendered.
 */
export default async function HubPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const published = new Set(await visibleSurahs());
  // Not published yet: the surahs built but hidden, then the curriculum's units with no lessons yet
  // (Ayat Kursi), by their short names (operator 2026-10-14).
  const coming = [...SURAHS.filter((s) => !published.has(s.slug)).map((s) => s.name_id), ...comingUnits().map((u) => u.name)];
  // The list in English is hidden for now (lib/features.ts BELAJAR_KOSAKATA_EN).
  const vocabulary = locale !== "en" || kosakataEnglishOn() ? { path: kosakataPathListed() } : null;
  const showWaris = await warisVisible();
  const tw = showWaris ? await getTranslations("Track") : null;

  // The first published surah, which is Al-Fatihah (lib/content.ts keeps the order).
  const data = dataFor(SURAHS.find((s) => published.has(s.slug)) ?? SURAHS[0], locale);
  const t = await getTranslations("Front");
  return (
    <>
      <FrontPage
        data={data}
        coming={coming}
        vocabulary={vocabulary}
        // Ilmu Waris is hidden for now (operator, 2026-10-10; lib/features.ts). No human review
        // (operator, 2026-10-09), so the chip states what it is, not a review status.
        waris={tw && { href: warisHref.track(), title: tw("hub_title"), chip: tw("chip") }}
      />
      <FrontScript data={scriptData(data, t, { locale, path: vocabulary?.path ?? false })} />
    </>
  );
}
