import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { layoutRobots } from "./indexing";

/**
 * What every page of the module says in its head unless it says it itself: used by both root layouts, the
 * lessons' (app/[locale]/layout.tsx) and the front page's (app/(front)/[locale]/layout.tsx).
 *
 * robots: the module is public (lib/flags.ts) and the Indonesian pages are indexable, so they carry no robots
 * tag at all; the English ones (not yet a complete version, src/i18n/routing.ts INDEXED_LOCALES) and every
 * page of a module that is not public carry `noindex, follow`. A page that must stay out of the index in a
 * locale that is indexed says so itself (waris, the Kosakata flow pages), or the proxy does, per request
 * (lib/indexing.ts; src/proxy.ts). Never blocked in robots.txt: Google cannot see a noindex on a page it may
 * not fetch.
 *
 * Icons: src/app/favicon.ico and src/app/apple-icon.png (Next file convention, so the basePath is in their
 * links: /belajar/favicon.ico), byte copies of the main site's set (web/public/favicon_io; web/src/app carries
 * the same two files) — operator, 2026-10-10: the module wears the Dakwah-Lens brand. The main site's PWA
 * manifest is not linked: it describes the main app, not this module.
 */
export async function moduleMetadata(locale: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "App" });
  return {
    metadataBase: new URL("https://dakwah-lens.id"),
    title: { default: t("name"), template: t("title_template") },
    description: t("description"),
    robots: layoutRobots(locale),
  };
}

/**
 * Before the first paint: the learner's text size ("Ukuran huruf"), so a page never flashes at the wrong
 * size. The key and the values must match src/hooks/useTextSize.ts. It follows another script in the same
 * <script>, so it begins with the semicolon that may be missing there.
 */
export const TEXT_SIZE_SCRIPT = `;(function(){try{var d=document.documentElement,s=localStorage.getItem("belajar:v1:text-size");if(s==="besar"||s==="sangat-besar")d.dataset.textSize=s}catch(e){}})();`;
