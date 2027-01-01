import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";
import { routeFile } from "@/test/route-file";

// 2026-11-04: the home page took 2.2 to 3.6 s to open, because it counted the posts of the last 30
// days on every visit. Since 2026-12-26 it shows no media figures at all; what it does read (this
// week's khutbah titles) is kept for an hour and asked for once at boot. The queries need the
// database, so this pins the sources.
const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), "utf8");
const PAGE = readFileSync(routeFile("page.tsx"), "utf8");
const KHUTBAH = read("./landing-khutbah.ts");
const BOOT = read("../instrumentation.ts");

describe("the home page", () => {
  it("runs no query of its own", () => {
    expect(PAGE).toMatch(/getWeekKhutbah\(\)/);
    expect(PAGE).not.toMatch(/@\/db|drizzle|\bsql`/);
  });

  it("keeps the khutbah titles instead of reading them on every visit", () => {
    expect(KHUTBAH).toMatch(/cached\("landing:khutbah", loadWeekKhutbah, \{ ttlMs: LANDING_TTL_MS \}\)/);
    expect(KHUTBAH).not.toMatch(/export async function loadWeekKhutbah/);
  });
});

describe("the boot hook loads them without holding the server back", () => {
  it("fire-and-forget, inside a try, after the import", () => {
    const at = BOOT.indexOf('await import("./lib/landing-khutbah")');
    expect(at, "the lazy import").toBeGreaterThan(-1);
    expect(BOOT.slice(BOOT.lastIndexOf("try {", at), at), "the import sits in a try block").toContain("try {");
    // register() must finish before the server takes requests.
    expect(BOOT).toMatch(/void getWeekKhutbah\(\)/);
    expect(BOOT).not.toMatch(/await getWeekKhutbah\(/);
  });

  it("runs on the Node runtime only, and not while the site is being built", () => {
    const guards = BOOT.slice(0, BOOT.indexOf('await import("./lib/landing-khutbah")'));
    expect(guards).toContain('process.env.NEXT_PHASE === "phase-production-build"');
    expect(guards).toContain('process.env.NEXT_RUNTIME !== "nodejs"');
  });
});
