import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";

/** The five parts of the site, in the order of web/src/sky/chrome/Parts.tsx. */
const PARTS = [
  ["atlas", "/atlas/"],
  ["video", "/media/video"],
  ["bahan", "/briefings"],
  ["belajar", null],
  ["kitab", "/kitab"],
] as const;

/**
 * The header of the whole website, with Belajar marked: the way back, the emblem, the five parts, search and
 * progress. On a phone the five names stand at the bottom of the screen. Every page of Belajar has it
 * (owner 2026-12-30: "same top, bottom bar and buttons everywhere"), so nobody thinks they have left the site.
 *
 * `back` is the arrow: on the front page its script answers it, elsewhere <BackArrow />. `front`: the page is
 * Belajar's front page itself, which the marked name leads to.
 */
export function SiteHeader({ back, front = false }: { back: ReactNode; front?: boolean }) {
  const t = useTranslations("Sky");
  const locale = useLocale();
  const small = { i: (words: ReactNode) => <i>{words}</i> };
  return (
    <header className="atas" data-zone="header">
      {back}
      <SkyLink className="nama" href="/" data-brand="">
        <img src="/belajar/langit/emblem-kecil.webp" width={52} height={52} alt="" />
        Dakwah-Lens
      </SkyLink>
      <nav className="bagian" aria-label={t("parts")}>
        {PARTS.map(([part, href]) => (
          <SkyLink key={part} href={href ?? `/belajar/${locale}`} aria-current={href ? undefined : front ? "page" : "true"}>
            {!href && <canvas className="bumi-kecil" aria-hidden="true" />}
            <span>{t.rich(`part.${part}`, small)}</span>
          </SkyLink>
        ))}
      </nav>
      <div className="alat">
        <SkyLink href="/cari">{t("search")}</SkyLink>
        <SkyLink className="progres" href="/dashboard">
          {t.rich("progress", small)}
        </SkyLink>
      </div>
    </header>
  );
}
