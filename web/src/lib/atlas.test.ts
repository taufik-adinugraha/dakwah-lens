import { describe, expect, it } from "vitest";

import { ATLAS_ROOMS, atlasUrl } from "./atlas";

describe("atlasUrl", () => {
  it("opens the atlas in the language of the page, on a place when one is named", () => {
    expect(atlasUrl("id")).toBe("/atlas/");
    expect(atlasUrl("en")).toBe("/atlas/en/");
    expect(atlasUrl("id", "baghdad-3d")).toBe("/atlas/#baghdad-3d");
    expect(atlasUrl("en", ATLAS_ROOMS)).toBe("/atlas/en/#bangunan");
  });
});
