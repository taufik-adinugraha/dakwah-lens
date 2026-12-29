"use client";

import { useEffect } from "react";

import { applyLight, lightNow } from "@/lib/light";

/**
 * Keeps the light right while a page stays open (a lesson begun at 15.50 is in the evening light from
 * 16.00 on): it looks at the clock every half minute, and at once when the learner comes back to the tab.
 * The first light is already there before the first paint (the head's script, src/lib/light.ts).
 */
export function SkyClock() {
  useEffect(() => {
    const look = () => {
      if (!document.hidden) applyLight(lightNow());
    };
    look();
    const timer = window.setInterval(look, 30_000);
    document.addEventListener("visibilitychange", look);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, []);
  return null;
}
