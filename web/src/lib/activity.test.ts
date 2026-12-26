import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { ACTIVITY_FROM, fileKind, linkActivity, pageOf, parseActivity } from "./activity";

const act = (event: string, target?: unknown, more: object = {}) =>
  parseActivity({ event, target, path: "/briefings", ...more });

describe("parseActivity stores only what the list allows", () => {
  it("takes each kind in its own shape", () => {
    expect(act("open", "doors:/media/video")).toEqual({
      event: "open",
      target: "doors:/media/video",
      path: "/briefings",
      seconds: null,
    });
    for (const [event, target] of [
      ["out", "youtube"],
      ["out", "sunnah.com"],
      ["share", "whatsapp"],
      ["copy", "daleel"],
      ["download", "flyer:2026-12-24-hukum-keadilan.1"],
      ["video_play", "jGSlhTQlZBc"],
      ["search_empty", "kitab"],
      ["atlas_story", "madinah-627"],
      ["atlas_event", "madinah-khandaq"],
      ["atlas_event_end", "istanbul-istanbul-1453"],
      ["atlas_walk", "ruang-qibli"],
      ["atlas_years", "baghdad-3d"],
      ["atlas_sound", "on"],
    ]) {
      expect(act(event, target)?.target, `${event} ${target}`).toBe(target);
    }
  });

  it("refuses words somebody typed or copied, unknown events and other shapes", () => {
    for (const bad of [
      act("copy", "Allah berfirman: ingatlah …"),
      act("search_empty", "hadits tentang sabar"),
      act("open", "doors:/kitab?q=sabar"),
      act("open", "/media/video"),
      act("video_play", "x"),
      act("video_play"),
      act("login", "a@b.id"),
      act("constructor", "x"),
      act("copy", { toString: "link" }),
      parseActivity("open"),
      parseActivity(null),
    ]) {
      expect(bad).toBeNull();
    }
  });

  it("leaves out our own pages and addresses with a question", () => {
    expect(act("copy", "link", { path: "/admin/system" })).toBeNull();
    expect(act("copy", "link", { path: "/api/x" })).toBeNull();
    expect(act("copy", "link", { path: "/kitab?q=sabar" })).toBeNull();
    expect(act("copy", "link", { path: "/administrasi" })).not.toBeNull();
  });

  it("keeps seconds for reading only, between five seconds and half an hour", () => {
    expect(act("read", undefined, { seconds: 42 })).toMatchObject({ target: null, seconds: 42 });
    for (const seconds of [4, 1801, 7.5, "42", undefined]) expect(act("read", undefined, { seconds })).toBeNull();
    expect(act("read", "x", { seconds: 42 })).toBeNull();
    expect(act("copy", "link", { seconds: 42 })).toBeNull();
  });
});

describe("linkActivity", () => {
  const here = { origin: "https://dakwah-lens.id", pathname: "/id/briefings" };
  const press = (href: string, zone: string | null = null, download = false) =>
    linkActivity({ href, zone, download }, here);

  it("names a link by its place on the page and where it leads, without language or search words", () => {
    expect(press("https://dakwah-lens.id/id/media/video", "doors")).toEqual({
      event: "open",
      target: "doors:/media/video",
    });
    expect(press("https://dakwah-lens.id/en/kitab?q=sabar#x")).toEqual({ event: "open", target: "page:/kitab" });
    expect(press("https://dakwah-lens.id/atlas/#baghdad-3d")?.target).toBe("page:/atlas/baghdad-3d");
    expect(press("https://dakwah-lens.id/atlas/en/#baghdad-3d")?.target, "the English atlas is the same place").toBe("page:/atlas/baghdad-3d");
    expect(press("https://dakwah-lens.id/atlas/en/")?.target).toBe("page:/atlas/");
    expect(press("https://dakwah-lens.id/id/briefings#top")).toBeNull();
    expect(press("https://dakwah-lens.id/en/briefings", "header"), "the language switch").toBeNull();
  });

  it("tells our platforms, other sites and share links apart", () => {
    expect(press("https://www.youtube.com/@dakwahlens")).toEqual({ event: "out", target: "youtube" });
    expect(press("https://youtu.be/jGSlhTQlZBc")?.target).toBe("youtube");
    expect(press("https://www.facebook.com/profile.php?id=1")).toEqual({ event: "out", target: "facebook" });
    expect(press("https://notyoutube.com/x")?.target).toBe("notyoutube.com");
    expect(press("https://wa.me/?text=halo")).toEqual({ event: "share", target: "whatsapp" });
    expect(press("https://www.facebook.com/sharer/sharer.php?u=x")).toEqual({ event: "share", target: "facebook" });
    expect(press("https://line.me/R/msg/text/?x")?.target).toBe("line");
    expect(press("mailto:?subject=a&body=b")).toEqual({ event: "share", target: "email" });
    expect(press("mailto:halo@dakwah-lens.id")).toBeNull();
    expect(press("tel:+62")).toBeNull();
  });

  it("names a download by what it is", () => {
    expect(press("/api/briefings/2026-12-24-hukum-keadilan/flyer?variant=6&lang=id", null, true)).toEqual({
      event: "download",
      target: "flyer:2026-12-24-hukum-keadilan.6",
    });
    expect(fileKind("/api/briefings/2026-12-24-x/pdf")).toBe("pdf:2026-12-24-x");
    expect(fileKind("/api/d/2026-12-24-x/khutbah/pdf")).toBe("pdf:2026-12-24-x.khutbah");
    expect(fileKind("/api/briefings/2026-12-24-x/flyer-genz?fmt=pdf")).toBe("poster:2026-12-24-x");
    expect(fileKind("blob:https://dakwah-lens.id/1b2c")).toBe("file");
  });

  it("only ever gives what parseActivity accepts", () => {
    for (const href of ["/id/doa/pagi-petang", "/id/d/2026-12-24-x/khutbah", "https://sunnah.com/muslim:1", "https://t.me/share/url?url=x"]) {
      const got = press(href)!;
      expect(parseActivity({ ...got, path: pageOf(here.pathname) }), href).not.toBeNull();
    }
  });
});

it("starts no sooner than two weeks after the privacy page was changed", () => {
  const id = JSON.parse(readFileSync(fileURLToPath(new URL("../../messages/id.json", import.meta.url)), "utf8"));
  expect(ACTIVITY_FROM).toBe(Date.parse("2027-01-09T00:00:00+07:00"));
  expect(ACTIVITY_FROM - Date.parse("2026-12-26T00:00:00+07:00")).toBe(14 * 86_400_000);
  expect(id.Privacy.s1_item_9).toMatch(/^Mulai 9 Januari 2027/);
});
