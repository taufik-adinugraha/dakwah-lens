import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { ACTIVITY_FROM } from "@/lib/activity";
import { ATLAS_URL } from "@/lib/atlas";
import { localeAwareFormat } from "@/lib/date-id";
import { SOCIAL_ACCOUNTS, SOCIAL_ICON_PATHS } from "@/lib/social-accounts";
import { DONATIONS_OPEN } from "@/lib/donations";
import { I18nText } from "./I18nText";

/**
 * The Belajar app's Qur'an vocabulary list (its own Next app, routed by
 * Caddy, so a plain <a>, never the locale-aware Link or next/link). Always
 * the Indonesian list: only /belajar/id is indexed, the English list 404s
 * unless BELAJAR_KOSAKATA_EN is on.
 */
const KOSAKATA_LIST_HREF = "/belajar/id/kosakata?hal=1";

/**
 * Site footer — redesigned 2026-07 alongside the landing ("serene
 * spiritual minimalism"): deep warm-ink ground (not blue-slate), the
 * REAL brand logo (same asset as the header, on a small paper chip so
 * it stays legible on dark), one quiet nav grid shared by all
 * breakpoints, and a soft-green donate accent. Replaces the old
 * CSS-drawn gradient-square Logo and the duplicated mobile/desktop
 * nav layouts.
 */
export async function Footer() {
  const [t, tNav, locale] = await Promise.all([
    getTranslations("Footer"),
    getTranslations("Nav"),
    getLocale(),
  ]);
  // The privacy page promises two weeks' notice in the app before a change in what we collect. The
  // owner wanted no bar above the page (2026-12-26), so it stands beside the privacy link.
  const privacyChanges =
    new Date().getTime() < ACTIVITY_FROM &&
    t("privacy_changes", {
      date: localeAwareFormat(new Date(ACTIVITY_FROM), locale, {
        timeZone: "Asia/Jakarta",
        day: "numeric",
        month: "long",
      }),
    });
  return (
    <footer data-zone="footer" className="relative mt-16 bg-[#161511] font-body text-white">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr] md:gap-8">
          {/* Brand block */}
          <div>
            <span className="inline-flex items-center rounded-xl bg-paper px-3 py-2">
              <Image
                src="/dakwah-lens-logo-long-removebg.png"
                alt="Dakwah-Lens"
                width={132}
                height={36}
                className="h-8 w-auto"
              />
            </span>
            <I18nText
              text={t("tagline")}
              className="mt-4 block max-w-xs text-pretty text-sm leading-relaxed text-white/55"
            />
            {/* Official social accounts: external, so plain anchors that
                open a new tab. Muted at rest; hover and keyboard focus put
                the glyph on a forest disc (forest on its own is too dark to
                read as a glyph colour on this ground). */}
            <div className="-ml-2 mt-5 flex items-center gap-1">
              {SOCIAL_ACCOUNTS.map(({ platform, name, url }) => (
                <a
                  key={platform}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t("social_link", { platform: name })}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/55 transition hover:bg-forest hover:text-white focus-visible:bg-forest focus-visible:text-white"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden
                    className="h-[18px] w-[18px]"
                  >
                    <path d={SOCIAL_ICON_PATHS[platform]} />
                  </svg>
                </a>
              ))}
            </div>
          </div>

          {/* Product */}
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/40">
              {t("section_product")}
            </p>
            <div className="mt-4 flex flex-col gap-2.5 text-sm">
              {/* Static files under /atlas/ (Caddy), so a plain <a>. */}
              <a href={ATLAS_URL} className="w-fit text-white/75 transition hover:text-white">
                {tNav("atlas")}
              </a>
              <FooterLink href="/briefings">{tNav("dakwah_kit")}</FooterLink>
              <FooterLink href="/khutbah-kultum">
                {tNav("khutbah_kultum")}
              </FooterLink>
              <FooterLink href="/kitab">{tNav("kitab")}</FooterLink>
              <FooterLink href="/discussions">{tNav("discussions")}</FooterLink>
              <FooterLink href="/doa">{tNav("doa")}</FooterLink>
              <FooterLink href="/media">{tNav("media_library")}</FooterLink>
              {/* Belajar is a separate app (plain <a>, full page load). The
                  list is indexed in Indonesian only and must be linked by
                  page (`?hal=1`): the bare /kosakata redirects to the
                  learning path. This gives the list a link from every page
                  of the main site. */}
              <a
                href={KOSAKATA_LIST_HREF}
                className="w-fit text-white/75 transition hover:text-white"
              >
                {tNav("kosakata")}
              </a>
              <FooterLink href="/how-it-works">{tNav("how_it_works")}</FooterLink>
              {/* A plain <a>: the App Router does not scroll to an anchor on another page. */}
              {DONATIONS_OPEN && (
                <a
                  href={`/${locale}#donate`}
                  className="w-fit font-semibold text-emerald-300 transition hover:text-emerald-200"
                >
                  {tNav("donate")}
                </a>
              )}
            </div>
          </div>

          {/* Info */}
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-white/40">
              {t("section_info")}
            </p>
            <div className="mt-4 flex flex-col gap-2.5 text-sm">
              <FooterLink href="/about">{t("organization")}</FooterLink>
              <FooterLink href="/contact">{t("contact")}</FooterLink>
              <span className="flex flex-wrap items-baseline gap-x-2">
                <FooterLink href="/privacy">{t("privacy")}</FooterLink>
                {privacyChanges && (
                  <Link href="/privacy#aktivitas" className="text-xs text-white/55 transition hover:text-white">
                    {privacyChanges}
                  </Link>
                )}
              </span>
              <FooterLink href="/terms">{t("terms")}</FooterLink>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4 text-xs text-white/40">
          <span>© {new Date().getFullYear()} Sukses & Berkah Group</span>
          <span className="font-display text-white/50">Dakwah-Lens</span>
        </div>
      </div>
    </footer>
  );
}

function FooterLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className="w-fit text-white/75 transition hover:text-white">
      {children}
    </Link>
  );
}
