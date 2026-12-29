"use client";

import { useLocale } from "next-intl";
import { usePathname } from "next/navigation";

import { ENGLISH_ON, routing } from "@/i18n/routing";

const NAMES: Record<(typeof routing.locales)[number], string> = { id: "Bahasa Indonesia", en: "English" };

/** The other language, once the site is offered in two again (i18n/routing.ts). Until then: nothing. */
export function LanguageChoice() {
  const current = useLocale();
  const pathname = usePathname();
  if (!ENGLISH_ON) return null;
  const rest = (pathname ?? "/").replace(/^\/(id|en)(?=\/|$)/, "");
  return (
    <p className="bahasa">
      {routing.locales.map((locale) => (
        <a
          key={locale}
          href={`/${locale}${rest}`}
          lang={locale}
          aria-current={locale === current ? "true" : undefined}
          onClick={(e) => {
            // Some pages keep their view in the address (?week=, ?tab=): take it along.
            e.currentTarget.search = window.location.search;
          }}
        >
          {NAMES[locale]}
        </a>
      ))}
    </p>
  );
}
