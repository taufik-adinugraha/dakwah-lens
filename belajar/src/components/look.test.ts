import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { OptionButton } from "@/components/exercises/ExerciseShell";
import { CASE_META } from "@/lib/cases";

vi.mock("@/i18n/navigation", () => ({ Link: "a", usePathname: () => "/" }));

// THE LOOK (owner 2026-12-29): every colour comes from the palette (app/light.css, its roles in
// app/globals.css), so that a light that changes changes everything; and the text of an answer and of a case
// label stands in the middle of its box.

const SRC = fileURLToPath(new URL("../", import.meta.url));
const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => f.endsWith(".tsx")).map((f) => join(SRC, f));
/** The code without its comments. */
const code = (path: string) => readFileSync(path, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("colours", () => {
  it("no component writes a colour of its own", () => {
    // The share cards are pictures drawn on the server, in the day's light (lib/og, checked in og.test.ts).
    const own = files
      .filter((f) => !f.includes("/lib/og/"))
      .flatMap((f) => [...code(f).matchAll(/#[0-9a-f]{6}\b|\brgba?\(\s*\d+[^)]*\)|\b(?:bg|text|border)-(?:gray|slate|zinc|stone|green|emerald|red|amber|yellow|blue)-\d+/gi)].map((m) => `${relative(SRC, f)}: ${m[0]}`));
    // A shadow is a darkness, not a colour of the palette.
    expect(own.filter((o) => !/rgb\(2 8 (?:34|40)/.test(o))).toEqual([]);
  });

  it("a panel a learner reads in is `white-card`, never a white ground alone (it would be glass on the sky)", () => {
    for (const f of files) expect(code(f), relative(SRC, f)).not.toMatch(/border border-hairline bg-white(?!\/)/);
  });
});

describe("centred text", () => {
  it("an answer stands in the middle of its button; one longer than a line is read from the left", () => {
    const html = renderToStaticMarkup(createElement(OptionButton, { state: "idle", onClick: () => {}, children: "kasrah" } as never));
    expect(html).toMatch(/<button[^>]*class="[^"]*\bitems-center\b[^"]*\btext-left\b/);
  });

  it("a case label has its case's colour under the same light, and its text in the middle", () => {
    for (const { className, color } of Object.values(CASE_META)) {
      if (/case/.test(color)) expect(className).toMatch(/^case-gloss bg-case-/);
    }
    expect(readFileSync(join(SRC, "components/lesson/CaseBadge.tsx"), "utf8")).toMatch(/justify-center[^"]*text-center/);
  });
});
