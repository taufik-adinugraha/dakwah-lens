import { describe, expect, it } from "vitest";

import { drift, hasWeb } from "./sky-sync.mjs";

describe("the sky of the front page", () => {
  it.runIf(hasWeb)("is the main site's, file for file (after a change there: node scripts/sky-sync.mjs)", () => {
    expect(drift()).toEqual([]);
  });
});
