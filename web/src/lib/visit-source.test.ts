import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";

import { describe, expect, it } from "vitest";

import { bucketOfHost, cleanUtm, foldSource, normaliseHost, visitSourceOf, VISIT_SOURCES } from "./visit-source";

const main = (referrer: string, search = "", navigationType: string | undefined = "navigate") =>
  visitSourceOf({ referrer, search, app: "main", navigationType });
const src = (referrer: string, search = "") => main(referrer, search)?.source;

describe("normaliseHost", () => {
  it.each([
    ["WWW.Google.COM", "google.com"],
    ["l.instagram.com", "instagram.com"],
    ["lm.facebook.com", "facebook.com"],
    ["m.facebook.com", "facebook.com"],
    ["m.youtube.com", "youtube.com"],
    ["www.m.facebook.com", "facebook.com"],
    ["example.com.", "example.com"],
    // Messenger's own short host keeps its dot.
    ["m.me", "m.me"],
  ])("%s → %s", (raw, want) => {
    expect(normaliseHost(raw)).toBe(want);
  });
});

describe("visitSourceOf: the referrer", () => {
  it("an empty or unusable referrer is direct", () => {
    expect(src("")).toBe("direct");
    expect(src("not a url")).toBe("direct");
    expect(src("about:blank")).toBe("direct");
    expect(main("")?.refHost).toBeNull();
  });

  it.each([
    ["https://www.google.com/", "search:google", "google.com"],
    ["https://www.google.co.id/", "search:google", "google.co.id"],
    ["https://google.com.sg/", "search:google", "google.com.sg"],
    ["android-app://com.google.android.googlequicksearchbox/", "search:google", "com.google.android.googlequicksearchbox"],
    ["https://www.bing.com/", "search:bing", "bing.com"],
    ["https://cn.bing.com/", "search:bing", "cn.bing.com"],
    ["https://duckduckgo.com/", "search:other", "duckduckgo.com"],
    ["https://id.search.yahoo.com/", "search:other", "id.search.yahoo.com"],
    ["https://www.youtube.com/", "social:youtube", "youtube.com"],
    ["https://www.youtube.com/redirect?q=https%3A%2F%2Fdakwah-lens.id", "social:youtube", "youtube.com"],
    ["https://m.youtube.com/", "social:youtube", "youtube.com"],
    ["https://youtu.be/", "social:youtube", "youtu.be"],
    ["android-app://com.google.android.youtube/", "social:youtube", "com.google.android.youtube"],
    ["https://l.instagram.com/", "social:instagram", "instagram.com"],
    ["https://www.instagram.com/", "social:instagram", "instagram.com"],
    ["android-app://com.instagram.android/", "social:instagram", "com.instagram.android"],
    ["https://www.tiktok.com/", "social:tiktok", "tiktok.com"],
    ["https://vm.tiktok.com/", "social:tiktok", "vm.tiktok.com"],
    ["https://lm.facebook.com/", "social:facebook", "facebook.com"],
    ["https://l.facebook.com/", "social:facebook", "facebook.com"],
    ["https://m.facebook.com/", "social:facebook", "facebook.com"],
    ["android-app://com.facebook.katana/", "social:facebook", "com.facebook.katana"],
    ["https://web.whatsapp.com/", "social:whatsapp", "web.whatsapp.com"],
    ["https://wa.me/", "social:whatsapp", "wa.me"],
    ["android-app://com.whatsapp/", "social:whatsapp", "com.whatsapp"],
    ["https://t.co/", "social:x", "t.co"],
    ["https://x.com/", "social:x", "x.com"],
    ["https://mobile.twitter.com/", "social:x", "mobile.twitter.com"],
    ["https://t.me/", "social:telegram", "t.me"],
    ["android-app://org.telegram.messenger/", "social:telegram", "org.telegram.messenger"],
  ])("%s is %s (host %s)", (referrer, want, host) => {
    expect(main(referrer)).toMatchObject({ source: want, refHost: host });
  });

  it("anything else is other:<host>, host only", () => {
    expect(main("https://www.Example.org/some/path?secret=1")).toMatchObject({ source: "other:example.org", refHost: "example.org" });
    expect(src("https://news.google.com/")).toBe("other:news.google.com");
    expect(src("https://mail.google.com/")).toBe("other:mail.google.com");
    expect(src("android-app://com.google.android.gm/")).toBe("other:com.google.android.gm");
    expect(src("https://chatgpt.com/")).toBe("other:chatgpt.com");
    // A look-alike of our host is someone else's.
    expect(src("https://dakwah-lens.id.evil.example/id")).toBe("other:dakwah-lens.id.evil.example");
  });

  it("never keeps a path or a query in what it returns", () => {
    const r = main("https://example.org/private/page?token=abc#x", "?utm_source=newsletter&utm_campaign=Des 2026");
    expect(JSON.stringify(r)).not.toMatch(/private|token|abc/);
  });
});

describe("visitSourceOf: our own hosts", () => {
  it("a page of the main site linking to another is no arrival on the main site", () => {
    expect(main("https://dakwah-lens.id/id/briefings")).toBeNull();
    expect(main("https://www.dakwah-lens.id/id")).toBeNull();
    expect(main("http://localhost:3000/id")).toBeNull();
    // Even with a tag still on the address (a full reload of a tagged page through a link).
    expect(main("https://dakwah-lens.id/id", "?utm_source=instagram")).toBeNull();
  });

  it("a page of Belajar is the `belajar` source on the main site", () => {
    expect(src("https://dakwah-lens.id/belajar/id/quran")).toBe("belajar");
    expect(src("https://dakwah-lens.id/belajar")).toBe("belajar");
    // Belajar's own links to the main site: utm_source=belajar&utm_medium=referral&utm_campaign=<placement>.
    expect(main("https://dakwah-lens.id/belajar/id", "?utm_source=belajar&utm_medium=referral&utm_campaign=hub-footer")).toMatchObject({
      source: "belajar",
      utmSource: "belajar",
      utmMedium: "referral",
      utmCampaign: "hub-footer",
    });
    // A main-site page that merely starts with the same letters is the main site.
    expect(main("https://dakwah-lens.id/belajarbersama")).toBeNull();
  });

  it("on Belajar it is the other way round", () => {
    const belajar = (referrer: string, search = "") => visitSourceOf({ referrer, search, app: "belajar", navigationType: "navigate" });
    expect(belajar("https://dakwah-lens.id/belajar/id/quran")).toBeNull();
    expect(belajar("https://dakwah-lens.id/id")?.source).toBe("main");
    expect(belajar("https://dakwah-lens.id/id", "?utm_source=dakwah-lens&utm_medium=hero")?.source).toBe("main");
    expect(belajar("http://127.0.0.1:3300/en/briefings")?.source).toBe("main");
  });

  it("the page's own host counts as ours when the caller passes it", () => {
    const at = (referrer: string) => visitSourceOf({ referrer, search: "", app: "main", selfHost: "staging.example.net" });
    expect(at("https://staging.example.net/id")).toBeNull();
    expect(at("https://other.example.net/")?.source).toBe("other:other.example.net");
  });
});

describe("visitSourceOf: utm tags win over the referrer", () => {
  it.each([
    // Profile bios: ?utm_source=<instagram|tiktok|youtube|facebook>&utm_medium=bio
    ["?utm_source=instagram&utm_medium=bio", "", "social:instagram"],
    ["?utm_source=tiktok&utm_medium=bio", "", "social:tiktok"],
    ["?utm_source=youtube&utm_medium=bio", "https://www.youtube.com/", "social:youtube"],
    ["?utm_source=facebook&utm_medium=bio", "https://lm.facebook.com/", "social:facebook"],
    // A post: utm_medium=social&utm_campaign=<video-slug>
    ["?utm_source=instagram&utm_medium=social&utm_campaign=sirah-utsman", "https://www.google.com/", "social:instagram"],
    ["?utm_source=WhatsApp&utm_medium=social", "", "social:whatsapp"],
    ["?utm_source=ig", "", "social:instagram"],
    ["?utm_source=twitter", "", "social:x"],
    ["?utm_source=google&utm_medium=cpc", "", "search:google"],
    // A host as the tag.
    ["?utm_source=l.instagram.com", "", "social:instagram"],
    // Unknown tags keep their name.
    ["?utm_source=Newsletter Des", "", "other:newsletter-des"],
  ])("%s (referrer %j) is %s", (search, referrer, want) => {
    expect(src(referrer, search)).toBe(want);
  });

  it("stores the tags trimmed, lower case and at most 64 characters", () => {
    const r = main("", `?utm_source=%20Instagram%20&utm_medium=Social&utm_campaign=${"x".repeat(100)}`);
    expect(r).toMatchObject({ utmSource: "instagram", utmMedium: "social", utmCampaign: "x".repeat(64) });
    expect(main("", "?utm_source=&utm_medium=bio")).toMatchObject({ source: "direct", utmSource: null, utmMedium: "bio" });
    expect(cleanUtm("   ")).toBeNull();
    expect(cleanUtm(undefined)).toBeNull();
  });

  it("keeps the referrer's host next to the tags", () => {
    expect(main("https://l.instagram.com/", "?utm_source=instagram&utm_medium=bio")).toMatchObject({ source: "social:instagram", refHost: "instagram.com" });
  });

  it("Belajar's share button: the medium names the network, else the referrer, else `share`", () => {
    expect(src("", "?utm_source=share&utm_medium=whatsapp")).toBe("social:whatsapp");
    expect(src("https://l.facebook.com/", "?utm_source=share&utm_medium=share")).toBe("social:facebook");
    expect(src("", "?utm_source=share&utm_medium=share")).toBe("share");
    expect(src("", "?utm_source=share")).toBe("share");
  });
});

describe("visitSourceOf: what is no arrival", () => {
  it("a reload or Back/Forward keeps the old referrer and is never an arrival", () => {
    expect(main("https://www.google.com/", "", "reload")).toBeNull();
    expect(main("https://www.google.com/", "?utm_source=instagram", "back_forward")).toBeNull();
    expect(main("https://www.google.com/", "", "navigate")?.source).toBe("search:google");
    expect(main("https://www.google.com/", "", undefined)?.source).toBe("search:google");
  });
});

describe("the buckets", () => {
  it("every source the function can return without `other:` is in the list", () => {
    const seen = [
      src(""),
      src("https://www.google.com/"),
      src("https://www.bing.com/"),
      src("https://duckduckgo.com/"),
      src("https://youtube.com/"),
      src("https://instagram.com/"),
      src("https://tiktok.com/"),
      src("https://facebook.com/"),
      src("https://wa.me/"),
      src("https://t.co/"),
      src("https://t.me/"),
      src("https://dakwah-lens.id/belajar/id"),
      src("", "?utm_source=share"),
      visitSourceOf({ referrer: "https://dakwah-lens.id/id", search: "", app: "belajar" })?.source,
    ];
    for (const s of seen) expect(VISIT_SOURCES).toContain(s);
    expect(bucketOfHost("example.org")).toBeNull();
  });

  it("foldSource keeps a known bucket and folds everything else into `other`", () => {
    expect(foldSource("social:tiktok")).toBe("social:tiktok");
    expect(foldSource("other:example.org")).toBe("other");
    expect(foldSource("anything")).toBe("other");
    expect(foldSource(null)).toBe("other");
  });
});

describe("the two copies", () => {
  // This test file is itself the same in both apps (web/src/lib, belajar/src/lib): it finds the other one.
  const app = basename(join(__dirname, "..", ".."));
  const other = join(__dirname, "..", "..", "..", app === "web" ? "belajar" : "web", "src", "lib");
  // Checked where the repo is complete (CI checks out all of it), like the Hero tag test in visit-count.test.ts.
  it.skipIf(!existsSync(other))("web and Belajar hold the same visit-source.ts and the same tests of it", () => {
    for (const f of ["visit-source.ts", "visit-source.test.ts"]) {
      expect(readFileSync(join(other, f), "utf8"), f).toBe(readFileSync(join(__dirname, f), "utf8"));
    }
  });
});
