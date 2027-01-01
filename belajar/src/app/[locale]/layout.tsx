import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";

import { SiteFrame } from "@/components/frame/SiteFrame";
import { LineFit } from "@/components/LineFit";
import { VisitCount } from "@/components/visits/VisitCount";
import { routing } from "@/i18n/routing";
import { moduleMetadata } from "@/lib/moduleMetadata";
import { TEXT_SIZE_SCRIPT } from "@/lib/textSize";
import { headScript } from "@/sky/light";

import { fontVariables } from "../fonts";
import "../globals.css";

/* The root layout of every page but the front page, whose sky moves and which has a layout of its own
 * (app/(front)/[locale]/layout.tsx). Both have the header, the bottom bar and the foot of the whole site. */

/**
 * Kept out of the module-wide client provider. Ilmu Waris (messages/waris/*.json, merged in
 * i18n/request.ts) is about 60 KB that no other page reads: the calculator and the report pages wrap their
 * client trees in their own provider with exactly what those trees read; "Track" is read on the server
 * only. "Front" is the front page's, and the words of the site's header and foot ("Sky") are drawn on the
 * server.
 */
const NOT_FOR_LESSONS: ReadonlySet<string> = new Set(["Q", "Exit", "Report", "Track", "Front", "Sky"]);

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  return moduleMetadata((await params).locale);
}

// The sky goes on behind a phone's notch and home bar.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const all = await getMessages();
  const clientMessages = Object.fromEntries(Object.entries(all).filter(([ns]) => !NOT_FOR_LESSONS.has(ns)));

  // The light starts as the day's, which is also what a reader without scripts keeps. Before the first paint
  // the head's script puts the light of the hour (sky/light.ts) and the learner's text size there, so
  // statically rendered pages never flash in the wrong light or at the wrong size.
  return (
    <html
      lang={locale}
      className={fontVariables}
      data-lapang=""
      data-ruang=""
      data-halaman="belajar"
      data-bagian="belajar"
      data-cahaya="siang"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: headScript() + TEXT_SIZE_SCRIPT }} />
      </head>
      <body>
        <NextIntlClientProvider messages={clientMessages}>
          <SiteFrame now={new Date().getTime()}>{children}</SiteFrame>
          {/* Kept-together text wider than its line breaks in the paragraph's flow
              (line breaks, operator 2026-10-10; src/lib/lineFit.ts). */}
          <LineFit />
          {/* The anonymous count of this page view (operator 2026-11-04; plan L40). */}
          <VisitCount />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
