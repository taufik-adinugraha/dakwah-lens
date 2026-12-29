import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";

import { FooterDisclaimer } from "@/components/FooterDisclaimer";
import { HeaderControls } from "@/components/HeaderControls";
import { LineFit } from "@/components/LineFit";
import { SkyClock } from "@/components/SkyClock";
import { VisitCount } from "@/components/visits/VisitCount";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { layoutRobots } from "@/lib/indexing";
import { LIGHT_SCRIPT } from "@/lib/light";
import { mainSiteHref } from "@/lib/mainSite";
import { creditsHref } from "@/lib/routes";

import { fontVariables } from "../fonts";
import "../globals.css";

/**
 * Before the first paint: the light of the sky (src/lib/light.ts), and the learner's text size
 * ("Ukuran huruf"), so statically rendered pages never flash in the wrong light or at the wrong size.
 * The size's key and values must match src/hooks/useTextSize.ts.
 */
const PRE_PAINT = `${LIGHT_SCRIPT}(function(){try{var d=document.documentElement,s=localStorage.getItem("belajar:v1:text-size");if(s==="besar"||s==="sangat-besar")d.dataset.textSize=s}catch(e){}})();`;

/**
 * Ilmu Waris namespaces (messages/waris/*.json, merged in i18n/request.ts). Kept out of the
 * module-wide client provider: about 60 KB that no other page reads. The calculator and the
 * report pages wrap their client trees in their own provider with exactly what those trees read;
 * "Track" is read on the server only.
 */
const WARIS_NAMESPACES: ReadonlySet<string> = new Set(["Q", "Exit", "Report", "Track"]);

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "App" });
  // Icons: src/app/favicon.ico and src/app/apple-icon.png (Next file convention, so the basePath
  // is in their links: /belajar/favicon.ico), byte copies of the main site's set
  // (web/public/favicon_io; web/src/app carries the same two files) — operator, 2026-10-10: the
  // module wears the Dakwah-Lens brand. Before them a tab showed the main favicon only through the
  // browser's /favicon.ico guess, and a phone's home screen got no icon. The main site's PWA
  // manifest is not linked: it describes the main app, not this module.
  //
  // robots: the module is public (lib/flags.ts) and the Indonesian pages are indexable, so they carry
  // no robots tag at all; the English ones (not yet a complete version, src/i18n/routing.ts
  // INDEXED_LOCALES) and every page of a module that is not public carry `noindex, follow`. A page
  // that must stay out of the index in a locale that is indexed says so itself (waris, the Kosakata
  // flow pages), or the proxy does, per request (lib/indexing.ts; src/proxy.ts). Never blocked in
  // robots.txt: Google cannot see a noindex on a page it may not fetch.
  return {
    metadataBase: new URL("https://dakwah-lens.id"),
    title: { default: t("name"), template: t("title_template") },
    description: t("description"),
    robots: layoutRobots(locale),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations("App");
  const tf = await getTranslations("Footer");
  const tw = await getTranslations("Track");
  const all = await getMessages();
  const clientMessages = Object.fromEntries(Object.entries(all).filter(([ns]) => !WARIS_NAMESPACES.has(ns)));

  // suppressHydrationWarning: the pre-paint script sets data-cahaya and
  // data-text-size on <html> before React hydrates.
  return (
    <html
      lang={locale}
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE_PAINT }} />
      </head>
      <body className="min-h-dvh font-body text-ink">
        <NextIntlClientProvider messages={clientMessages}>
          <a
            href="#isi"
            className="sr-only rounded-full bg-forest px-5 py-3 text-base font-semibold text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
          >
            {t("skip_to_content")}
          </a>
          {/* One quiet row (operator, 2026-10-10: "too many links and buttons on screen"): the brand and
              ONE "Menu" holding the rest, the text size with it (owner 2026-12-29; HeaderControls).
              Sticky only on wide screens: at large text sizes the row can wrap on a phone, and a sticky
              header would then cover a large part of the reading area. Positioned at every width because
              the Menu's panel hangs under it.
              The brand is the emblem and "Dakwah-Lens", the same on every page of the site, and leads to
              the site's home page (owner 2026-12-29: before, only here a second line said "Belajar"). A
              plain <a>: another app. The way back to the hub is "Halaman Belajar" in the Menu. The name
              is written beside the emblem, so the emblem's alt is empty and a screen reader says it once. */}
          <header className="sky-bar relative z-30 border-b border-hairline bg-paper/95 backdrop-blur-md lg:sticky lg:top-0">
            <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
              <a href={`/${locale}`} data-brand="" className="inline-flex min-h-12 shrink-0 items-center gap-2.5 text-ink">
                {/* 36px at the normal size, growing with the text size (rem); next/image serves it crisp
                    at 2x. The basePath is part of src (next.config.ts). */}
                <Image
                  src="/belajar/dakwah-lens-logo-short-removebg.png"
                  alt=""
                  width={36}
                  height={36}
                  loading="eager"
                  className="h-9 w-9 shrink-0 object-contain"
                />
                <span className="whitespace-nowrap text-[1.0625rem]/tight font-semibold">Dakwah-Lens</span>
              </a>
              <HeaderControls locale={locale} />
            </div>
          </header>

          <main id="isi">{children}</main>
          {/* Kept-together text wider than its line breaks in the paragraph's flow
              (line breaks, operator 2026-10-10; src/lib/lineFit.ts). */}
          <LineFit />
          {/* The light follows the clock while the page stays open (src/lib/light.ts). */}
          <SkyClock />
          {/* The anonymous count of this page view (operator 2026-11-04; plan L40). */}
          <VisitCount />

          <footer className="mt-16 border-t border-hairline">
            <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
              {/* Mandatory label (AGENTS.md): always visible, never collapsed. The waris track
                  has no human review, so it gets its own label (FooterDisclaimer). */}
              <p className="max-w-prose text-pretty text-base text-ink-muted">
                <FooterDisclaimer module={tf("disclaimer")} waris={tw("footer_disclaimer")} />
              </p>
              {/* Two links (operator, 2026-10-10: "too many links" — and then:
                  the module should bring people to dakwah-lens.id): "Bagian dari
                  Dakwah-Lens", to the main site's home in this locale (a plain
                  <a>: cross-app; UTM-tagged, lib/mainSite.ts), and Sumber &
                  lisensi, where licence credits are looked for, reachable
                  without opening a menu. The header's Menu keeps "Kembali ke
                  Dakwah-Lens" as well. Under the label until wide screens, so
                  the label never squeezes into a narrow column at large text
                  sizes. 48px targets. */}
              <div className="flex flex-wrap items-center gap-x-6 lg:shrink-0">
                <a
                  href={mainSiteHref(locale, "home", "footer")}
                  data-main-site="footer"
                  className="link-text inline-flex min-h-12 items-center whitespace-nowrap text-base"
                >
                  {tf("part_of")}
                </a>
                <Link href={creditsHref()} className="link-text inline-flex min-h-12 items-center text-base">
                  {tf("credits")}
                </Link>
              </div>
            </div>
          </footer>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
