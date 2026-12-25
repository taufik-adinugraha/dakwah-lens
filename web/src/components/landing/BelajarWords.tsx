import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { KOSAKATA_TOP } from "@/lib/belajar";
import { HubSection } from "./primitives";
import { Reveal } from "./Reveal";

/** Marks a click here in Belajar's anonymous counts (belajar visit-count.ts HERO_UTM; a test there
 *  reads this line). */
const TAG = "utm_source=dakwah-lens&utm_medium=hero";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;

/**
 * Belajar on the home page: the ten words that occur most in the Qur'an, so a visitor learns
 * something before pressing anything. Their share of the text is counted from the word list
 * (lib/belajar.ts, KOSAKATA_LEVELS): 18,733 of 74,608, and 57.5% for the first hundred.
 *
 * Belajar is an app of its own (Caddy routes it), so the links are plain <a>. The learning path
 * exists in Indonesian only: its English address answers 404.
 */
export function BelajarWords({ t, locale }: { t: LandingT; locale: string }) {
  return (
    <HubSection
      title={t("belajar_title")}
      lede={t("belajar_lede")}
      more={{ href: `/belajar/${locale}`, label: t("belajar_all") }}
    >
      <Reveal as="ul" className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 sm:gap-3">
        {KOSAKATA_TOP.map((w, i) => (
          <li
            key={w.ar}
            className={`flex min-h-32 flex-col items-center justify-between rounded-[14px] px-3 pb-3.5 pt-4 text-center text-[#3d2a06] sm:min-h-40 ${
              i === 0 ? "bg-[#ecc878]" : "bg-[#f7ebcd]"
            }`}
          >
            <span lang="ar" dir="rtl" className="font-arabic text-[2.2rem] font-bold leading-[1.5] sm:text-[2.6rem]">
              {w.ar}
            </span>
            <span className="text-[15px] leading-snug">{locale === "en" ? w.en : w.id}</span>
          </li>
        ))}
      </Reveal>
      <Reveal className="mt-6 flex flex-col gap-3 sm:flex-row">
        <a
          href={`/belajar/id/kosakata/bertahap?${TAG}`}
          className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-forest px-6 text-[15px] font-semibold text-paper transition hover:bg-forest-hover"
        >
          {t("belajar_words_cta")}
          <ArrowRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" />
        </a>
        <a
          href={`/belajar/${locale}/quran/al-fatihah/1?${TAG}`}
          className="inline-flex h-12 items-center justify-center rounded-full border-[1.5px] border-forest px-6 text-[15px] font-semibold text-forest transition hover:bg-forest-tint"
        >
          {t("belajar_fatihah_cta")}
        </a>
      </Reveal>
    </HubSection>
  );
}
