"use client";

import { type BriefingRecord, briefingRecord } from "./briefing-record";
import { PROGRESS_KEYS } from "./progress";
import { type VideoRecord, videoRecord } from "./video-record";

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
    if (change) window.localStorage.setItem(key, JSON.stringify(change(window.localStorage.getItem(key))));
    else window.localStorage.removeItem(key);
    // The browser tells only the other tabs; this tells this page.
    window.dispatchEvent(new StorageEvent("storage", { key }));
  } catch {
    // nothing kept
  }
}
