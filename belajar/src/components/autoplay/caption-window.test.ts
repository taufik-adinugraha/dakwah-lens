import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { clearAyah, clearExercise, linesOf, revealBy, windowAt, wordsInSight } from "./captionWindow";

const read = (rel: string) => readFileSync(fileURLToPath(new URL(`../../../${rel}`, import.meta.url)), "utf8");

describe("the lines of a caption", () => {
  it("puts the pieces of one line together, an Arabic one taller than the words beside it", () => {
    // Two lines at 30 px; on the second an Arabic word whose box is 42 px, then a third line.
    const pieces = [
      { top: 3, bottom: 27 },
      { top: 3, bottom: 27 },
      { top: 42, bottom: 66 },
      { top: 34, bottom: 76 },
      { top: 42, bottom: 66 },
      { top: 83, bottom: 107 },
    ];
    expect(linesOf(pieces, 110)).toEqual([
      { top: 0, bottom: 30.5 },
      { top: 30.5, bottom: 79.5 },
      { top: 79.5, bottom: 110 },
    ]);
  });

  it("has none in an empty text", () => {
    expect(linesOf([], 0)).toEqual([]);
  });
});

describe("the window that goes along with the voice", () => {
  const at = (count: number, max: number) => Array.from({ length: count }, (_, now) => windowAt(count, now, max));

  it("shows at most four lines of a line of fourteen, and always the one being said", () => {
    const seen = at(14, 4);
    seen.forEach(({ from, to }, now) => {
      expect(to - from).toBe(4);
      expect(now >= from && now < to, `line ${now} in ${from}–${to}`).toBe(true);
    });
    expect([seen[0], seen[1], seen[2], seen[13]]).toEqual([{ from: 0, to: 4 }, { from: 0, to: 4 }, { from: 1, to: 5 }, { from: 10, to: 14 }]);
  });

  it("shows two with the phone on its side: the one being said and the next", () => {
    expect(at(5, 2)).toEqual([{ from: 0, to: 2 }, { from: 1, to: 3 }, { from: 2, to: 4 }, { from: 3, to: 5 }, { from: 3, to: 5 }]);
  });

  it("never goes back", () => {
    for (const max of [2, 4]) for (const count of [1, 3, 6, 14]) at(count, max).forEach(({ from }, i, all) => i && expect(from).toBeGreaterThanOrEqual(all[i - 1].from));
  });

  it("leaves a short text whole", () => {
    expect(at(3, 4)).toEqual([0, 1, 2].map(() => ({ from: 0, to: 3 })));
  });
});

describe("the word a line is about, clear of the card and the panel", () => {
  const room = { top: 8, bottom: 300 };

  it("does not move the page when it is in sight", () => {
    expect(revealBy({ top: 100, bottom: 230 }, room)).toBe(0);
  });

  it("moves it as far as the word needs, up or down", () => {
    expect(revealBy({ top: 250, bottom: 380 }, room)).toBe(80);
    expect(revealBy({ top: -40, bottom: 90 }, room)).toBe(-48);
  });

  it("is the word the imam is at while he recites, and else all the words marked", () => {
    expect(wordsInSight(7, [1, 2, 3, 4, 5, 6, 7])).toEqual([7]);
    expect(wordsInSight(null, [2, 3])).toEqual([2, 3]);
  });

  it("shows the top of an ayah too tall for the room", () => {
    expect(revealBy({ top: 60, bottom: 460 }, room)).toBe(52);
  });
});

describe("an exercise above the panel", () => {
  const room = { top: 8, bottom: 508 };
  const boxes = (top: number, bottom: number) => [top - 100, top, bottom - 180].map((t) => ({ top: t, bottom }));

  it("shows the prompt, the question and its answers where they fit", () => {
    expect(clearExercise(boxes(200, 560), room)).toBe(52);
    expect(clearExercise(boxes(200, 500), room)).toBe(0);
  });

  it("lets the prompt go first, then the question: the answers are always in sight", () => {
    expect(clearExercise(boxes(200, 680), room)).toBe(172);
    expect(clearExercise(boxes(200, 800), room)).toBe(292);
    expect(clearExercise([], room)).toBe(0);
  });
});

describe("the ayah under the card", () => {
  const room = { top: 8, bottom: 300 };
  const two = { top: 191, bottom: 441 };
  const long = { top: 191, bottom: 700 };

  it("stands clear as a whole when it fits, whatever the line is about", () => {
    expect(clearAyah(two, null, room, true)).toBe(141);
    expect(clearAyah(two, { top: 191, bottom: 310 }, room, true)).toBe(141);
    expect(clearAyah({ top: 20, bottom: 270 }, null, room, true)).toBe(0);
  });

  it("shows the words of a longer one, and ends above a card that is about no word", () => {
    expect(clearAyah(long, { top: 191, bottom: 310 }, room, true)).toBe(10);
    expect(clearAyah(long, null, room, true)).toBe(400);
    expect(clearAyah({ top: -250, bottom: 259 }, null, room, true)).toBe(0);
  });

  it("comes back when the page is still down at the answers of the exercise before", () => {
    expect(clearAyah({ top: -177, bottom: -58 }, null, room, true)).toBe(-185);
    expect(clearAyah({ top: -600, bottom: -91 }, null, room, true)).toBe(-99);
  });

  it("moves nothing when there is neither a card nor a word", () => {
    expect(clearAyah(long, null, room, false)).toBe(0);
  });
});

describe("the stage", () => {
  const stage = read("src/components/lesson/LessonStage.tsx");

  it("keeps the caption to four lines, two on a phone on its side, and hands it to the window", () => {
    expect(stage).toContain("[--caption-lines:4]");
    expect(stage).toContain("low:[--caption-lines:2]");
    expect(stage).toContain("useCaptionWindow(captionRef, ap.caption, state.activity, live);");
    // An exercise's prompt: two lines at one height, so that nothing it says moves the answers under it.
    expect(stage).toContain("h-[4.9em] min-h-[4.9em] [--caption-lines:2]");
    expect(read("src/app/globals.css")).toContain("@custom-variant low (@media (orientation: landscape) and (max-height: 36rem));");
  });

  it("finds every word of the ayah by its place, playable or not", () => {
    expect(read("src/components/lesson/AyahPlayer.tsx").match(/data-word=\{w\.index\}/g)).toHaveLength(2);
  });
});
