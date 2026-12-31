import { record } from "./progress";

/**
 * Readings somebody saved on this device (khutbah, kajian, du'a, articles): no account needed, and
 * nothing is sent. Kept in localStorage under SAVED_READINGS_KEY as `{ [ref]: SavedReading }`, where
 * `ref` is the address of the page without its language: "d/2026-12-24-sosial-keluarga/khutbah",
 * "doa/tidur", "m/2026-12-24-sosial-keluarga", "briefings/2026-12-24-sosial-keluarga", "media/video/<YouTube id>". The page's title,
 * kind, theme and opening words are kept too, so the list can be drawn without asking the server. An entry that makes no sense is left out.
 */
export const SAVED_READINGS_KEY = "simpan:v1:bacaan";

export type SavedReading = {
  /** The title of the page. */
  name: string;
  /** When it was saved, in milliseconds. */
  when: number;
  kind: "bacaan";
  payload: {
    /** What it is: "Khutbah Jumat", "Doa". */
    section: string;
    theme: string;
    /** Its opening sentences. */
    text: string;
  };
};
export type SavedReadings = Record<string, SavedReading>;

const REF = /^(?:(?:d|briefings)\/[\w-]{2,90}\/[a-z]+(?:-\d)?|briefings\/[\w-]{2,90}|doa\/[a-z0-9-]{1,60}|m\/[\w-]{2,90}|media\/video\/[\w-]{11})$/;
/** More than anybody reads again; the oldest ones go first. */
const KEPT = 300;

export function savedReadings(raw: string | null): SavedReadings {
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
  return Object.fromEntries(
    Object.entries(record(raw)).flatMap(([ref, v]) => {
      if (!REF.test(ref) || typeof v !== "object" || v === null) return [];
      const { name, when, payload } = v as Record<string, unknown>;
      if (typeof name !== "string" || !name || typeof when !== "number" || !(when > 0)) return [];
      const p = (typeof payload === "object" && payload !== null ? payload : {}) as Record<string, unknown>;
      return [
        [
          ref,
          {
            name: name.slice(0, 200),
            when,
            kind: "bacaan" as const,
            payload: { section: text(p.section, 60), theme: text(p.theme, 80), text: text(p.text, 400) },
          },
        ],
      ];
    }),
  );
}

/** The record with one reading added, or without it (`null`). */
export function withReading(all: SavedReadings, ref: string, reading: SavedReading | null): SavedReadings {
  const rest = Object.fromEntries(Object.entries(all).filter(([r]) => r !== ref));
  if (!reading) return rest;
  const entries = Object.entries({ ...rest, [ref]: reading });
  return Object.fromEntries(entries.sort((a, b) => b[1].when - a[1].when).slice(0, KEPT));
}

/** The newest first. */
export function savedList(all: SavedReadings): (SavedReading & { ref: string })[] {
  return Object.entries(all)
    .map(([ref, reading]) => ({ ref, ...reading }))
    .sort((a, b) => b.when - a.when);
}

/* ---------- in the browser ---------- */

export function readSaved(): SavedReadings {
  try {
    return savedReadings(window.localStorage.getItem(SAVED_READINGS_KEY));
  } catch {
    return {}; // blocked storage
  }
}

/** Saves a reading, or lets it go (`null`). False when this browser keeps nothing. */
export function changeSaved(ref: string, reading: SavedReading | null): boolean {
  try {
    window.localStorage.setItem(SAVED_READINGS_KEY, JSON.stringify(withReading(readSaved(), ref, reading)));
    // The browser tells only the other tabs; this tells the rest of this page.
    window.dispatchEvent(new StorageEvent("storage", { key: SAVED_READINGS_KEY }));
    return true;
  } catch {
    return false;
  }
}
