import { record } from "./progress";
import { YOUTUBE_ID } from "./video";

/**
 * Which videos this browser has watched on our site, kept in localStorage under
 * PROGRESS_KEYS.videos and never sent anywhere. YouTube tells no site what somebody watched there,
 * so a video seen on YouTube itself counts only when the visitor says so ("Sudah nonton").
 */
export type Watched = {
  /** The furthest second reached. */
  second: number;
  /** The video's length in seconds; 0 when the player never said. */
  length: number;
  done: boolean;
  /** Marked by the visitor, not by the player. */
  byHand: boolean;
  /** The last time it was watched or marked, in milliseconds. */
  when: number;
};
export type VideoRecord = Record<string, Watched>;

/** Watched this far counts as watched: the last seconds are the question and the sources. */
const DONE_SHARE = 0.9;
/** Less than this is a look, not a video half watched. */
const STARTED_SECONDS = 10;

const amount = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : 0);

/** The stored record; an entry that makes no sense is left out. */
export function videoRecord(raw: string | null): VideoRecord {
  return Object.fromEntries(
    Object.entries(record(raw)).flatMap(([id, v]) => {
      if (!YOUTUBE_ID.test(id) || typeof v !== "object" || v === null) return [];
      const { second, length, done, byHand, when } = v as Record<string, unknown>;
      if (!amount(when)) return [];
      const entry: Watched = {
        second: amount(second),
        length: amount(length),
        done: done === true,
        byHand: byHand === true,
        when: amount(when),
      };
      return [[id, entry]];
    }),
  );
}

/** The record after the player said where the video is. */
export function watchedTo(
  rec: VideoRecord,
  id: string,
  at: { second: number; length: number; ended?: boolean },
  when: number,
): VideoRecord {
  const old = rec[id];
  const length = at.length || old?.length || 0;
  const second = Math.floor(Math.max(at.second, old?.second ?? 0));
  const reached = at.ended === true || (length > 0 && second >= length * DONE_SHARE);
  return {
    ...rec,
    [id]: {
      second,
      length,
      done: reached || old?.done === true,
      byHand: !reached && old?.byHand === true,
      when,
    },
  };
}

/** The record after "Sudah nonton". */
export function marked(rec: VideoRecord, id: string, when: number): VideoRecord {
  const { second, length } = rec[id] ?? { second: 0, length: 0 };
  return { ...rec, [id]: { second, length, done: true, byHand: true, when } };
}

/** The record after "Batalkan": not watched, or half watched as it was before the mark. */
export function unmarked(rec: VideoRecord, id: string): VideoRecord {
  const { [id]: old, ...rest } = rec;
  return old?.byHand && old.second > 0 ? { ...rest, [id]: { ...old, done: false, byHand: false } } : rest;
}

/** The second to go on from; 0 when there is nothing to go on with. */
export function resumeAt(w: Watched | undefined): number {
  return w && !w.done && w.second >= STARTED_SECONDS ? w.second : 0;
}

/** How much of the video was watched, in percent, for the thin line on its cover. */
export function watchedShare(w: Watched): number {
  return w.length ? Math.min(100, (w.second * 100) / w.length) : 0;
}

/** 65 → "1:05". */
export function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
}
