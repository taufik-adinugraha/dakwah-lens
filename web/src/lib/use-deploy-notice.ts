"use client";

import { useEffect, useState } from "react";

import { showDeployNotice } from "@/lib/deploy-notice";
import type { DeployStatus } from "@/lib/deploy-status";

const CLOSED_KEY = "dl:update-notice-closed";

/** Is a new version being installed right now? Asks again every two minutes, every 20 seconds while an
 *  update runs, and only in a tab somebody is looking at. Drawn by components/DeployNotice.tsx and
 *  sky/chrome/DeployLine.tsx. */
export function useDeployNotice(initialStatus: DeployStatus | null) {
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

  const close = () => {
    try {
      if (status?.startedAt) sessionStorage.setItem(CLOSED_KEY, status.startedAt);
    } catch {
      // See above.
    }
    setVisible(false);
  };

  return { visible, close };
}
