"use client";

import { useTranslations } from "next-intl";

import type { Flash } from "@/lib/flash";
import { useFlashToast } from "@/lib/use-flash-toast";

/** The answer to what somebody just did ("Tersimpan"), on a sheet of white glass for five seconds. */
export function Toast({ initial }: { initial: Flash | null }) {
  const t = useTranslations("Deploy");
  const { flash, visible, close } = useFlashToast(initial);
  if (!flash) return null;
  return (
    <div className={`kabar-kaca kabar-${flash.kind}`} role="status" aria-live="polite" hidden={!visible}>
      <p>{flash.message}</p>
      <button type="button" onClick={close} aria-label={t("close")}>
        <Close />
      </button>
    </div>
  );
}

export function Close() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}
