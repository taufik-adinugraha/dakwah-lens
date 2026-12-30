"use client";

import { useTranslations } from "next-intl";

import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { above } from "@/lib/above";
import { hubHref } from "@/lib/routes";
import { backStaysHere } from "@/sky/lib/step-back";

import { BackDrawing } from "./BackDrawing";

/**
 * The way back in the header, as on every page of the site (web/src/sky/chrome/Back.tsx): it does what the
 * browser's own back button does, as long as that stays on this website. For somebody who came from Google,
 * WhatsApp or a shared link it leads to the page above this one (lib/above.ts), which is also its address.
 */
export function BackArrow() {
  const t = useTranslations("App");
  const router = useRouter();
  const up = above(usePathname());
  return (
    <Link
      className="balik"
      href={up}
      prefetch={up === hubHref() ? false : undefined}
      aria-label={t("back")}
      title={t("back")}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || !backStaysHere(window)) return;
        e.preventDefault();
        router.back();
      }}
    >
      <BackDrawing />
    </Link>
  );
}
