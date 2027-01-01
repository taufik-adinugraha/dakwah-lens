"use client";

import { useSyncExternalStore } from "react";

import { OLD_SIZE_KEY, SIZE_KEY, sizeOf, stepOf, type TextSize } from "@/lib/textSize";

/**
 * "Ukuran huruf" (docs/belajar-research/senior-ux.md §3.4): the learner's
 * text size, one choice with the reading pages of the website (lib/textSize.ts),
 * applied as html[data-text-size] (see
 * globals.css: a percentage of the browser default, so the learner's own
 * OS/browser setting is still respected). The inline script in the head
 * (lib/textSize.ts) applies the stored value before first paint; this
 * hook keeps the switch in step with it. Same pattern as useProgress:
 * useSyncExternalStore keeps SSR and the first client render equal
 * ("normal"), then reads storage, with no setState in an effect.
 */
const listeners = new Set<() => void>();
// Fallback when storage is blocked (private mode): the choice still applies
// for this page view, it just isn't remembered.
let memory: TextSize = "normal";

function read(): TextSize {
  try {
    return sizeOf(window.localStorage.getItem(SIZE_KEY), window.localStorage.getItem(OLD_SIZE_KEY)) ?? memory;
  } catch {
    return memory;
  }
}

function applyToDocument(size: TextSize) {
  try {
    const root = document.documentElement;
    if (size === "normal") delete root.dataset.textSize;
    else root.dataset.textSize = size;
  } catch {
    // no document (never on the client) — nothing to apply
  }
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  // Another tab changed the size: follow it here too.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== SIZE_KEY) return;
    applyToDocument(sizeOf(e.newValue, null) ?? "normal");
    cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

export function setTextSize(size: TextSize) {
  memory = size;
  try {
    window.localStorage.setItem(SIZE_KEY, stepOf(size));
  } catch {
    // blocked storage: keep the in-memory choice
  }
  applyToDocument(size);
  listeners.forEach((l) => l());
}

export function useTextSize(): [TextSize, (s: TextSize) => void] {
  const size = useSyncExternalStore(subscribe, read, () => "normal" as const);
  return [size, setTextSize];
}
