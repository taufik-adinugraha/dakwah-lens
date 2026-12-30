import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { BackToTop } from "@/sky/chrome/BackToTop";
import { Footer } from "@/sky/chrome/Footer";
import { Marks } from "@/sky/chrome/Marks";

import { BackArrow } from "./BackArrow";
import { FrameScript } from "./FrameScript";
import { PageEnd } from "./PageEnd";
import { SiteHeader } from "./SiteHeader";

/**
 * Everything around a page of Belajar: the header, the bottom bar and the foot of the whole website, as on
 * Belajar's front page (components/front/FrontFrame.tsx) and on the main site (web/src/sky/chrome/Frame.tsx).
 * It stays while one goes from page to page. The empty #panggung is the engine's.
 */
export function SiteFrame({ now, children }: { now: number; children: ReactNode }) {
  const t = useTranslations("Sky");
  return (
    <>
      <div id="panggung" aria-hidden="true" suppressHydrationWarning />
      <a className="lompat" href="#isi">
        {t("skip")}
      </a>
      <SiteHeader back={<BackArrow />} />
      <main id="isi" tabIndex={-1}>
        {children}
      </main>
      <PageEnd />
      <Marks />
      <Footer now={now} />
      <BackToTop />
      <FrameScript />
    </>
  );
}
