import type { useTranslations } from "next-intl";

import { kosakataPathHref } from "@/lib/routes";

import type { FrontData } from "./data";

/** What front.js needs from the page: small things only, all of it travels to the browser. Its texts keep
 *  a "#" where the script puts a number. */
export function scriptData(data: FrontData, t: ReturnType<typeof useTranslations<"Front">>, { locale, path }: { locale: string; path: boolean }) {
  const hole = "#";
  const last = data.levels.at(-1)!.words;
  return {
    /** Where the vocabulary path lives, while it is listed. */
    path: path ? `/belajar/${locale}${kosakataPathHref()}` : null,
    ayat: data.ayat.map(({ n, lesson, exercises }) => ({ n, lesson, exercises })),
    words: data.words.map(({ rank, count, batch, voice }) => ({ rank, count, batch, voice })),
    total: data.totalTokens,
    curve: data.curve,
    levels: data.levels.map(({ n, words, tokens }) => ({ n, words, tokens })),
    batches: data.batches,
    scale: [1, 2, 3, 4].map((k) => (k * last) / 4),
    t: {
      startAyah: t("start_ayah", { n: hole }),
      continueAyah: t("continue_ayah", { n: hole }),
      startWords: t.raw("start_words").replace("{n, number}", hole) as string,
      continueWords: t("continue_words", { level: hole, batch: hole }),
      clickWord: t("click_word"),
      known: t("known"),
      unit: t("graph_unit"),
      of: t("graph_of"),
      howMany: t("how_many"),
    },
  };
}
