import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";

import { FrontFrame } from "@/components/front/FrontFrame";
import { VisitCount } from "@/components/visits/VisitCount";
import { routing } from "@/i18n/routing";
import { moduleMetadata } from "@/lib/moduleMetadata";
import { TEXT_SIZE_SCRIPT } from "@/lib/textSize";
import { fontClasses } from "@/sky/fonts";
import { headScript } from "@/sky/light";

import "@/sky/styles/base.css";
import "@/sky/styles/grafik.css";
import "@/components/front/front.css";

/* The root layout of the front page alone: it has the moving sky of the main site (src/sky, copied by
 * scripts/sky-sync.mjs). Every other page of Belajar has app/[locale]/layout.tsx, with styles of its own.
 * Going from one to the other loads the whole page, so the two never meet and a lesson downloads nothing
 * of the sky. */

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  return moduleMetadata((await params).locale);
}

// The sky goes on behind a phone's notch and home bar.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function FrontLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  // The light starts as the day's, which is also what a reader without scripts keeps; the head's script
  // puts the light of the hour there before anything is drawn.
  return (
    <html
      lang={locale}
      className={fontClasses}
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
        <FrontFrame now={new Date().getTime()}>{children}</FrontFrame>
        <VisitCount />
      </body>
    </html>
  );
}
