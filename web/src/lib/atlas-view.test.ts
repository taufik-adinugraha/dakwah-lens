import { describe, expect, it } from "vitest";

import { atlasView } from "./atlas-view";

describe("atlasView", () => {
  it("counts an opening with where it came from", () => {
    expect(atlasView({ at: "", referrer: "https://www.google.com/search?q=x", href: "https://dakwah-lens.id/atlas/" })).toEqual({
      path: "/atlas",
      arrival: { referrer: "https://www.google.com/search", search: "" },
    });
  });
  it("is no arrival when it comes from our own site", () => {
    expect(atlasView({ at: "", referrer: "https://dakwah-lens.id/id", href: "https://dakwah-lens.id/atlas/" })).toEqual({
      path: "/atlas",
      arrival: null,
    });
  });
  it("counts a land and a building by name", () => {
    expect(atlasView({ at: "baghdad-3d" })?.path).toBe("/atlas/baghdad-3d");
    expect(atlasView({ at: "ruang-qibli" })?.path).toBe("/atlas/ruang-qibli");
  });
  it("counts a journey on the globe by name", () => {
    expect(atlasView({ at: "bola-ibnu-battutah" })?.path).toBe("/atlas/bola-ibnu-battutah");
    expect(atlasView({ at: "bola-kopi" })?.path).toBe("/atlas/bola-kopi");
  });
  it("stores nothing for anything else", () => {
    for (const bad of [null, "x", {}, { at: 3 }, { at: "../admin" }, { at: "ruang-" }, { at: "bola-" }, { at: "bola-a/b" }, { at: "a".repeat(400) + "-3d" }]) expect(atlasView(bad)).toBeNull();
  });
});
