import { describe, expect, it } from "vitest";

import { topicData, type DayRow } from "./data";

const row = (day: string, posts: number, more: Partial<DayRow> = {}): DayRow => ({
  day,
  platform: "mainstream",
  tone: "neutral",
  posts,
  ...more,
});
const from = (given: Partial<Parameters<typeof topicData>[0]> = {}) =>
  topicData({
    slug: "sosial-keluarga",
    theme: "Sosial & Keluarga",
    topics: [],
    topicRows: [],
    chosen: null,
    rows: [],
    today: "2026-12-29",
    briefing: null,
    ...given,
  });

describe("the hill", () => {
  it("has seven days up to the last with posts, the news below the videos", () => {
    const { days, layers, growing } = from({
      rows: [
        row("2026-12-21", 3), // Too long ago for the hill.
        row("2026-12-22", 4),
        row("2026-12-28", 5, { platform: "youtube", tone: "positive" }),
        row("2026-12-28", 6, { tone: null }),
        row("2026-12-28", 1),
        row("2027-01-04", 9), // Nobody writes in the future.
      ],
    });
    expect([days[0], days.length, days.at(-1)]).toEqual(["2026-12-22", 7, "2026-12-28"]);
    expect(layers).toEqual([
      { platform: "mainstream", days: [4, 0, 0, 0, 0, 0, 7] },
      { platform: "youtube", days: [0, 0, 0, 0, 0, 0, 5] },
    ]);
    expect(growing).toBe(2);
  });

  it("calls nothing unfinished when the last news is days old", () => {
    expect(from({ rows: [row("2026-12-26", 1)] }).growing).toBe(0);
  });

  it("is not there without posts", () => {
    expect(from()).toMatchObject({ days: [], layers: [], tone: [0, 0, 0] });
  });
});

it("the tone counts the same days as the hill, and only what has been judged", () => {
  const { tone } = from({
    rows: [
      row("2026-12-16", 9, { tone: "positive" }),
      row("2026-12-22", 2, { tone: "positive" }),
      row("2026-12-28", 3, { tone: "negative" }),
      row("2026-12-28", 40, { tone: null }),
    ],
  });
  expect(tone).toEqual([2, 0, 3]);
});

it("the topics stand with the most talked about first, and only one of them can be chosen", () => {
  const topics = [
    {
      id: "a",
      label: "Magnet Sosial & Keluarga",
      keywords: ["ibu", "anak", "ayah", "nikah", "cerai", "mertua"],
    },
    { id: "b", label: "Hari Ibu", keywords: null },
  ];
  // Topics are found once a week: each has the seven days up to its own last one, as its page has.
  const topicRows = [
    { topic: "a", day: "2026-12-21", posts: 9 },
    { topic: "a", day: "2026-12-28", posts: 3 },
    { topic: "b", day: "2026-12-19", posts: 5 },
    { topic: "b", day: "2026-12-25", posts: 3 },
  ];
  const { topics: sorted, chosen } = from({ topics, topicRows, chosen: "a" });
  expect(sorted.map((topic) => [topic.id, topic.posts, topic.byWords, topic.keywords.length])).toEqual([
    ["b", 8, false, 0],
    ["a", 3, true, 5],
  ]);
  expect(chosen?.id).toBe("a");
  expect(from({ topics, chosen: "somebody-else's" }).chosen).toBeNull();
});
