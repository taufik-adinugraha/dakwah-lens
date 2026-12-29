"use client";

import { useTranslations, useLocale } from "next-intl";
import { usePathname } from "next/navigation";

import { ATLAS_URL } from "@/lib/atlas";

import { pageLook, type Part } from "../pages";
import { SkyLink } from "../SkyLink";

/** The five parts of the site. The one a page belongs to is marked, with the small Earth beside it. */
export function Parts() {
  const t = useTranslations("Sky");
  const locale = useLocale();
  const look = pageLook(usePathname());
  const parts: readonly (readonly [Part, string])[] = [
    ["atlas", ATLAS_URL],
    ["video", "/media/video"],
    ["bahan", "/briefings"],
    ["belajar", `/belajar/${locale}`],
    ["kitab", "/kitab"],
  ];
  return (
    <nav className="bagian" aria-label={t("parts")}>
      {parts.map(([part, href]) => {
        const here = look.marked && look.part === part;
        return (
          <SkyLink key={part} href={href} aria-current={here ? "page" : undefined}>
            {here && <canvas className="bumi-kecil" aria-hidden="true" />}
            <span>{t.rich(`part.${part}`, { i: (words) => <i>{words}</i> })}</span>
          </SkyLink>
        );
      })}
    </nav>
  );
}
