import { describe, expect, it } from "vitest";

import { ENGLISH_ON, englishAway, routing } from "@/i18n/routing";
import { localeAlternates } from "@/lib/seo";

describe("English off (owner, 2026-12-26)", () => {
  it("sends every English address to the same page in Indonesian", () => {
    expect(englishAway("/en", false)).toBe("/id");
    expect(englishAway("/en/", false)).toBe("/id/");
    expect(englishAway("/en/briefings/2026-12-24-ekonomi", false)).toBe("/id/briefings/2026-12-24-ekonomi");
  });

  it("leaves every other address alone, and all of them while English is on", () => {
    for (const path of ["/", "/id", "/id/en", "/energi", "/id/briefings"]) expect(englishAway(path, false), path).toBeNull();
    expect(englishAway("/en/briefings", true)).toBeNull();
  });

  it("names an English version of a page only while English is on", () => {
    const { languages } = localeAlternates({ locale: "id", canonicalPath: "/kitab" })!;
    expect(Object.keys(languages!).sort()).toEqual(ENGLISH_ON ? ["en", "id", "x-default"] : ["id", "x-default"]);
    expect(routing.alternateLinks).toBe(ENGLISH_ON);
  });
});
