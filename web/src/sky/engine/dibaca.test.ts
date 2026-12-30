import { describe, expect, it } from "vitest";

import { dibaca } from "./dibaca";

/** Four parts: the second is long, the third only a few lines. */
const TOPS = [0, 1000, 3000, 3200];

describe("the part being read", () => {
  it("is the one whose heading has come into the upper half of the screen", () => {
    expect(dibaca(TOPS, 500, 768)).toBe(0);
    expect(dibaca(TOPS, 700, 768)).toBe(1);
    expect(dibaca(TOPS, 2500, 768)).toBe(1);
    expect(dibaca(TOPS, 2700, 768)).toBe(2);
  });

  it("stays with the first of two headings on the screen, so a tap in the list marks the part that was tapped", () => {
    expect(dibaca(TOPS, 3000, 768)).toBe(2);
    expect(dibaca(TOPS, 2910, 768)).toBe(2);
    expect(dibaca(TOPS, 3100, 768)).toBe(3);
  });

  it("is the first one at the very top", () => {
    expect(dibaca([400, 900], 0, 768)).toBe(0);
    expect(dibaca([], 0, 768)).toBe(0);
  });
});
