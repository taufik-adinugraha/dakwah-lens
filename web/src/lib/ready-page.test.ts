import { afterEach, describe, expect, it, vi } from "vitest";

import { DRAW_HEADER, isReadyPage, readyPagePath } from "./ready-page";

// A page is drawn anew for each visit (65 to 225 ms of the server's one core). Who may get a copy
// that is up to a minute old is decided here, and nobody who is somebody may.

function visit(address: string, { cookies = [], headers = {}, method = "GET" }: { cookies?: string[]; headers?: Record<string, string>; method?: string } = {}) {
  const nextUrl = new URL(address, "https://0.0.0.0:3000");
  const all: Record<string, string> = { accept: "text/html,application/xhtml+xml", ...headers };
  return {
    method,
    nextUrl,
    headers: { get: (name: string) => all[name] ?? null },
    cookies: { getAll: () => cookies.map((name) => ({ name })) },
  };
}

afterEach(() => vi.unstubAllEnvs());

describe("readyPagePath", () => {
  it("answers a newcomer on a public page, also through a link with a tracking tag", () => {
    for (const path of ["/id", "/id/briefings", "/id/d/2026-12-24-sosial-keluarga/khutbah", "/id/media/video/jGSlhTQlZBc", "/id/kitab", "/id/cari"]) {
      expect(readyPagePath(visit(path)), path).toBe(path);
    }
    expect(readyPagePath(visit("/id/doa/rezeki?utm_source=wa&fbclid=x"))).toBe("/id/doa/rezeki");
    expect(readyPagePath(visit("/id", { cookies: ["dlens_session", "NEXT_LOCALE"] }))).toBe("/id");
  });

  it("never answers somebody who is signed in or has a message waiting", () => {
    for (const cookie of ["authjs.session-token", "__Secure-authjs.session-token", "__Secure-authjs.session-token.0", "dl_flash"]) {
      expect(readyPagePath(visit("/id", { cookies: ["dlens_session", cookie] })), cookie).toBeNull();
    }
  });

  it("leaves personal pages, live discussions, searches and unknown addresses alone", () => {
    for (const path of ["/id/dashboard", "/id/saved", "/id/login", "/id/admin/users", "/id/m/2026-12-24-ekonomi", "/id/m/2026-12-24-ekonomi/confirm", "/id/m/2026-12-24-ekonomi/unsubscribe", "/id/login/reset", "/id/auth/verify", "/id/kitab?q=sabar", "/id/cari?q=sabar", "/id/khutbah-kultum?week=2026-12-24", "/id/", "/en", "/", "/id/d/../admin", "/api/x"]) {
      expect(readyPagePath(visit(path)), path).toBeNull();
    }
  });

  it("answers only a browser that opens a page: not a form, not a click inside the site, not its own drawing", () => {
    expect(readyPagePath(visit("/id", { method: "POST" }))).toBeNull();
    // The contact page itself may be a kept copy; what its form sends always reaches the site.
    expect(readyPagePath(visit("/id/contact"))).toBe("/id/contact");
    expect(readyPagePath(visit("/id/contact", { method: "POST" }))).toBeNull();
    expect(readyPagePath(visit("/id", { headers: { accept: "*/*" } }))).toBeNull();
    expect(readyPagePath(visit("/id", { headers: { "sec-fetch-dest": "empty" } }))).toBeNull();
    expect(readyPagePath(visit("/id", { headers: { [DRAW_HEADER]: "1" } }))).toBeNull();
  });

  it("can be switched off without a deploy", () => {
    vi.stubEnv("READY_PAGES", "off");
    expect(readyPagePath(visit("/id"))).toBeNull();
  });

  it("knows no page outside the list", () => {
    expect(isReadyPage("/id/briefings")).toBe(true);
    expect(isReadyPage("/id/admin")).toBe(false);
    expect(isReadyPage("//elsewhere.example/id")).toBe(false);
  });
});
