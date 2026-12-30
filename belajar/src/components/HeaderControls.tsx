"use client";

import clsx from "clsx";
import { ArrowLeft, FileText, House, Library, Menu as MenuIcon, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { MixedText } from "@/components/library/MixedText";
import { TextSizeSamples } from "@/components/TextSizeSwitch";
import { Link, usePathname } from "@/i18n/navigation";
import { listenForDismiss } from "@/lib/dismiss";
import { conceptIndexHref, creditsHref, hubHref } from "@/lib/routes";

/**
 * The right side of the header on every /belajar page: ONE "Menu" button (operator, 2026-10-10: "too many
 * links and buttons on screen"; owner 2026-12-29: the text size too went inside it, "so it's cleaner").
 * It opens an inline panel under the header (the header is the positioned ancestor; no hover, no modal);
 * Escape or "Tutup" closes it and puts focus back on the button, and so does a press outside it (operator,
 * 2026-10-17; lib/dismiss.ts says how and why) or choosing one of its links.
 * The panel holds the text size first, applied at once while the Menu stays open; then Halaman Belajar, the
 * hub (operator, 2026-10-17: the module's root, and since the brand mark leads to the site's home page the
 * only way to it from every page), Konsep tata bahasa, Kembali ke Dakwah-Lens (a plain <a>: cross-app; the
 * one highlighted row, operator 2026-11-06), Sumber & lisensi.
 * No sign-in (operator, 2026-10-12: "there should be no login feature here").
 *
 * The panel is always rendered (hidden when closed), so aria-controls points at a real id and the static
 * HTML carries every link.
 *
 * It belongs to the page it was opened on: the header lives in the persistent layout, so a client-side
 * navigation that does not go through the panel (a card under it, browser back) would otherwise leave it
 * open over the next page. That is DERIVED from the path it was opened on (no effect resets it).
 */
export function HeaderControls({ locale }: { locale: string }) {
  const t = useTranslations("App");
  const ts = useTranslations("Settings");
  const tf = useTranslations("Footer");
  const pathname = usePathname();
  /** The page the Menu was opened on; it is open only there. */
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuPanel = useRef<HTMLElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    // Escape and a press outside: listened only while the Menu is open; the cleanup runs when it
    // closes (any way) or the header unmounts.
    return listenForDismiss(document, {
      panel: () => menuPanel.current,
      button: () => menuButton.current,
      close: () => setOpenOn(null),
      outside: true,
    });
  }, [open]);

  // The browser's Back and Forward, here or from another site: the page comes back without its Menu.
  useEffect(() => {
    const shut = () => setOpenOn(null);
    window.addEventListener("popstate", shut);
    window.addEventListener("pagehide", shut);
    return () => {
      window.removeEventListener("popstate", shut);
      window.removeEventListener("pagehide", shut);
    };
  }, []);

  // A menu link leads away: close first.
  const leave = () => setOpenOn(null);
  const close = () => {
    leave();
    menuButton.current?.focus();
  };
  const current = (href: string) => (pathname === href ? ("page" as const) : undefined);

  return (
    <>
      {/* The toggle: 48px, outlined, labelled; pressed shows by its fill, its edge and its icon. */}
      <button
        ref={menuButton}
        type="button"
        data-header-menu-toggle=""
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpenOn(open ? null : pathname)}
        className={clsx(
          "ml-auto inline-flex min-h-12 items-center gap-2 rounded-full border-[1.5px] px-4 text-base font-medium text-ink transition-colors",
          open ? "border-forest bg-forest-tint" : "tile hover:border-forest",
        )}
      >
        {open ? <X aria-hidden className="h-5 w-5" /> : <MenuIcon aria-hidden className="h-5 w-5" />}
        {t("menu")}
      </button>

      <nav
        id={menuId}
        ref={menuPanel}
        aria-label={t("menu")}
        hidden={!open}
        data-header-menu=""
        className="sky-sheet absolute inset-x-0 top-full z-40 border-b border-hairline bg-paper shadow-lg"
      >
        <div className="mx-auto max-w-5xl px-4 py-5 sm:px-6">
          <TextSizeSamples />
          {/* Container query: two columns only while the rows fit at the
              learner's text size. */}
          <div className="@container mt-5">
            <ul className="grid gap-3 @xl:grid-cols-2">
              <li>
                {/* The module's root first: the hub, the page listing the
                    tracks (operator, 2026-10-17). */}
                <Link
                  href={hubHref()}
                  prefetch={false}
                  onClick={leave}
                  aria-current={current(hubHref())}
                  data-header-menu-home=""
                  className="menu-row"
                >
                  <House aria-hidden className="h-5 w-5 shrink-0 text-forest" />
                  {t("nav_home")}
                </Link>
              </li>
              <li>
                <Link
                  href={conceptIndexHref()}
                  onClick={leave}
                  aria-current={current(conceptIndexHref())}
                  className="menu-row"
                >
                  <Library aria-hidden className="h-5 w-5 shrink-0 text-forest" />
                  {t("nav_concepts")}
                </Link>
              </li>
              <li>
                {/* Cross-app: a plain <a>, never next-intl Link (it would
                    prefix /belajar and soft-navigate across apps). */}
                {/* Highlighted (operator 2026-11-06): the one row that leads
                    people on to the main site, filled where the others are white. */}
                <a href={`/${locale}`} onClick={leave} data-header-menu-main="" className="menu-row-main">
                  <ArrowLeft aria-hidden className="h-5 w-5 shrink-0" />
                  {/* "Dakwah-Lens" is never cut at its hyphen (line breaks, 2026-10-10). */}
                  <span>
                    <MixedText text={t("back_to_main")} />
                  </span>
                </a>
              </li>
              <li>
                <Link href={creditsHref()} onClick={leave} aria-current={current(creditsHref())} className="menu-row">
                  <FileText aria-hidden className="h-5 w-5 shrink-0 text-forest" />
                  {tf("credits")}
                </Link>
              </li>
            </ul>
          </div>
          <button type="button" onClick={close} className="btn-secondary mt-4">
            <X className="h-5 w-5" aria-hidden />
            {ts("close")}
          </button>
        </div>
      </nav>
    </>
  );
}
