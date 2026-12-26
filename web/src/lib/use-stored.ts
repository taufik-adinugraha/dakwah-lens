"use client";

import { useMemo, useSyncExternalStore } from "react";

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

/** Changes the record of watched videos, or forgets it all (null). Blocked or full storage: nothing is kept. */
export function changeVideoRecord(change: ((rec: VideoRecord) => VideoRecord) | null) {
  const key = PROGRESS_KEYS.videos;
  try {
    if (change) window.localStorage.setItem(key, JSON.stringify(change(videoRecord(read(key)))));
    else window.localStorage.removeItem(key);
    // The browser tells only the other tabs; this tells the components of this page.
    window.dispatchEvent(new StorageEvent("storage", { key }));
  } catch {
    // nothing kept
  }
}
