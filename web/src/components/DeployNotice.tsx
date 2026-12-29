"use client";

import { useTranslations } from "next-intl";
import { X } from "lucide-react";

import type { DeployStatus } from "@/lib/deploy-status";
import { useDeployNotice } from "@/lib/use-deploy-notice";

/** A small line at the bottom while a new version is being installed. People can go on reading and
 *  can close it; it never covers the page (owner, 28 Dec 2026: until then a full screen without a
 *  close button did). When it shows: lib/use-deploy-notice.ts. */
export function DeployNotice({ initialStatus }: { initialStatus: DeployStatus | null }) {
  const t = useTranslations("Deploy");
  const { visible, close } = useDeployNotice(initialStatus);

  if (!visible) return null;

  return (
    <div
      role="status"
      // Leaves the corner of "back to top" free.
      className="fixed bottom-4 left-4 right-20 z-[60] flex items-center gap-2 rounded-2xl bg-ink py-1 pl-4 pr-1 text-paper shadow-lg shadow-ink/25 sm:right-auto sm:max-w-lg print:hidden"
    >
      <p className="py-2 text-pretty text-sm leading-snug">{t("notice")}</p>
      <button
        type="button"
        onClick={close}
        aria-label={t("close")}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-white/10"
      >
        <X aria-hidden className="h-5 w-5" />
      </button>
    </div>
  );
}
