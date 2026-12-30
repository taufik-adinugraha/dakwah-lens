"use client";

import { useId } from "react";
import clsx from "clsx";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";

import { useTextSize } from "@/hooks/useTextSize";
import type { TextSize } from "@/lib/textSize";

/**
 * "Ukuran huruf" controls (docs/belajar-research/senior-ux.md §3.4), two forms of one choice:
 * - TextSizeSamples: three "Aa" side by side, each in its own size, at the top of the header's Menu
 *   (owner 2026-12-29: "huruf setup can be put inside menu, so it's cleaner"; before, the header had
 *   a button of its own for it). The page changes at once and the Menu stays open.
 * - TextSizeOptions: the three as rows with their names, in the lesson's Pengaturan panel.
 */

// Each option is shown in its own size: body 16px · 18px · 20.25px at the browser's default
// root size (2026-10-14: Normal is the main site's size; the 24px option was dropped).
const OPTIONS: {
  value: TextSize;
  label: "size_normal" | "size_besar" | "size_sangat_besar";
  sample: string;
  /** The Menu's "Aa": the same steps, larger. */
  aa: string;
}[] = [
  { value: "normal", label: "size_normal", sample: "text-base", aa: "text-[1.25rem]" },
  { value: "besar", label: "size_besar", sample: "text-lg", aa: "text-[1.5625rem]" },
  { value: "sangat-besar", label: "size_sangat_besar", sample: "text-[1.265625rem]", aa: "text-[1.9375rem]" },
];

/** The Menu's form. The choice shows by a tick and a thicker edge as well as by its colour. */
export function TextSizeSamples() {
  const t = useTranslations("Settings");
  const [size, setSize] = useTextSize();
  const name = useId();

  return (
    <fieldset data-text-size-samples="" className="min-w-0">
      <legend className="text-base font-semibold text-ink">{t("group_label")}</legend>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {OPTIONS.map((o) => {
          const checked = size === o.value;
          return (
            <label
              key={o.value}
              className={clsx(
                "relative flex min-h-[4.6rem] min-w-0 cursor-pointer flex-col items-center justify-end gap-0.5 rounded-xl px-1 pt-1.5 pb-2 text-center text-ink",
                checked ? "border-2 border-forest bg-forest-tint" : "tile border-[1.5px] hover:border-forest",
              )}
            >
              <input
                type="radio"
                name={name}
                value={o.value}
                checked={checked}
                onChange={() => setSize(o.value)}
                className="sr-only"
              />
              <span aria-hidden className={clsx("font-display leading-none", o.aa)}>
                Aa
              </span>
              <span className={clsx("text-sm/tight", checked && "font-semibold")}>{t(o.label)}</span>
              {checked ? <Check aria-hidden className="absolute top-1.5 right-1.5 h-4 w-4" strokeWidth={3} /> : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** The lesson's Pengaturan panel. */
export function TextSizeOptions() {
  const t = useTranslations("Settings");
  const [size, setSize] = useTextSize();
  const name = useId();

  return (
    <fieldset>
      <legend className="text-base font-semibold text-ink">{t("group_label")}</legend>
      {/* Container query: options stack as the text grows. */}
      <div className="@container mt-2">
        <div className="grid gap-3 @xl:grid-cols-3">
          {OPTIONS.map((o) => {
            const checked = size === o.value;
            return (
              <label
                key={o.value}
                className={clsx(
                  "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 py-2 transition-colors",
                  checked
                    ? "border-2 border-forest bg-forest-tint"
                    : "tile border-[1.5px] hover:border-forest",
                )}
              >
                <input
                  type="radio"
                  name={name}
                  value={o.value}
                  checked={checked}
                  onChange={() => setSize(o.value)}
                  className="sr-only"
                />
                {/* A drawn radio: state shows as a filled circle with a tick
                    plus the word "Dipilih", never by colour alone. */}
                <span
                  aria-hidden
                  className={clsx(
                    "grid h-6 w-6 shrink-0 place-items-center rounded-full border-2",
                    checked
                      ? "border-forest bg-forest text-paper"
                      : "border-border-ui bg-white",
                  )}
                >
                  {checked ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className={clsx("font-semibold leading-tight text-ink", o.sample)}>
                    {t(o.label)}
                  </span>
                  {checked ? (
                    <span aria-hidden className="text-sm font-medium text-forest">
                      {t("selected")}
                    </span>
                  ) : null}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}
