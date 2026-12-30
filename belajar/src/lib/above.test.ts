import { describe, expect, it } from "vitest";

import { above } from "./above";

// Where the header's arrow leads somebody who came from Google, WhatsApp or a shared link: one page up.
describe("the page above a page", () => {
  it.each([
    ["/quran", "/"],
    ["/quran/al-fatihah", "/quran"],
    ["/quran/al-fatihah/3", "/quran/al-fatihah"],
    ["/quran/pengantar", "/quran"],
    ["/quran/kurikulum", "/quran"],
    ["/quran/rumus", "/quran"],
    ["/konsep", "/"],
    ["/konsep/idhafah", "/konsep"],
    ["/kosakata", "/"],
    ["/kosakata/kata/12", "/kosakata"],
    ["/kosakata/rabb", "/kosakata"],
    ["/kosakata/bertahap", "/kosakata"],
    ["/kosakata/bertahap/0/1", "/kosakata/bertahap"],
    ["/kosakata/bertahap/0/1/tes", "/kosakata/bertahap/0/1"],
    ["/kosakata/bertahap/2/tes", "/kosakata/bertahap"],
    ["/kredit", "/"],
    ["/waris", "/"],
    ["/waris/hitung", "/waris"],
    ["/", "/"],
    ["/tidak-ada", "/"],
  ])("%s: %s", (path, up) => {
    expect(above(path)).toBe(up);
  });

  it("ends at the front page from everywhere", () => {
    for (const start of ["/quran/al-fatihah/7", "/kosakata/bertahap/0/1/tes", "/konsep/idhafah", "/waris/laporan"]) {
      let at = start;
      for (let i = 0; i < 6 && at !== "/"; i++) at = above(at);
      expect(at, start).toBe("/");
    }
  });
});
