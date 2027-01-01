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
    // The front page has the main site's sky and colours (src/sky), and paints glass, light and leaves.
    const own = files
      .filter((f) => !/\/(lib\/og|sky|components\/front)\//.test(f)) // (the frame's paint is in app/frame.css)
      .flatMap((f) => [...code(f).matchAll(/#[0-9a-f]{6}\b|\brgba?\(\s*\d+[^)]*\)|\b(?:bg|text|border)-(?:gray|slate|zinc|stone|green|emerald|red|amber|yellow|blue)-\d+/gi)].map((m) => `${relative(SRC, f)}: ${m[0]}`));
    // A shadow is a darkness, not a colour of the palette.
    expect(own.filter((o) => !/rgb\(2[ _]8[ _](?:34|40)/.test(o))).toEqual([]);
  });

  it("what a learner reads on is `white-card` or the sheet, never a white ground alone (it would be glass on the sky)", () => {
    for (const f of files) expect(code(f), relative(SRC, f)).not.toMatch(/border border-hairline bg-white(?!\/)/);
  });

  it("what is drawn into <body> brings its own card, and darkens the page behind it", () => {
    const portals = files.filter((f) => /createPortal/.test(code(f)));
    expect(portals.map((f) => relative(SRC, f))).toEqual([join("components", "surah", "AyahDialog.tsx")]);
    for (const f of portals) {
      expect(code(f)).toMatch(/className="[^"]*\bwhite-card\b[^"]*\bbackdrop:bg-\[rgb\(2_8_40\//);
    }
  });
});

describe("on paper", () => {
  it("no sky and no shadow is printed: the header's letters are dark there", () => {
    const css = readFileSync(join(SRC, "app/globals.css"), "utf8");
    const print = css.slice(css.lastIndexOf("@media print {"));
    expect(print).toMatch(/:root \{\s*@apply white-card;/);
    // the sheet takes the colours of paper too, at night as well, and nothing keeps a ground of the sky's
    expect(print).toMatch(/html \.lembar \{\s*@apply on-white;\s*background: none;/);
    expect(print).toMatch(/box-shadow: none !important;/);
    const frame = readFileSync(join(SRC, "app/frame.css"), "utf8");
    const paper = frame.slice(frame.lastIndexOf("@media print {"));
    expect(paper).toMatch(/\.atas,[^{]*#panggung,[^{]*\{\s*display: none;/);
    expect(paper).toMatch(/\.lembar::before,\s*\.lembar::after \{\s*display: none;/);
    expect(paper).toMatch(/html::before \{\s*display: none;/);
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
