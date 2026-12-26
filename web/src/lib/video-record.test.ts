import { describe, expect, it } from "vitest";

import { clock, marked, resumeAt, unmarked, type VideoRecord, videoRecord, watchedShare, watchedTo } from "@/lib/video-record";

const ID = "DT4FA5fBk98";
const entry = (over = {}) => ({ second: 65, length: 170, done: false, byHand: false, when: 1000, ...over });

describe("videoRecord", () => {
  it("reads back what was stored", () => {
    const rec: VideoRecord = { [ID]: entry() };
    expect(videoRecord(JSON.stringify(rec))).toEqual(rec);
  });

  it("counts anything malformed as nothing watched, never an error", () => {
    for (const raw of [null, "", "{", "null", "[]", "7", '"x"']) expect(videoRecord(raw)).toEqual({});
    const odd = {
      [ID]: entry({ second: "65", length: null, done: "yes", byHand: 1 }),
      zCy5CPyz9g0: entry({ when: "today" }),
      IdojE6VOaMk: null,
      W927M4I_sTE: [1, 2],
      "not an id": entry(),
      __proto__: entry(),
    };
    expect(videoRecord(JSON.stringify(odd))).toEqual({ [ID]: entry({ second: 0, length: 0 }) });
  });
});

describe("watchedTo", () => {
  it("keeps the furthest second, the length and the time", () => {
    let rec = watchedTo({}, ID, { second: 40.7, length: 170 }, 1);
    rec = watchedTo(rec, ID, { second: 12, length: 0 }, 2);
    expect(rec[ID]).toEqual({ second: 40, length: 170, done: false, byHand: false, when: 2 });
  });

  it("is done at 90 percent, or when the player says it ended", () => {
    expect(watchedTo({}, ID, { second: 152, length: 170 }, 1)[ID].done).toBe(false);
    expect(watchedTo({}, ID, { second: 153, length: 170 }, 1)[ID].done).toBe(true);
    expect(watchedTo({}, ID, { second: 3, length: 0, ended: true }, 1)[ID].done).toBe(true);
    expect(watchedTo({}, ID, { second: 3, length: 0 }, 1)[ID].done).toBe(false);
  });

  it("stays done when it is watched again from the start", () => {
    const rec = watchedTo({ [ID]: entry({ second: 170, done: true }) }, ID, { second: 5, length: 170 }, 9);
    expect(rec[ID]).toEqual({ second: 170, length: 170, done: true, byHand: false, when: 9 });
  });
});

describe("marking by hand", () => {
  it("marks a video that was never played here, and takes the mark back", () => {
    const rec = marked({}, ID, 5);
    expect(rec[ID]).toEqual({ second: 0, length: 0, done: true, byHand: true, when: 5 });
    expect(unmarked(rec, ID)).toEqual({});
  });

  it("taking it back leaves a half-watched video half watched", () => {
    const back = unmarked(marked({ [ID]: entry() }, ID, 5), ID);
    expect(back[ID]).toMatchObject({ second: 65, done: false, byHand: false });
    expect(resumeAt(back[ID])).toBe(65);
  });

  it("taking back what the player saw to the end forgets the video", () => {
    const rec = watchedTo(marked({}, ID, 5), ID, { second: 170, length: 170, ended: true }, 6);
    expect(rec[ID].byHand).toBe(false);
    expect(unmarked(rec, ID)).toEqual({});
  });
});

describe("going on", () => {
  it("offers the second to go on from, not after a mere look and not when done", () => {
    expect(resumeAt(entry())).toBe(65);
    expect(resumeAt(entry({ second: 9 }))).toBe(0);
    expect(resumeAt(entry({ done: true }))).toBe(0);
    expect(resumeAt(undefined)).toBe(0);
  });

  it("shows how far, and the time as a clock", () => {
    expect(watchedShare(entry({ second: 85 }))).toBe(50);
    expect(watchedShare(entry({ length: 0 }))).toBe(0);
    expect([clock(5), clock(65), clock(600)]).toEqual(["0:05", "1:05", "10:00"]);
  });
});
