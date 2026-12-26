"use client";

import { useMemo, useSyncExternalStore } from "react";

import { type BriefingRecord, briefingRecord } from "./briefing-record";
import { PROGRESS_KEYS } from "./progress";
import { type VideoRecord, videoRecord } from "./video-record";

function subscribe(changed: () => void) {
  window.addEventListener("storage", changed);
  // Back from Belajar or the atlas in the same tab: the page may come out of the browser's memory.
  window.addEventListener("pageshow", changed);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener("pageshow", changed);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null; // blocked storage
  }
}

/** One localStorage value: undefined on the server and in the first render, when it isn't known yet. */
export function useStored(key: string): string | null | undefined {
  return useSyncExternalStore<string | null | undefined>(
    subscribe,
    () => read(key),
    () => undefined,
  );
}

/** Which videos this browser has watched; empty until it is known. */
export function useVideoRecord(): VideoRecord {
  const raw = useStored(PROGRESS_KEYS.videos);
  return useMemo(() => videoRecord(raw ?? null), [raw]);
}

/** Which briefings this browser has opened; empty until it is known. */
export function useBriefingRecord(): BriefingRecord {
  const raw = useStored(PROGRESS_KEYS.briefings);
  return useMemo(() => briefingRecord(raw ?? null), [raw]);
}

/** Changes the record of watched videos, or forgets it all (null). */
export function changeVideoRecord(change: ((rec: VideoRecord) => VideoRecord) | null) {
  write(PROGRESS_KEYS.videos, change && ((raw) => change(videoRecord(raw))));
}

export function changeBriefingRecord(change: (rec: BriefingRecord) => BriefingRecord) {
  write(PROGRESS_KEYS.briefings, (raw) => change(briefingRecord(raw)));
}

/** Blocked or full storage: nothing is kept. */
function write(key: string, change: ((raw: string | null) => object) | null) {
  try {
    if (change) window.localStorage.setItem(key, JSON.stringify(change(read(key))));
    else window.localStorage.removeItem(key);
    // The browser tells only the other tabs; this tells the components of this page.
    window.dispatchEvent(new StorageEvent("storage", { key }));
  } catch {
    // nothing kept
  }
}
