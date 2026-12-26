"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import clsx from "clsx";

import { usePathname, useRouter } from "@/i18n/navigation";
import { ENGLISH_ON, routing } from "@/i18n/routing";

/** Flag + short label per locale. Flags render as native emoji on macOS /
 *  iOS / Android out of the box; modern Windows + ChromeOS via Segoe UI
 *  Emoji. For `en` we use 🇬🇧 (language-of-origin) rather than 🇺🇸 to stay
 *  neutral for the international/diaspora audience that mostly uses the
 *  English version. */
const LABELS: Record<
  (typeof routing.locales)[number],
  { flag: string; code: string; name: string }
> = {
  id: { flag: "🇮🇩", code: "ID", name: "Bahasa Indonesia" },
  en: { flag: "🇬🇧", code: "EN", name: "English" },
};

export function LocaleSwitcher() {
  const current = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  // One language, nothing to choose (i18n/routing.ts).
  if (!ENGLISH_ON) return null;

  return (
    <div
      role="group"
      aria-label="Language"
      className="inline-flex items-center rounded-full border border-hairline bg-white/70 p-0.5 text-xs font-semibold shadow-sm backdrop-blur"
    >
      {routing.locales.map((locale) => {
        const { flag, code, name } = LABELS[locale];
        const active = locale === current;
        return (
          <button
            key={locale}
            type="button"
            disabled={isPending || active}
            onClick={() =>
              startTransition(() => {
                // Keep the query string: pages like /khutbah-kultum and
                // /flyers/public hold their view (?week, ?tab, ?month) in
                // it, and next-intl's pathname carries none. Read at click
                // time — no useSearchParams, so no Suspense boundary is
                // needed on statically rendered pages.
                router.replace(`${pathname}${window.location.search}`, {
                  locale,
                });
              })
            }
            title={name}
            aria-label={`Switch to ${name}`}
            className={clsx(
              // the ::after makes the tap area 44px high without a taller pill
              "relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition after:absolute after:inset-x-0 after:-inset-y-2.5",
              active
                ? "bg-forest text-paper shadow"
                : "text-ink-muted hover:text-ink",
            )}
            aria-pressed={active}
          >
            <span aria-hidden className="text-sm leading-none">
              {flag}
            </span>
            <span>{code}</span>
          </button>
        );
      })}
    </div>
  );
}
