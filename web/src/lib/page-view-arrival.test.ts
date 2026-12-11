import { describe, expect, it } from "vitest";

import { arrivalColumns, arrivalToSend } from "./page-view-arrival";

const SITE = "https://dakwah-lens.id";

describe("arrivalToSend: what the browser sends on the first page of a visit", () => {
  it("sends the referrer cut to origin + path, and the utm tags alone", () => {
    expect(
      arrivalToSend({
        referrer: "https://www.google.com/search?q=khutbah+jumat",
        href: `${SITE}/id/briefings?utm_source=instagram&utm_medium=bio&fbclid=abc&q=private`,
        navigationType: "navigate",
      }),
    ).toEqual({ referrer: "https://www.google.com/search", search: "?utm_source=instagram&utm_medium=bio" });
  });

  it("sends an empty referrer for a direct visit", () => {
    expect(arrivalToSend({ referrer: "", href: `${SITE}/id`, navigationType: "navigate" })).toEqual({ referrer: "", search: "" });
  });

  it("sends nothing for a page reached from the main site, a reload or Back", () => {
    expect(arrivalToSend({ referrer: `${SITE}/id/kitab`, href: `${SITE}/id/briefings`, navigationType: "navigate" })).toBeNull();
    expect(arrivalToSend({ referrer: "https://www.google.com/", href: `${SITE}/id`, navigationType: "reload" })).toBeNull();
    expect(arrivalToSend({ referrer: "https://www.google.com/", href: `${SITE}/id`, navigationType: "back_forward" })).toBeNull();
    // Local development and any other host the site runs on: its own pages are internal.
    expect(arrivalToSend({ referrer: "http://localhost:3000/id", href: "http://localhost:3000/en", navigationType: "navigate" })).toBeNull();
    expect(arrivalToSend({ referrer: "https://staging.example.net/id", href: "https://staging.example.net/en" })).toBeNull();
  });

  it("sends a link from Belajar", () => {
    expect(
      arrivalToSend({
        referrer: `${SITE}/belajar/id/quran?x=1`,
        href: `${SITE}/id?utm_source=belajar&utm_medium=referral&utm_campaign=hub-footer`,
        navigationType: "navigate",
      }),
    ).toEqual({ referrer: `${SITE}/belajar/id/quran`, search: "?utm_source=belajar&utm_medium=referral&utm_campaign=hub-footer" });
  });
});

describe("arrivalColumns: what the server keeps", () => {
  it("keeps the host, the tags and the bucket", () => {
    expect(arrivalColumns({ referrer: "https://l.instagram.com/", search: "?utm_source=instagram&utm_medium=social&utm_campaign=sirah-utsman" })).toEqual({
      source: "social:instagram",
      refHost: "instagram.com",
      utmSource: "instagram",
      utmMedium: "social",
      utmCampaign: "sirah-utsman",
    });
    expect(arrivalColumns({ referrer: "", search: "" })).toEqual({ source: "direct", refHost: null, utmSource: null, utmMedium: null, utmCampaign: null });
  });

  it("keeps nothing for a page view that is no arrival, or a malformed one", () => {
    expect(arrivalColumns(undefined)).toBeNull();
    expect(arrivalColumns(null)).toBeNull();
    expect(arrivalColumns("https://www.google.com/")).toBeNull();
    expect(arrivalColumns({ referrer: 1, search: "" })).toBeNull();
    expect(arrivalColumns({ referrer: "x".repeat(2000), search: "" })).toBeNull();
    // A client that claims an arrival from the main site itself.
    expect(arrivalColumns({ referrer: `${SITE}/id`, search: "" })).toBeNull();
  });
});
