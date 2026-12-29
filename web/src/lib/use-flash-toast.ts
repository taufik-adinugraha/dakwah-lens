"use client";

import { useEffect, useState } from "react";

import type { Flash } from "@/lib/flash";
import { clearFlashCookie } from "@/lib/flash-actions";

/**
 * One message after an action ("Saved"), for five seconds. The layout reads the flash cookie with
 * `popFlash()` and hands the result over; components/FlashToast.tsx and sky/chrome/Toast.tsx draw it.
 */
export function useFlashToast(initial: Flash | null) {
  // Local mirror of the server-provided flash so the toast stays
  // visible for its full 5-second budget even after the parent
  // re-renders with `initial = null` (cookie was cleared on the
  // server side on first read).
  const [flash, setFlash] = useState<Flash | null>(initial);
  const [visible, setVisible] = useState<boolean>(Boolean(initial));
  // `serial` ticks every time we receive a NEW flash from the server,
  // even when the message text is identical to the previous one.
  // Without it React would diff "same value, no change" and skip the
  // re-show animation on a repeated action.
  const [serial, setSerial] = useState(0);
  // State (not a ref) tracks the last-seen `initial` instance so the
  // "adjust state during render" pattern below fires exactly once per
  // new flash. React 19's `refs-in-render` rule disallows
  // `ref.current` access during render — state is the blessed
  // alternative. (See React docs: "Adjusting some state when a prop
  // changes".) The setState calls are conditional, so they don't loop.
  const [lastSeen, setLastSeen] = useState<Flash | null>(initial);

  if (initial && initial !== lastSeen) {
    setLastSeen(initial);
    setFlash(initial);
    setVisible(true);
    setSerial((s) => s + 1);
  }

  // Clear the flash cookie immediately after the toast displays once.
  // Server components have read-only cookies in Next.js 16, so the
  // layout's `popFlash()` can't delete the cookie itself — without
  // this client-side server-action call, the cookie would linger for
  // its full 60s TTL and re-trigger the toast on every layout render
  // (e.g. another admin action that calls revalidatePath would
  // resurface the same toast). Fire-and-forget; if the action fails
  // the cookie still auto-expires after 60s.
  useEffect(() => {
    if (initial) {
      clearFlashCookie().catch(() => {
        /* best-effort — cookie will TTL out either way */
      });
    }
  }, [initial]);

  // Auto-dismiss timer. Resets whenever `serial` ticks so a fresh
  // flash gets its full 5-second budget even if the previous one was
  // mid-dismissal.
  useEffect(() => {
    if (!visible) return;
    const id = window.setTimeout(() => setVisible(false), 5000);
    return () => window.clearTimeout(id);
  }, [serial, visible]);

  return { flash, visible, close: () => setVisible(false) };
}
