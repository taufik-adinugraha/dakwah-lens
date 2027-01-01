/* What this browser remembers of the visitor (lib/progress.ts and its neighbours), counted for the five rings. */
import { FATIHAH_EXERCISES, KOSAKATA_LEVELS, KOSAKATA_LEVEL0_BATCHES, KOSAKATA_TOKENS } from "@/lib/belajar";
import { briefingRecord, openedBriefings } from "@/lib/briefing-record";
import { halfWatched, nextVideos } from "@/lib/next-video";
import { atlasVisits, lessonProgress, PROGRESS_KEYS, record, wordProgress } from "@/lib/progress";
import { readSaved, savedList } from "@/lib/saved-readings";
import { videoRecord } from "@/lib/video-record";

import places from "@/sky/places.json";

import content from "./content.json";

/** How many briefings of the weeks before are shown. */
const EARLIER = 4;
/** The first places to offer to somebody who has not been anywhere. */
const PLACES_FIRST = ["samarkand", "istanbul", "kairo", "damaskus", "granada", "bukhara", "fez", "delhi", "banten"];

const kept = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const byId = new Map(places.map(([id, name, lon, lat]) => [id, { id, name, c: [lon, lat] }]));

/** @param {{ videos: import("@/sky/films").Film[], week: { slug: string, name: string, to: string }[], account: { total: number, newest: object[] } | null }} data */
export function progress(data) {
  /* words: the ring follows the level being learned */
  const words = wordProgress(kept(PROGRESS_KEYS.words)),
    { passed } = record(kept(PROGRESS_KEYS.words)),
    has = (level, batch) => typeof passed === "object" && passed !== null && Object.hasOwn(passed, `${level}-${batch}`),
    open = words.levels.findIndex((l) => l.words < l.total),
    /* until the next level is begun, the one before it stays there, full */
    at = open < 0 ? words.levels.length - 1 : open && !words.levels[open].words ? open - 1 : open,
    zero = Array.from({ length: KOSAKATA_LEVEL0_BATCHES }, (_, i) => has(0, i + 1)).filter(Boolean).length,
    level = {
      ...words.levels[at],
      finished: words.levels.filter((l) => l.words >= l.total).length + (zero === KOSAKATA_LEVEL0_BATCHES ? 1 : 0),
    },
    known = [
      ...content.words.map(([ar, count, voice, id, en], i) => ({
        ar,
        count,
        voice,
        id,
        en,
        level: 1,
        batch: Math.floor(i / 10) + 1,
      })),
      ...content.first.flatMap((l, i) => l.map((ar, j) => ({ ar, level: i + 2, batch: j + 1 }))),
    ].filter((w) => has(w.level, w.batch));
  /** The first word of a batch. */
  const wordOf = (l, b) =>
    l === 0 ? content.parts[b - 1] : l === 1 ? content.words[(b - 1) * 10][0] : content.first[l - 2][b - 1];
  /** The word at place m of the level on the ring, and how much of the Qur'an the words up to it are, in percent. */
  const wordAt = (m) => {
    const { n } = level,
      b = Math.floor((m - 1) / 10),
      all = KOSAKATA_LEVELS[n - 1].tokens;
    let tokens = 0;
    KOSAKATA_LEVELS.slice(0, n - 1).forEach((l) => l.tokens.forEach((x) => (tokens += x)));
    all.slice(0, b).forEach((x) => (tokens += x));
    tokens += n === 1 ? content.words.slice(b * 10, m).reduce((sum, w) => sum + w[1], 0) : (all[b] * (m - b * 10)) / 10;
    return { ar: n === 1 ? content.words[m - 1][0] : wordOf(n, b + 1), covered: (tokens * 100) / KOSAKATA_TOKENS };
  };

  /* places: lands on the ring, buildings beside them */
  const visits = atlasVisits(kept(PROGRESS_KEYS.atlas)),
    lands = visits
      .filter((v) => v.at.endsWith("-3d"))
      .map((v) => ({ at: v.at, name: v.name, c: byId.get(v.at.slice(0, -3))?.c })),
    rooms = visits.filter((v) => v.at.startsWith("ruang-")),
    been = new Set(lands.map((v) => v.at.slice(0, -3))),
    next = [...PLACES_FIRST, ...byId.keys()].find((id) => byId.has(id) && !been.has(id)) ?? PLACES_FIRST[0];

  /* videos of the channel that are still there */
  const rec = videoRecord(kept(PROGRESS_KEYS.videos)),
    done = data.videos
      .filter((v) => rec[v.youtubeId]?.done)
      .sort((a, b) => rec[b.youtubeId].when - rec[a.youtubeId].when),
    half = halfWatched(data.videos, rec);

  /* briefings: this week's on the ring, the ones before beside them */
  const opened = briefingRecord(kept(PROGRESS_KEYS.briefings)),
    now = new Set(data.week.map((b) => b.slug));

  const lessons = lessonProgress(kept(PROGRESS_KEYS.lessons), "al-fatihah", FATIHAH_EXERCISES);
  /* the first ayah begun and not finished, as Belajar's own first page has it (known.ts there): an exercise done, or a
     place its lesson remembers ("belajar:v1:autoplay:<surah>/<ayah>") */
  const begun = FATIHAH_EXERCISES.map((_, i) => i + 1).find(
    (n) => !lessons.ayahs.includes(n) && (lessons.begun.includes(n) || kept(`${PROGRESS_KEYS.place}al-fatihah/${n}`)),
  );

  const readings = savedList(readSaved());
  return {
    words,
    level,
    known,
    wordOf,
    wordAt,
    lessons,
    begun,
    lands,
    rooms,
    next: byId.get(next),
    /* a place the atlas got after content.json was made counts too */
    places: byId.size + lands.filter((v) => !v.c).length,
    rec,
    done,
    half,
    offer: nextVideos(data.videos, rec, { visits })[0],
    week: data.week.map((b) => ({ ...b, opened: opened[b.slug]?.parts })),
    earlier: openedBriefings(opened)
      .filter((b) => !now.has(b.slug))
      .slice(0, EARLIER),
    saved: {
      total: (data.account?.total ?? 0) + readings.length,
      readings,
    },
  };
}

export const AYAHS = content.ayahs;
