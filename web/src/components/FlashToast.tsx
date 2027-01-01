"use client";

import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

import type { Flash } from "@/lib/flash";
import { useFlashToast } from "@/lib/use-flash-toast";

/**
 * One-shot toast notification rendered above the page chrome.
 *
 * The server reads the flash cookie via `popFlash()` in the locale
 * layout and passes the result here. We mount unconditionally (so the
 * component can react to a new flash on subsequent navigations); the
 * timing lives in lib/use-flash-toast.ts.
 *
 * Auto-dismisses after 5 seconds. A manual close (X button) dismisses
 * immediately. After dismissal the DOM stays mounted but invisible so
 * the next flash slides in cleanly.
 */
export function FlashToast({ initial }: { initial: Flash | null }) {
  const { flash, visible, close } = useFlashToast(initial);

  if (!flash) return null;

  const Icon =
    flash.kind === "success"
      ? CheckCircle2
      : flash.kind === "error"
        ? AlertCircle
        : Info;

  const toneClass =
    flash.kind === "success"
      ? "border-hairline bg-forest-tint text-forest"
      : flash.kind === "error"
        ? "border-rose-200 bg-rose-50 text-rose-900"
        : "border-hairline bg-white text-ink";

  const iconClass =
    flash.kind === "success"
      ? "text-forest"
      : flash.kind === "error"
        ? "text-rose-600"
        : "text-ink-faint";

  return (
    <div
      // `aria-live=polite` so screen readers announce on appear without
      // interrupting current speech.
      aria-live="polite"
      role="status"
      className={
        "pointer-events-none fixed bottom-4 right-4 z-[70] transition-all duration-200 sm:bottom-6 sm:right-6 " +
        (visible
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-2 opacity-0")
      }
    >
      <div
        className={
          "pointer-events-auto flex max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-lg " +
          toneClass
        }
      >
        <Icon className={"mt-0.5 h-4 w-4 shrink-0 " + iconClass} />
        <p className="flex-1 text-sm font-medium leading-snug">
          {flash.message}
        </p>
        <button
          type="button"
          onClick={close}
          aria-label="Dismiss"
          className="-mr-1 -mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-faint transition hover:bg-ink/5"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
