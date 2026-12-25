import { Home } from "lucide-react";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";

import { auth } from "@/auth";
import { Link } from "@/i18n/navigation";
import { ATLAS_URL } from "@/lib/atlas";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { MobileNav } from "./MobileNav";
import { UserMenu } from "./UserMenu";

export async function Header() {
  const [t, session, locale] = await Promise.all([
    getTranslations("Nav"),
    auth(),
    getLocale(),
  ]);
  const user = session?.user;

  // Mobile-menu items mirror the desktop nav. Plain `<a>` with
  // locale-prefixed paths matches the routed-page shape consistently.
  // Insights is the primary product surface (5 weekly briefings) — call
  // it out with the "insights" tone so MobileNav renders it as an
  // emerald-tinted CTA, and the desktop nav matches with a pill-style
  // link below.
  const mobileItems = [
    { href: `/${locale}`, label: t("home") },
    ...(user
      ? [{ href: `/${locale}/dashboard`, label: t("dashboard") }]
      : []),
    // Atlas Dunia Islam (owner 2026-12-25: "not as a small feature"): static files that Caddy
    // serves under /atlas/, so a plain link with a full page load, like Belajar below.
    { href: ATLAS_URL, label: t("atlas") },
    { href: `/${locale}/briefings`, label: t("insights") },
    { href: `/${locale}/khutbah-kultum`, label: t("khutbah_kultum") },
    { href: `/${locale}/discussions`, label: t("discussions") },
    { href: `/${locale}/kitab`, label: t("kitab") },
    // Pustaka Doa: here and in the footer, not in the desktop row (see
    // the note there).
    { href: `/${locale}/doa`, label: t("doa") },
    // Galeri Media (owner 2026-11-25): one entry for videos and flyers; the
    // flyer gallery itself is unchanged at /flyers/public.
    { href: `/${locale}/media`, label: t("media_library") },
    // Belajar Al-Qur'an is its own app (own container, routed by Caddy
    // under /belajar/<locale>), so it is a plain link with a full page
    // load, never a locale-aware <Link>.
    { href: `/belajar/${locale}`, label: t("belajar") },
    // Pustaka Kajian hidden from header nav 2026-06-06 while the
    // generation flow is being reworked. Route still accessible via
    // direct URL for operators.
  ];

  return (
    <header className="sticky top-0 z-30 w-full border-b border-hairline bg-paper/85 font-body backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex h-full w-full items-center justify-between gap-3">
          {/* Below lg: hamburger + home icon on the left. The
              MobileNav component auto-hides on lg+, and the desktop
              logo below auto-hides under lg — so the two never
              collide visually. */}
          <div className="flex items-center gap-1 lg:hidden">
            <MobileNav
              items={mobileItems}
              openLabel={t("open_menu")}
              closeLabel={t("close_menu")}
            />
            <Link
              href="/"
              aria-label={t("home")}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-paper-deep"
            >
              <Home className="h-5 w-5" />
            </Link>
          </div>

          <Link
            href="/"
            className="hidden shrink-0 items-center lg:flex"
            aria-label="Dakwah-Lens"
          >
            <Image
              src="/dakwah-lens-logo-long-removebg.png"
              alt="Dakwah-Lens"
              width={752}
              height={281}
              priority
              className="h-9 w-auto rounded-lg"
            />
          </Link>

          {/* Desktop nav from lg (was md until "Khutbah & Kultum" joined):
              signed in, the row needs ~870px (id) / ~900px (en) at a 16px
              gap — wider than a 768px tablet, so it overflowed and the
              page scrolled sideways. Tablets get the hamburger instead;
              whitespace-nowrap keeps two-word labels on one line, and the
              logo is shrink-0 so an overflow can never squash it. */}
          <nav className={`hidden items-center gap-5 whitespace-nowrap text-sm font-medium text-ink-muted lg:flex ${user ? "" : "xl:gap-7"}`}>
            {/* Below xl the Dashboard link yields its ~100px (it is also
                in the UserMenu for approved users): signed in at 1024px,
                six items squeezed the logo to a sliver. */}
            {user && (
              <Link
                href="/dashboard"
                className="hidden hover:text-ink transition xl:inline"
              >
                {t("dashboard")}
              </Link>
            )}
            {/* Atlas Dunia Islam: static files under /atlas/ (Caddy), so a plain <a>. */}
            <a href={ATLAS_URL} className="hover:text-ink transition">
              {t("atlas")}
            </a>
            <Link href="/briefings" className="hover:text-ink transition">
              {t("insights")}
            </Link>
            <Link
              href="/khutbah-kultum"
              className="hover:text-ink transition"
            >
              {t("khutbah_kultum")}
            </Link>
            {/* With Atlas in the row and someone signed in, eight labels are
                wider than the header at both 1024px and 1280px. Diskusi gives
                way there; it stays in the phone menu and the footer. */}
            {!user && (
              <Link href="/discussions" className="hover:text-ink transition">
                {t("discussions")}
              </Link>
            )}
            <Link href="/kitab" className="hover:text-ink transition">
              {t("kitab")}
            </Link>
            {/* No Pustaka Doa here (owner 2026-11-26: only if it fits).
                Signed in at 1024px this row has no room for another label,
                and this one adds about 104px, so it sits in the mobile menu
                and the footer. */}
            <Link href="/media" className="hover:text-ink transition">
              {t("media_library")}
            </Link>
            {/* Belajar Al-Qur'an: a separate app under /belajar/<locale>
                (Caddy routes it), so a plain <a>, not the locale-aware
                <Link> (operator 2026-10-18: "put Belajar as additional
                menu in main header"). */}
            <a
              href={`/belajar/${locale}`}
              className="hover:text-ink transition"
            >
              {t("belajar")}
            </a>
            {/* Pustaka Kajian hidden from header nav 2026-06-06 — the
                /pustaka-kajian route still works via direct URL for
                operators, just no link surface for visitors. */}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <LocaleSwitcher />
            {user?.email && (
              <UserMenu
                email={user.email}
                name={user.name}
                status={user.status ?? "pending"}
                role={user.role ?? "user"}
              />
            )}
            {/* Anonymous-visitor login button intentionally hidden 2026-06-06
                while signups are paused / product is admin-only. The /login
                route still works for direct-URL access by operators. */}
          </div>
        </div>
      </div>
    </header>
  );
}
