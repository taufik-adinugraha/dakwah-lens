import { describe, expect, it } from "vitest";

import { readEntrySource, sanitizeEntrySource } from "./entry-source";

const HOME = "https://dakwah-lens.id/id";

describe("readEntrySource", () => {
  it("keeps only the other site's host", () => {
    expect(
      readEntrySource("https://l.instagram.com/?u=https%3A%2F%2Fdakwah-lens.id&e=abc", HOME),
    ).toEqual({ referrerHost: "l.instagram.com", utmSource: null, utmMedium: null, utmCampaign: null });
  });

  it("reads the utm tags of the landing address, lower-cased", () => {
    expect(
      readEntrySource("", `${HOME}?utm_source=Instagram&utm_medium=bio&utm_campaign=Rajab`),
    ).toEqual({ referrerHost: null, utmSource: "instagram", utmMedium: "bio", utmCampaign: "rajab" });
  });

  it("is null for a visit typed in, or a page reached from our own site", () => {
    expect(readEntrySource("", HOME)).toBeNull();
    expect(readEntrySource("https://dakwah-lens.id/id/briefings", HOME)).toBeNull();
    expect(readEntrySource("https://www.dakwah-lens.id/", HOME)).toBeNull();
  });

  it("keeps an Android app's id", () => {
    expect(readEntrySource("android-app://com.google.android.youtube/", HOME)?.referrerHost).toBe(
      "com.google.android.youtube",
    );
  });

  it("ignores referrers that are not web or app addresses", () => {
    expect(readEntrySource("javascript:alert(1)", HOME)).toBeNull();
    expect(readEntrySource("not a url", HOME)).toBeNull();
  });
});

describe("sanitizeEntrySource", () => {
  it("drops malformed hosts and cuts long tags", () => {
    const out = sanitizeEntrySource({
      referrerHost: "evil host/<script>",
      utmSource: "x".repeat(500),
      utmMedium: "\u0000\u0007 bio \n",
      utmCampaign: 42,
    });
    expect(out).toEqual({ referrerHost: null, utmSource: "x".repeat(100), utmMedium: "bio", utmCampaign: null });
  });

  it("is null when nothing usable is left", () => {
    expect(sanitizeEntrySource(null)).toBeNull();
    expect(sanitizeEntrySource("youtube")).toBeNull();
    expect(sanitizeEntrySource({ referrerHost: "", utmSource: "   " })).toBeNull();
  });
});
