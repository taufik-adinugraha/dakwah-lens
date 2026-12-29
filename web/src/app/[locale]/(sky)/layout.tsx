import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { auth } from "@/auth";
import { ActivityTracker } from "@/components/ActivityTracker";
import { PageTracker } from "@/components/PageTracker";
import { routing } from "@/i18n/routing";
import { readActiveNotice } from "@/lib/active-notice";
import { readDeployStatus } from "@/lib/deploy-status";
import { popFlash } from "@/lib/flash";
import { siteMetadata } from "@/lib/site-metadata";
import { Frame } from "@/sky/chrome/Frame";
import { SkyHtml } from "@/sky/chrome/SkyHtml";
import { fontClasses } from "@/sky/fonts";
import { frameMessages } from "@/sky/messages";
import "@/sky/styles/base.css";

/* The root layout of the pages in the new look (src/sky/README.md). The others, and /admin, live in
 * `(classic)` with a root layout of their own. Going from one to the other loads the whole page, so
 * their styles never meet. */

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  return siteMetadata(locale);
}

// The sky goes on behind a phone's notch and home bar. The colour of the browser's bar follows the
// light of the hour, so the head script sets it (src/sky/light.ts).
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function SkyLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [session, notice, deploy, flash, messages] = await Promise.all([
    auth(),
    readActiveNotice(locale),
    // Not being able to tell is the same as nothing going on.
    readDeployStatus().catch(() => null),
    popFlash(),
    frameMessages(),
  ]);
  const user = session?.user;
  const visitor = user?.email ? { email: user.email, name: user.name, role: user.role ?? "user" } : null;

  return (
    <SkyHtml lang={locale} fonts={fontClasses}>
      <NextIntlClientProvider messages={messages}>
        <Frame visitor={visitor} notice={notice} flash={flash} deploy={deploy} now={new Date().getTime()}>
          {children}
        </Frame>
        <PageTracker locale={locale} />
        <ActivityTracker />
      </NextIntlClientProvider>
    </SkyHtml>
  );
}
