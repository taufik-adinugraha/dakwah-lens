import { describe, expect, it } from "vitest";

import { PACES } from "@/lib/lessonSteps";
import { createAutoplayState, manifestParts, reduceAutoplay, restoreIndex, type AutoplayEvent, type AutoplaySequence, type AutoplayState, type Pace } from "@/lib/autoplay";
import { SURAHS } from "@/lib/content";

import { stageSequence } from "./build";
import { captionCue } from "./caption";
import { narrationFor, SHARED_NARRATION } from "./manifests";

// THE MEANING FIRST (owner 2026-12-30, from what first-time visitors said: "Yang saya ingat malah
// istilahnya, bukan artinya"): a verse's lesson says what every word means before any grammar.
// Here the real lessons are walked from "Mulai" to the end, as the shipped recordings play them:
// every ayah of every surah, every pace, with the narrator's files, without them (a file that is
// not on the server) and on the English page, which has none. The order of the steps is held by
// sequenceProblems (checks.ts), the machine's rules by autoplay.test.ts.

const LESSONS = SURAHS.flatMap((s) => s.ayat.map((a) => ({ s, a, key: `${s.slug}/${a.ayah}` })));
const FATIHAH = LESSONS.filter((l) => l.s.slug === "al-fatihah");

const over = (a: NonNullable<AutoplayState["activity"]>): AutoplayEvent =>
  a.kind === "narrate" ? { type: "narration_end", token: a.token } : a.kind === "recite" ? { type: "recite_end", token: a.token } : { type: "timer", token: a.token };

type Said = { step: string; what: string; at: number };

/** One lesson from "Mulai" to its end, every exercise left with "Lewati latihan": what is said and
 *  heard, in order, with the moment it starts. `silent`: no narration file can be played. */
function walk(seq: AutoplaySequence, pace: Pace, silent = false): { said: Said[]; ms: number; end: AutoplayState } {
  let s = reduceAutoplay(seq, createAutoplayState(seq, { pace }), { type: "start", pace, reason: "fresh" });
  const said: Said[] = [];
  let ms = 0;
  let token = -1;
  for (let i = 0; i < 6000 && s.phase !== "finished"; i++) {
    const a = s.activity;
    const step = seq.steps[s.idx];
    if (silent && a?.kind === "narrate") {
      s = reduceAutoplay(seq, s, { type: "narration_error", token: a.token });
      continue;
    }
    if (a) {
      // Each line once, however many caption parts or files it has.
      const what = a.kind === "recite" ? (a.target === "ayah" ? "ayah" : a.target === "word" ? `word ${a.word}` : `clip ${a.key}`) : a.kind === "wait" ? null : (captionCue(seq, s)?.line ?? null);
      const again = a.kind !== "recite" && said.at(-1)?.what === what && said.at(-1)?.step === step.id;
      if (a.token !== token && what && !again) said.push({ step: step.id, what, at: ms });
      token = a.token;
      ms += a.kind === "recite" ? Math.max(a.minMs, a.target === "ayah" ? 6000 : a.clip ? a.clip.end - a.clip.start : 900) : a.ms;
      s = reduceAutoplay(seq, s, over(a));
    } else if (s.phase === "ready") s = reduceAutoplay(seq, s, { type: "next" });
    else if (s.phase === "waiting") s = reduceAutoplay(seq, s, { type: "skip" });
    else break;
  }
  return { said, ms, end: s };
}

describe("a verse's lesson from start to end, the meaning first", () => {
  it("no step gets stuck: every ayah, every pace, narrated, without the files, and in English", () => {
    for (const { s, a, key } of LESSONS) {
      for (const [how, seq, silent] of [["narrated", stageSequence(s, a, "id"), false], ["the files missing", stageSequence(s, a, "id"), true], ["English", stageSequence(s, a, "en"), false]] as const) {
        for (const pace of PACES) {
          const { end, said } = walk(seq, pace, silent);
          expect([end.phase, end.idx], `${key} ${how} ${pace}, last: ${said.at(-1)?.what}`).toEqual(["finished", seq.steps.length - 1]);
        }
      }
    }
  });

  it("every line said is a line of the manifests, with its recording, and none is said twice", () => {
    for (const { s, a, key } of LESSONS) {
      for (const pace of PACES) {
        const lines = walk(stageSequence(s, a, "id"), pace).said.flatMap((x) => (/^(?:word |clip |ayah$)/.test(x.what) ? [] : [x.what]));
        for (const id of lines) expect(manifestParts(narrationFor(s.slug)!, id) ?? manifestParts(SHARED_NARRATION!, id), `${key} ${id}`).not.toBeNull();
        expect(lines.filter((id, i) => lines.indexOf(id) !== i), `${key} ${pace}`).toEqual([]);
        // A word is heard once, with its meaning; the ayah's last once more, where the imam stops (and
        // a word that is the example of a new concept, as that example).
        const heard = walk(stageSequence(s, a, "id"), pace).said.filter((x) => x.what.startsWith("word ") && !/^concept:.*:ex$/.test(x.step));
        const once = pace === "pelan" ? 2 : 1;
        for (let n = 1; n <= a.words.length; n++) {
          const mine = heard.filter((x) => x.what === `word ${n}`);
          expect(mine.filter((x) => x.step === `w${n}:recite`).length, `${key} ${pace} word ${n}`).toBe(once);
          expect(mine.filter((x) => x.step !== `w${n}:recite`).map((x) => x.step), `${key} ${pace} word ${n}`).toEqual(n === a.words.length && mine.length > once ? Array(once).fill(`w${n}:compose`) : []);
        }
      }
    }
  });

  it("the words come first: each heard, then what it means, before a term of grammar is explained", () => {
    for (const { s, a, key } of LESSONS) {
      const { said } = walk(stageSequence(s, a, "id"), "biasa");
      const own = `${s.slug}:${a.ayah}:`;
      const from = said.findIndex((x) => x.what === "word 1");
      expect(said.slice(from, from + 2 * a.words.length).map((x) => x.what), key).toEqual(a.words.flatMap((_, i) => [`word ${i + 1}`, `${own}meaning:${i + 1}`]));
      // What stands before them: the welcome, the ayah.
      expect(new Set(said.slice(0, from).map((x) => x.step)), key).toEqual(new Set(["intro", "recite"]));
      // What is new is said right before the first of it is taught, after the last word.
      const next = said.slice(said.findIndex((x) => x.what === `${own}map:new`) + 1)[0];
      expect(next.what, key).toMatch(/:(?:concept:|structure|ex:|learned)/);
    }
  });

  it("the first meaning is heard within about a minute of “Mulai”, in every ayah of Al-Fatihah", () => {
    // (the imam's ayah counted as six seconds)
    const first = FATIHAH.map(({ s, a }) => {
      const { said } = walk(stageSequence(s, a, "id"), "biasa");
      return Math.round(said.find((x) => x.what.endsWith(":meaning:1"))!.at / 1000);
    });
    // (ayah 1 the soonest: it is where a first-time visitor begins)
    expect(first[0]).toBeLessThanOrEqual(55);
    for (const [i, t] of first.entries()) expect(t, `ayah ${i + 1}`).toBeLessThanOrEqual(65);
  });

  it("a lesson left half-finished in the old order opens at one of its steps and plays to its end from there", () => {
    for (const { s, a, key } of LESSONS) {
      const seq = stageSequence(s, a, "id");
      const old = ["map:new", "map:learnt", "map:later", "ex:word-kind", ...a.words.flatMap((_, i) => [`w${i + 1}:recite`, `w${i + 1}`])];
      for (const step of old) {
        const at = restoreIndex(seq, JSON.stringify({ v: 1, step }));
        expect(at, `${key} ${step}`).not.toBeNull();
        // Never past a word that visitor has not heard explained.
        const word = /^w(\d+)/.exec(step)?.[1];
        expect(seq.steps[at!].id, `${key} ${step}`).toBe(!word || step === "w1:recite" ? "w1:recite" : `w${word}`);
      }
    }
  });
});
