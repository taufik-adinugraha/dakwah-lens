import type { ReactNode } from "react";
import { NextIntlClientProvider, useLocale, useMessages, useTranslations } from "next-intl";

import { BackDrawing } from "@/components/frame/BackDrawing";
import { SiteHeader } from "@/components/frame/SiteHeader";
import { BackToTop } from "@/sky/chrome/BackToTop";
import { Footer } from "@/sky/chrome/Footer";
import { Marks } from "@/sky/chrome/Marks";
import { SkyLink } from "@/sky/SkyLink";
import { FIRST_PICTURES } from "@/sky/SkyPicture";

/**
 * Everything around the content of the front page: what its layout puts into <body>, as
 * web/src/sky/chrome/Frame.tsx does for the main site's pages. The empty #panggung is the engine's.
 */
export function FrontFrame({ now, children }: { now: number; children: ReactNode }) {
  const t = useTranslations("Sky");
  const ta = useTranslations("App");
  const locale = useLocale();
  const { back_to_top } = useMessages().App;
  return (
    <>
      <div id="panggung" aria-hidden="true" suppressHydrationWarning />
      <a className="lompat" href="#isi">
        {t("skip")}
      </a>
      {/* The way back does what the browser's own does (front.js); its address is the site's home page. */}
      <SiteHeader
        front
        back={
          <SkyLink className="balik" href="/" aria-label={ta("back")} title={ta("back")}>
            <BackDrawing />
          </SkyLink>
        }
      />
      <main id="isi" tabIndex={-1}>
        {children}
      </main>
      <Marks />
      <script dangerouslySetInnerHTML={{ __html: FIRST_PICTURES }} />
      <Footer now={now} />
      {/* The one part of the frame that needs a text in the browser. */}
      <NextIntlClientProvider locale={locale} messages={{ App: { back_to_top } }}>
        <BackToTop />
      </NextIntlClientProvider>
    </>
  );
}
