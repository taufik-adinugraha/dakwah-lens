import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { getSurah } from "@/lib/content";
import { LIBRARY } from "@/lib/library";
import { quizFor } from "@/lib/quiz-content";

vi.mock("server-only", () => ({}));

import { kosakataAyah, kosakataIndex, kosakataPath } from "@/lib/kosakata";

import { frontData, titleParts } from "./data";
import { ayahStates, ayahToOffer, hear, heardWords, knownWords, passedBatches, type Store } from "./known";
import { pieces } from "./pieces";
import { star } from "@/lib/star";

import { jar, tree } from "./shapes";

const surah = getSurah("al-fatihah")!;
const quiz = quizFor("al-fatihah");
const data = frontData({
  surah,
  quizOf: (n) => quiz?.ayat.find((a) => a.ayah === n),
  index: kosakataIndex(),
  path: kosakataPath(),
  verse: kosakataAyah("2:255")!,
  concepts: LIBRARY.concepts,
  locale: "id",
});

describe("what the front page shows", () => {
  it("has every ayah of Al-Fatihah as the content file writes it", () => {
    expect(data.ayat.map((a) => a.ar)).toEqual(surah.ayat.map((a) => a.ar));
    expect(data.ayat.map((a) => a.href)).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => `/quran/al-fatihah/${n}`));
    expect(data.ayat.every((a) => a.exercises.length > 0 && !/\[\d+\]/.test(a.text))).toBe(true);
  });

  it("stands the tree on the root the last two words of the first ayah share", () => {
    expect(data.root.words).toEqual(surah.ayat[0].words.slice(2).map((w) => w.ar));
    expect(data.root.letters).toEqual(surah.ayat[0].words[2].root);
  });

  it("has the ten most frequent words, each with one short meaning and the recording it already has", () => {
    expect(data.words.map((w) => w.meaning)).toEqual(["dari", "Allah", "apa yang", "tidak", "di, dalam", "sungguh", "berkata", "yang", "di atas", "adalah"]);
    expect(data.words.every((w) => w.voice[0].startsWith("/belajar/media/narration/quran-com/wbw/"))).toBe(true);
    expect(data.words.every((w) => w.batch?.startsWith("1-"))).toBe(true);
  });

  it("finds the ten words in Ayat Kursi, and no other word by mistake", () => {
    const lit = data.verse.words.flatMap((w, i) => (w.rank !== null && w.rank <= 10 ? [[i, w.rank]] : []));
    // Read by eye in the verse: Allahu, la, la, wa-la, ma, fi, wa-ma, fi, alladzi, ma, wa-ma, wa-la, min, bi-ma, wa-la.
    expect(lit).toEqual([[0, 2], [1, 4], [7, 4], [10, 4], [13, 3], [14, 5], [16, 3], [17, 5], [21, 8], [27, 3], [30, 3], [32, 4], [35, 1], [38, 3], [44, 4]]);
    expect(data.verse.words).toHaveLength(50);
    expect(data.verse.text).not.toContain("[96]");
  });

  it("draws the graph from the list's own figures, always rising, with every level on it", () => {
    const at = new Map(data.curve);
    expect(data.curve.every(([, p], i) => i === 0 || p >= data.curve[i - 1][1])).toBe(true);
    for (const l of data.levels) expect(at.get(l.words)).toBeCloseTo(l.percent, 2);
    // "100 kata, separuh lebih Al-Qur'an" (messages Front.words_line)
    expect(at.get(100)).toBeGreaterThan(50);
  });

  it("splits a concept's title into its name and what it is", () => {
    expect(titleParts("[[Huruf jar|huruf-jar]] (kata depan) dan [[isim majrur]]")).toEqual({ name: "Huruf jar dan isim majrur", note: "kata depan" });
    expect(titleParts("Lam: menafikan dan menjazmkan")).toEqual({ name: "Lam", note: "menafikan dan menjazmkan" });
    expect(titleParts("Hal (keterangan keadaan)")).toEqual({ name: "Hal", note: "keterangan keadaan" });
    expect(data.concepts.every((c) => c.name && !/[[\]()|]/.test(c.name))).toBe(true);
  });
});

describe("its drawings", () => {
  it("has one leaf for every concept, all inside the picture and none on top of another", () => {
    const { leaves } = tree(data.concepts);
    expect(new Set(leaves.map((l) => l.concept.id)).size).toBe(LIBRARY.concepts.length);
    const at = leaves.map((l) => [parseFloat(l.left) * 6, parseFloat(l.top) * 6]);
    expect(at.every(([x, y]) => x > 10 && x < 590 && y > 10 && y < 440)).toBe(true);
    for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(48);
  });

  it("fills a jar to its height, the same way every time", () => {
    const words = data.jarWords;
    expect(jar(words, 57.5, 9)).toEqual(jar(words, 57.5, 9));
    const [half, full] = [jar(words, 57.5, 9).words, jar(words, 97, 5).words];
    expect(full.length).toBeGreaterThan(half.length);
    expect(half.every((w) => w.y > 143 - 103 * 0.6 && w.x > 14 && w.x < 106)).toBe(true);
    expect(star().match(/ /g)).toHaveLength(16);
  });
});

describe("a hyphenated word", () => {
  it("is one piece with what is written against it, and nothing else is", () => {
    expect(pieces("jalan orang-orang (makhluk-Nya), di Al-Qur'an.")).toEqual(["jalan ", "orang-orang", " ", "(makhluk-Nya),", " di ", "Al-Qur'an.", ""]);
    expect(pieces("Jamak -ūna/-īna, wa – atau")).toEqual(["Jamak -ūna/-īna, wa – atau"]);
    for (const text of [data.verse.text, ...data.ayat.map((a) => a.text)]) expect(pieces(text).join("")).toBe(text);
  });
});

describe("what this browser knows", () => {
  const storeOf = (items: Record<string, string>): Store => ({ getItem: (k) => items[k] ?? null, setItem: (k, v) => void (items[k] = v) });

  it("counts the words heard here, and never twice once their batch is passed", () => {
    const store = storeOf({});
    hear(store, 1);
    hear(store, 1);
    hear(store, 2);
    expect(heardWords(store)).toEqual([1, 2]);
    const src = { words: data.words, levels: data.levels, total: data.totalTokens };
    expect(knownWords({}, heardWords(store), src).percent).toBeCloseTo(7.94, 2);
    const passed = { "1-1": { score: 9, total: 10, at: 0 } };
    expect(knownWords(passed, [1, 2], src).percent).toBeCloseTo(knownWords(passed, [], src).percent, 6);
    expect(knownWords(passed, [], src).has(data.words[0])).toBe(true);
  });

  it("reads the lessons' own notes: which ayah is done, and which one to offer", () => {
    const done = Object.fromEntries(data.ayat[0].exercises.map((id) => [id, { score: 1, at: 1 }]));
    const items: Record<string, string> = { "belajar:v1:progress": JSON.stringify(done), "belajar:v1:autoplay:al-fatihah/3": '{"v":1,"step":"w1"}' };
    const states = ayahStates(storeOf(items), data.ayat);
    expect(states).toEqual(["done", "new", "begun", "new", "new", "new", "new"]);
    expect(ayahToOffer(states)).toBe(2);
    expect(ayahToOffer(["done", "new"])).toBe(1);
    expect(ayahToOffer(["done", "done"])).toBe(0);
  });

  it("stands blocked or broken storage", () => {
    const blocked: Store = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(() => hear(blocked, 1)).not.toThrow();
    expect(heardWords(blocked)).toEqual([]);
    expect(passedBatches(storeOf({ "belajar:v1:kosakata-bertahap": "{" }))).toEqual({});
    expect(ayahStates(storeOf({ "belajar:v1:progress": "[" }), data.ayat).every((s) => s === "new")).toBe(true);
    expect(ayahStates(null, data.ayat)).toHaveLength(7);
  });
});

it("keeps the names of the lessons' storage in step with where they are written", () => {
  const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
  const known = read("src/components/front/known.ts");
  for (const file of ["src/hooks/useProgress.ts", "src/hooks/useKosakataProgress.ts"]) {
    const key = /const KEY = ("belajar:v1:[^"]+")/.exec(read(file))?.[1];
    expect(known).toContain(key ?? "no key found");
  }
});
