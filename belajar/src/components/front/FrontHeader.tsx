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
 * The header of the site's sky pages, with Belajar marked. The front page is the only page of Belajar that
 * has it: on a lesson the header is one quiet row (app/[locale]/layout.tsx). The way back does what the
 * browser's own does (front.js); its address is the site's home page.
 */
export function FrontHeader() {
  const t = useTranslations("Sky");
  const ta = useTranslations("App");
  const locale = useLocale();
  const small = { i: (words: ReactNode) => <i>{words}</i> };
  return (
    <header className="atas" data-zone="header">
      <SkyLink className="balik" href="/" aria-label={ta("back")} title={ta("back")}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 12H5M11 5.5 4.5 12l6.5 6.5" />
        </svg>
      </SkyLink>
      <SkyLink className="nama" href="/" data-brand="">
        <img src="/belajar/langit/emblem-kecil.webp" width={52} height={52} alt="" />
        Dakwah-Lens
      </SkyLink>
      <nav className="bagian" aria-label={t("parts")}>
        {PARTS.map(([part, href]) => (
          <SkyLink key={part} href={href ?? `/belajar/${locale}`} aria-current={href ? undefined : "page"}>
            {!href && <canvas className="bumi-kecil" aria-hidden="true" />}
            <span>{t.rich(`part.${part}`, small)}</span>
          </SkyLink>
        ))}
      </nav>
      <div className="alat">
        <SkyLink href="/kitab#cari">{t("search")}</SkyLink>
        <SkyLink className="progres" href="/dashboard">
          {t.rich("progress", small)}
        </SkyLink>
      </div>
    </header>
  );
}
