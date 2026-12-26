import { describe, expect, it } from "vitest";

import { atlasLocale, atlasView } from "./atlas-view";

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
  it("stores nothing for anything else", () => {
    for (const bad of [null, "x", {}, { at: 3 }, { at: "../admin" }, { at: "ruang-" }, { at: "a".repeat(400) + "-3d" }]) expect(atlasView(bad)).toBeNull();
  });
});

describe("atlasLocale", () => {
  it("knows the English atlas by the page that reports", () => {
    expect(atlasLocale("https://dakwah-lens.id/atlas/en/")).toBe("en");
    expect(atlasLocale("https://dakwah-lens.id/atlas/")).toBe("id");
    for (const none of [null, "", "x", "https://dakwah-lens.id/en"]) expect(atlasLocale(none)).toBe("id");
  });
});
