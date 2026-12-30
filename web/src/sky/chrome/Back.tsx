"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname } from "next/navigation";

import { backStaysHere } from "@/lib/step-back";

import { address } from "../address";
import { pageLook } from "../pages";

/**
 * The way back, a thin arrow in the header's own row beside the emblem: it goes away and comes back with
 * the header, so it never lies on the page. (The round button it replaces covered the text on a phone.)
 *
 * It does what the browser's own back button does, as long as that stays on this website. For somebody who
 * came from Google, WhatsApp or a shared link it leads to the page above this one (`above` in ../pages.ts),
 * or home. That is also the plain address of the link.
 */
export function Back() {
  const t = useTranslations("App");
  const locale = useLocale();
  const look = pageLook(usePathname());
  if (look.name === "home") return null;
  return (
    <a
      className="balik"
      href={address(look.above ?? "/", locale)}
      aria-label={t("back")}
      title={t("back")}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || !backStaysHere(window)) return;
        e.preventDefault();
        window.history.back();
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 12H5M11 5.5 4.5 12l6.5 6.5" />
      </svg>
    </a>
  );
}
