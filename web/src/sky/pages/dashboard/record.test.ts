import { afterEach, describe, expect, it, vi } from "vitest";

import { FATIHAH_EXERCISES } from "@/lib/belajar";
import { PROGRESS_KEYS } from "@/lib/progress";
import { SAVED_READINGS_KEY } from "@/lib/saved-readings";
import type { Film } from "@/sky/films";

import { progress } from "./record";

const videos: Film[] = ["AAAAAAAAAA1", "BBBBBBBBBB2", "CCCCCCCCCC3"].map((youtubeId) => ({
  youtubeId,
  title: `Video ${youtubeId}`,
  series: "sirah",
  shape: "vertical",
}));
const week = [
  { slug: "2026-12-31-pendidikan", name: "Pendidikan", to: "/briefings/a" },
  { slug: "2026-12-31-ekonomi", name: "Ekonomi", to: "/briefings/b" },
];
/** What the page counts for a browser that keeps `kept`. */
function counted(kept: Record<string, object | string>, account: { total: number; newest: object[] } | null = null) {
  const text = Object.fromEntries(
    Object.entries(kept).map(([key, v]) => [key, typeof v === "string" ? v : JSON.stringify(v)]),
  );
  const localStorage = { getItem: (key: string) => text[key] ?? null };
  vi.stubGlobal("localStorage", localStorage);
  vi.stubGlobal("window", { localStorage });
  return progress({ videos, week, account });
}
/** Passed batches as Belajar keeps them. */
const passed = (level: number, n: number) =>
  Object.fromEntries(Array.from({ length: n }, (_, i) => [`${level}-${i + 1}`, 1766900000000]));
afterEach(() => vi.unstubAllGlobals());

describe("what the five rings count", () => {
  it("is nothing in a new browser, and every ring still has somewhere to go", () => {
    const p = counted({});
    expect([p.words.words, p.lessons.done, p.done.length, p.lands.length, p.saved.total]).toEqual([0, 0, 0, 0, 0]);
    expect(p.level.n).toBe(1);
    expect(p.offer.youtubeId).toBe("AAAAAAAAAA1");
    expect(p.next?.name).toBeTruthy();
    expect(p.week.map((b: { opened?: unknown }) => b.opened)).toEqual([undefined, undefined]);
  });

  it("does not stumble over a broken record", () => {
    const keys = [...Object.values(PROGRESS_KEYS), SAVED_READINGS_KEY];
    for (const broken of ["{", "[]", "null", '"x"', '{"passed":3}'])
      expect(counted(Object.fromEntries(keys.map((key) => [key, broken]))).words.words).toBe(0);
  });

  it("follows the level being learned, and leaves a finished one until the next is begun", () => {
    const words = (levels: object) => counted({ [PROGRESS_KEYS.words]: { passed: levels } });
    expect(words(passed(1, 3))).toMatchObject({ level: { n: 1, words: 30, finished: 0 } });
    expect(words(passed(1, 10))).toMatchObject({ level: { n: 1, words: 100, finished: 1 } });
    expect(words({ ...passed(0, 2), ...passed(1, 10), ...passed(2, 1) })).toMatchObject({
      level: { n: 2, words: 10, finished: 2 },
    });
  });

  it("says of each word how much of the Qur'an the words up to it are", () => {
    const { wordAt } = counted({});
    const shares = [1, 2, 10, 11, 50, 100].map((m) => wordAt(m).covered);
    expect(shares).toEqual([...shares].sort((a, b) => a - b));
    // 100 words: the number Belajar's own page gives
    expect(shares.at(-1)).toBeGreaterThan(40);
    expect(shares.at(-1)).toBeLessThan(60);
    expect(wordAt(100).covered).toBeCloseTo(
      counted({ [PROGRESS_KEYS.words]: { passed: passed(1, 10) } }).words.covered,
      5,
    );
  });

  it("puts watched videos on the ring, half watched ones apart, and offers neither", () => {
    const p = counted({
      [PROGRESS_KEYS.videos]: {
        AAAAAAAAAA1: { second: 60, length: 60, done: true, when: 1766900000000 },
        BBBBBBBBBB2: { second: 30, length: 90, done: false, when: 1766900001000 },
        ZZZZZZZZZZZ: { second: 60, length: 60, done: true, when: 1766900002000 },
      },
    });
    expect(p.done.map((v: Film) => v.youtubeId)).toEqual(["AAAAAAAAAA1"]);
    expect(p.half.map((v: Film) => v.youtubeId)).toEqual(["BBBBBBBBBB2"]);
    expect(p.offer.youtubeId).toBe("CCCCCCCCCC3");
  });

  it("knows lands from buildings, and does not send anybody where they have been", () => {
    const p = counted({
      [PROGRESS_KEYS.atlas]: { "samarkand-3d": ["Samarkand", 1766900000000], "ruang-qibli": ["Al-Qibli", 1766900000000] },
    });
    expect(p.lands.map((v: { name: string }) => v.name)).toEqual(["Samarkand"]);
    expect(p.lands[0].c).toHaveLength(2);
    expect(p.rooms).toHaveLength(1);
    expect(p.next?.id).not.toBe("samarkand");
  });

  it("offers the ayah that was begun and not finished, also when no exercise of it is done yet", () => {
    expect(counted({}).begun).toBeUndefined();
    expect(counted({ [`${PROGRESS_KEYS.place}al-fatihah/1`]: { v: 1, step: "w3" } }).begun).toBe(1);
    const all = Object.fromEntries(FATIHAH_EXERCISES[0].map((x) => [`al-fatihah/1/${x}`, { score: 1, at: 1 }]));
    expect(counted({ [PROGRESS_KEYS.lessons]: all, [`${PROGRESS_KEYS.place}al-fatihah/1`]: "x" }).begun).toBeUndefined();
    const some = { ...all, [`al-fatihah/2/${FATIHAH_EXERCISES[1][0]}`]: { score: 1, at: 1 } };
    expect(counted({ [PROGRESS_KEYS.lessons]: some }).begun).toBe(2);
  });

  it("counts what the account saved together with the readings of this browser", () => {
    expect(counted({}, { total: 7, newest: [] }).saved.total).toBe(7);
  });
});
