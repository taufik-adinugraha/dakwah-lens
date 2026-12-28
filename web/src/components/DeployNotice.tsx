"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";

import { showDeployNotice } from "@/lib/deploy-notice";
import type { DeployStatus } from "@/lib/deploy-status";

const CLOSED_KEY = "dl:update-notice-closed";

/** A small line at the bottom while a new version is being installed. People can go on reading and
 *  can close it; it never covers the page (owner, 28 Dec 2026: until then a full screen without a
 *  close button did). Asks again every two minutes, every 20 seconds while an update runs, and only
 *  in a tab somebody is looking at. */
export function DeployNotice({ initialStatus }: { initialStatus: DeployStatus | null }) {
  const t = useTranslations("Deploy");
  const [status, setStatus] = useState(initialStatus);
  // The server and the browser read the clock at different moments, so the decision is made here only.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const decide = () => {
      let closed: string | null = null;
      try {
        closed = sessionStorage.getItem(CLOSED_KEY);
      } catch {
        // Storage is off: the notice can still be closed, it just comes back on the next page.
      }
      setVisible(showDeployNotice(status, Date.now()) && closed !== status?.startedAt);
    };
    decide();
    let alive = true;
    const ask = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/deploy-status", { cache: "no-store" });
        if (r.ok && alive) setStatus((await r.json()) as DeployStatus);
      } catch {
        // Short break in the connection: the next round asks again.
      }
    };
    const timer = window.setInterval(ask, status?.state === "deploying" ? 20_000 : 120_000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, [status]);

  if (!visible) return null;

  const close = () => {
    try {
      if (status?.startedAt) sessionStorage.setItem(CLOSED_KEY, status.startedAt);
    } catch {
      // See above.
    }
    setVisible(false);
  };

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
