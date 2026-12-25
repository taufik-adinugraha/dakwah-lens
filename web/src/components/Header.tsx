import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";

import { auth } from "@/auth";
import { Link } from "@/i18n/navigation";
import { ATLAS_URL } from "@/lib/atlas";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { MobileNav } from "./MobileNav";
import { SiteLink } from "./SiteLink";
import { UserMenu } from "./UserMenu";

/**
 * The header names the atlas and the site's four parts, with the same words as the doors on the
 * home page (owner 2026-12-26), on a computer and in the phone menu alike. Everything else is
 * reached through those pages and the footer: Khutbah & Kultum, Diskusi, Pustaka Doa and Galeri
 * Media left the menu then. A new feature goes inside one of the four, not in this row.
 */
export async function Header() {
  const [t, session, locale] = await Promise.all([
    getTranslations("Nav"),
    auth(),
    getLocale(),
  ]);
  const user = session?.user;

  const parts = [
    { href: ATLAS_URL, label: t("atlas") },
    { href: "/media/video", label: t("video") },
    { href: "/briefings", label: t("dakwah_kit") },
    { href: `/belajar/${locale}`, label: t("belajar") },
    { href: "/kitab", label: t("kitab_doa") },
  ];
  const mobileItems = [
    ...(user ? [{ href: "/dashboard", label: t("dashboard") }] : []),
    ...parts,
  ];

  return (
    <header className="sticky top-0 z-30 w-full border-b border-hairline bg-paper/85 font-body backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[92.5rem] items-center justify-between gap-3 px-4 lg:gap-4 lg:px-[clamp(1.5rem,3.2vw,3rem)]">
        <MobileNav items={mobileItems} openLabel={t("open_menu")} closeLabel={t("close_menu")} />

        <Link href="/" className="flex h-11 min-w-0 items-center lg:shrink-0" aria-label="Dakwah-Lens">
          <Image
            src="/dakwah-lens-logo-long-removebg.png"
            alt=""
            width={752}
            height={281}
            priority
            className="max-h-8 w-auto max-w-full lg:max-h-9 lg:max-w-none"
          />
        </Link>

        {/* Desktop nav from lg: signed in, the row does not fit a 768px tablet, which gets the
            hamburger. whitespace-nowrap keeps two-word labels on one line, and the logo is shrink-0
            so an overflow can never squash it (on a narrow phone it may give way a little). */}
        <nav className="mx-auto hidden items-center gap-[1.125rem] whitespace-nowrap text-sm font-medium text-ink-muted lg:flex xl:gap-[min(2.2vw,2.25rem)] xl:text-[15px]">
          {/* Below xl the Dashboard link yields its ~100px (it is also in the UserMenu for
              approved users). */}
          {user && (
            <Link href="/dashboard" className="hidden py-3 transition hover:text-ink xl:inline">
              {t("dashboard")}
            </Link>
          )}
          {parts.map(({ href, label }) => (
            <SiteLink key={href} href={href} className="py-3 transition hover:text-ink">
              {label}
            </SiteLink>
          ))}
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
    </header>
  );
}
