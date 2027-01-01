"use client";

import { useTranslations } from "next-intl";

import { useTextSize } from "@/hooks/useTextSize";
import { TEXT_SIZES } from "@/lib/textSize";

/**
 * "A A": smaller and larger letters, at the head of every page as on the site's reading pages (owner
 * 2026-12-29), and one choice with them (lib/textSize.ts). The two don't grow with the letters, so both stay
 * under the finger; at the end of the row a button stays where it is, so the keyboard keeps its place. The three sizes by name are in the lesson's Pengaturan (components/TextSizeSwitch.tsx).
 */
export function LetterSize() {
  const t = useTranslations("Settings");
  const [size, setSize] = useTextSize();
  const at = TEXT_SIZES.indexOf(size);
  const last = TEXT_SIZES.length - 1;
  return (
    <span className="dua-a" role="group" aria-label={t("group_label")} data-letter-size={size}>
      <button type="button" aria-label={t("smaller")} title={t("smaller")} aria-disabled={at === 0} onClick={() => at > 0 && setSize(TEXT_SIZES[at - 1])} data-letter-size-smaller="">
        A
      </button>
      <button type="button" className="besarkan" aria-label={t("larger")} title={t("larger")} aria-disabled={at === last} onClick={() => at < last && setSize(TEXT_SIZES[at + 1])} data-letter-size-larger="">
        A
      </button>
    </span>
  );
}
