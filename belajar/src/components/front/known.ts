/**
 * What this browser already knows, for the front page: read from the places where the lessons and the
 * vocabulary path keep their progress (localStorage only, no account; plan L16). The front page writes
 * one key of its own: the words heard there.
 */
import { exercisesDone } from "@/lib/autoplay/exercises";
import { autoplayStorageKey } from "@/lib/autoplay/persist";
import { batchId, parseProgress } from "@/lib/kosakata-path-core";

export const HEARD_KEY = "belajar:v1:depan-kata";
const PATH_KEY = "belajar:v1:kosakata-bertahap";
const PROGRESS_KEY = "belajar:v1:progress";

/** localStorage, or nothing where it is blocked. */
export type Store = Pick<Storage, "getItem" | "setItem"> | null;

const get = (store: Store, key: string) => {
  try {
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
};

/** The words of the front page that were heard there, by rank. */
export function heardWords(store: Store): number[] {
  return (get(store, HEARD_KEY) ?? "")
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);
}

export function hear(store: Store, rank: number): void {
  const heard = heardWords(store);
  if (heard.includes(rank)) return;
  try {
    store?.setItem(HEARD_KEY, [...heard, rank].join(","));
  } catch {
    // Blocked storage: it still lights up on this page (front.js keeps its own list too).
  }
}

/** A word on the page: its rank, how often it occurs, and the batch of the path that teaches it. */
export type PageWord = { rank: number; count: number; batch: string | null };

export type Known = {
  /** Is this word known: heard here, or its batch was passed? */
  has: (word: Pick<PageWord, "rank" | "batch">) => boolean;
  /** How much of the Qur'an's words that is, 0 to 100. */
  percent: number;
};

export function knownWords(
  passed: Readonly<Record<string, unknown>>,
  heard: readonly number[],
  data: { words: readonly PageWord[]; levels: readonly { n: number; tokens?: readonly number[] }[]; total: number },
): Known {
  const isPassed = (batch: string | null) => batch !== null && Object.hasOwn(passed, batch);
  const has = (w: Pick<PageWord, "rank" | "batch">) => heard.includes(w.rank) || isPassed(w.batch);
  let sum = 0;
  for (const l of data.levels) {
    (l.tokens ?? []).forEach((t, i) => {
      if (isPassed(batchId(l.n, i + 1))) sum += t;
    });
  }
  // A word heard here counts by itself while its batch is not passed yet.
  for (const w of data.words) if (heard.includes(w.rank) && !isPassed(w.batch)) sum += w.count;
  return { has, percent: data.total > 0 ? (sum * 100) / data.total : 0 };
}

export const passedBatches = (store: Store) => parseProgress(get(store, PATH_KEY)).passed;

export type AyahState = "new" | "begun" | "done";

/** How far each ayah is: done when all its exercises are, begun when the lesson remembers a place in it. */
export function ayahStates(store: Store, ayat: readonly { lesson: string; exercises: readonly string[] }[]): AyahState[] {
  let progress: Record<string, unknown> = {};
  try {
    const v: unknown = JSON.parse(get(store, PROGRESS_KEY) ?? "null");
    if (v && typeof v === "object") progress = v as Record<string, unknown>;
  } catch {
    // Not our format: nothing is known.
  }
  return ayat.map(({ lesson, exercises }) => {
    const done = exercisesDone(progress, exercises);
    if (done > 0 && done === exercises.length) return "done";
    return done > 0 || get(store, autoplayStorageKey(lesson)) ? "begun" : "new";
  });
}

/** Which ayah to offer: the first one begun and not done, else the first not done; all done: the first. */
export function ayahToOffer(states: readonly AyahState[]): number {
  const begun = states.indexOf("begun");
  if (begun >= 0) return begun;
  return Math.max(0, states.findIndex((s) => s !== "done"));
}
