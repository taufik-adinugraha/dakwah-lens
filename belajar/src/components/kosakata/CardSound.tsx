"use client";

import { useEffect } from "react";

import { opensCard, wakeCardAudio } from "@/lib/card-sound";

/** On every Kosakata page: the tap on a link to a card also wakes the card's sound (src/lib/card-sound.ts). Draws nothing. */
export function CardSound() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // opens somewhere else
      const link = e.target instanceof Element ? e.target.closest("a") : null;
      if (link && opensCard(link.pathname)) wakeCardAudio();
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
