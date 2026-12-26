import {
  KOSAKATA_BATCH_WORDS,
  KOSAKATA_LEVEL0_BATCHES,
  KOSAKATA_LEVELS,
  KOSAKATA_TOKENS,
} from "./belajar";

/**
 * What a visitor has done, read from this browser. Belajar (belajar/src/hooks), the atlas
 * (hitung.js), the videos' pages (video-record.ts) and the briefings' (briefing-record.ts) keep it
 * in localStorage on the same address, so the progress page can read it without sending anything:
 * the privacy page promises that it stays in the browser. Anything malformed counts as no progress.
 */
export const PROGRESS_KEYS = {
  words: "belajar:v1:kosakata-bertahap",
  lessons: "belajar:v1:progress",
  atlas: "atlas:v1:dikunjungi",
  videos: "video:v1:ditonton",
  briefings: "briefing:v1:dibuka",
} as const;

/** What the first level alone gives: a hundred words, and their share of the Qur'an in percent. */
export const FIRST_LEVEL = {
  words: KOSAKATA_LEVELS[0].to,
  covered: (KOSAKATA_LEVELS[0].tokens.reduce((a, b) => a + b, 0) * 100) / KOSAKATA_TOKENS,
};

export type Batch = { level: number; batch: number };
export type LevelProgress = { n: number; from: number; to: number; words: number; total: number };
export type WordProgress = {
  words: number;
  /** Share of the Qur'an's words that the passed batches cover, in percent. */
  covered: number;
  levels: LevelProgress[];
  /** The first batch not passed yet; null when all are. */
  next: Batch | null;
  started: boolean;
};

/** A stored JSON object; anything else is an empty one. */
export function record(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    const v: unknown = JSON.parse(raw);
    return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function wordProgress(raw: string | null): WordProgress {
  const { passed } = record(raw);
  const has = (level: number, batch: number) =>
    typeof passed === "object" && passed !== null && Object.hasOwn(passed, `${level}-${batch}`);

  let next: Batch | null = null;
  let started = false;
  let covered = 0;
  const visit = (level: number, batch: number) => {
    const done = has(level, batch);
    if (done) started = true;
    else next ??= { level, batch };
    return done;
  };
  for (let b = 1; b <= KOSAKATA_LEVEL0_BATCHES; b++) visit(0, b);
  const levels = KOSAKATA_LEVELS.map(({ n, from, to, tokens }) => {
    let words = 0;
    tokens.forEach((count, i) => {
      if (!visit(n, i + 1)) return;
      words += KOSAKATA_BATCH_WORDS;
      covered += count;
    });
    return { n, from, to, words, total: to - from + 1 };
  });
  return {
    words: levels.reduce((sum, l) => sum + l.words, 0),
    covered: (covered * 100) / KOSAKATA_TOKENS,
    levels,
    next,
    started,
  };
}

/** The ayahs of a surah with at least one finished exercise: the rule of Belajar's own check mark
 *  (AyahProgressMark.tsx), whose ids are "<surah>/<ayah>/<exercise>". */
export function ayahsDone(raw: string | null, surah: string, ayahs: number): number[] {
  const done = new Set(Object.keys(record(raw)).map((id) => id.split("/").slice(0, 2).join("/")));
  return Array.from({ length: ayahs }, (_, i) => i + 1).filter((n) => done.has(`${surah}/${n}`));
}

export type AtlasVisit = { at: string; name: string; when: number };

/** Lands ("baghdad-3d") and buildings ("ruang-qibli") this browser has been inside, newest first. */
export function atlasVisits(raw: string | null): AtlasVisit[] {
  return Object.entries(record(raw))
    .flatMap(([at, v]) => {
      if (!/^([a-z]{2,24}-3d|ruang-[a-z]{2,24})$/.test(at) || !Array.isArray(v)) return [];
      const [name, when] = v as unknown[];
      return typeof name === "string" && name && typeof when === "number" ? [{ at, name: name.slice(0, 60), when }] : [];
    })
    .sort((a, b) => b.when - a.when);
}
