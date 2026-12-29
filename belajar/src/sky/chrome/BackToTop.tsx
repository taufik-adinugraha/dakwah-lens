"use client";

import { useTranslations } from "next-intl";

import { Arrow } from "./Marks";

/** Shown by css (styles/chrome.css) once the reader is far down and on the way up again, so it never
 *  stands in the way of reading on. */
export function BackToTop() {
  const t = useTranslations("App");
  return (
    <button
      type="button"
      className="arah ke-atas"
      aria-label={t("back_to_top")}
      title={t("back_to_top")}
      onClick={() => {
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
      }}
    >
      <Arrow to="up" />
    </button>
  );
}
