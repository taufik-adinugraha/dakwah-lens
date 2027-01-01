import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import { BAR_COLOUR, headScript, type Light, lightAt, lightNow, LIGHTS } from "@/sky/light";

// THE FOUR LIGHTS (owner 2026-12-29): which one it is at an hour, that the head's script says the same before
// the first paint, and that every text of the palette (app/light.css, app/globals.css, app/frame.css) can be read
// in each, on the sky, on the sheet and on a white card. The hours and the script are the main site's own
// (src/sky/light.ts is a copy); while the page is open its engine asks again every half minute.

const APP = fileURLToPath(new URL("../app/", import.meta.url));
const read = (name: string) => readFileSync(join(APP, name), "utf8");

/** Runs the head's script on a page that isn't there. */
function head(hour: number, search = "") {
  const dataset: Record<string, string> = {};
  let bar = "";
  runInNewContext(headScript(), {
    location: { search },
    setTimeout: () => 0,
    Date: class {
      getHours = () => Math.floor(hour);
      getMinutes = () => Math.round((hour % 1) * 60);
    },
    document: {
      documentElement: { dataset, classList: { add: () => {} } },
      createElement: () => ({}),
      head: { appendChild: (m: { name: string; content: string }) => (bar = `${m.name} ${m.content}`) },
    },
  });
  return { light: dataset.cahaya, bar };
}

describe("the light of the hour", () => {
  it.each([
    [0, "malam"],
    [4.98, "malam"],
    [5, "pagi"],
    [9.98, "pagi"],
    [10, "siang"],
    [15.98, "siang"],
    [16, "sore"],
    [18.48, "sore"],
    [18.5, "malam"],
    [23.98, "malam"],
  ])("at %s it is %s", (hour, light) => {
    expect(lightAt(hour)).toBe(light);
  });

  it("is the same in the head, before the first paint, as while the page is open", () => {
    for (let quarter = 0; quarter < 96; quarter++) {
      const hour = quarter / 4;
      const now = new Date(2026, 11, 29, Math.floor(hour), (hour % 1) * 60);
      const drawn = head(hour);
      expect(drawn.light, `${hour}`).toBe(lightNow("", now));
      expect(drawn.bar).toBe(`theme-color ${BAR_COLOUR[drawn.light as Light]}`);
    }
  });

  it("follows ?cahaya= in the address, and nothing that only looks like it", () => {
    const noon = new Date(2026, 11, 29, 12);
    for (const light of LIGHTS) {
      expect(lightNow(`?a=1&cahaya=${light}`, noon)).toBe(light);
      expect(head(12, `?a=1&cahaya=${light}`).light).toBe(light);
    }
    for (const other of ["?cahaya=", "?cahaya=terang", "?cahaya=malamx", "?xcahaya=malam"]) {
      expect(lightNow(other, noon), other).toBe("siang");
      expect(head(12, other).light, other).toBe("siang");
    }
  });

  it("is set by the layout's one script, before anything is drawn, with day as the light without scripts", () => {
    const layout = read("[locale]/layout.tsx");
    expect(layout).toMatch(/<head>\s*<script dangerouslySetInnerHTML=\{\{ __html: headScript\(\) \+ TEXT_SIZE_SCRIPT \}\} \/>\s*<\/head>/);
    expect(layout).toMatch(/data-cahaya="siang"\s+suppressHydrationWarning/);
  });
});

type Colour = [number, number, number];
const hex = (h: string): Colour => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Colour;
/** `over` lies on `under` with this share. */
const lay = (over: Colour, under: Colour, share: number) => over.map((c, i) => c * share + under[i] * (1 - share)) as Colour;
const luminance = (c: Colour) => {
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Colour, b: Colour) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const variables = (block: string) => Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map(([, name, value]) => [name, hex(value)]));

const lightCss = read("light.css");
const globals = read("globals.css");
const frameCss = read("frame.css");
const palette = (light: Light) => variables(new RegExp(`\\[data-cahaya="${light}"\\] \\{([^}]*)\\}`).exec(lightCss)?.[1] ?? "");
/** The sky behind the page, from top to bottom, and the sheet with its inks (frame.css; day is the default). */
const sheet = (light: Light) => {
  const block = (sel: string) => variables([...frameCss.matchAll(new RegExp(`(?:^|\\n)${sel} \\{([^}]*)\\}`, "g"))].map((m) => m[1]).join("\n"));
  return { ...block(":root"), ...(light === "siang" ? {} : block(`\\[data-cahaya="${light}"\\]`)) };
};
/** The fixed colours of the sky's roles, and those of a white ground. */
const onSky = variables(/@theme static \{([\s\S]*?)\n\}/.exec(globals)?.[1] ?? "");
const onCard = variables(/@utility on-white \{([\s\S]*?)\n\}/.exec(globals)?.[1] ?? "");
const WHITE = hex("#ffffff");
const CASES = ["raf", "nasb", "jarr", "mabni"];

describe("the palette", () => {
  it("gives every light the same variables, each registered (so it fades) and in the fade's list", () => {
    const names = Object.keys(palette("siang")).sort();
    expect(names.length).toBeGreaterThan(22);
    const registered = [...lightCss.matchAll(/@property --([\w-]+) \{ syntax: "<color>"; inherits: true; initial-value: (#[0-9a-f]{6}); \}/g)];
    expect(registered.map((m) => m[1]).sort()).toEqual(names);
    const fades = /transition-property:([^;]+);/.exec(lightCss)?.[1] ?? "";
    expect([...fades.matchAll(/--([\w-]+)/g)].map((m) => m[1]).sort()).toEqual(names);
    for (const light of LIGHTS) expect(Object.keys(palette(light)).sort(), light).toEqual(names);
    // Without the attribute (scripts off) it is day.
    for (const [, name, value] of registered) expect(hex(value), name).toEqual(palette("siang")[name]);
  });

  it.each(LIGHTS)("%s: every text on the sky and its panels has 4.5:1, lines and symbols 3:1", (light) => {
    const p = palette(light);
    const s = sheet(light);
    const [top, foot] = [s["dalam-1"], s["dalam-2"]];
    // a tile of clear glass (--fill-tile): 15 % white at its very edge, 6 % in the middle, 10 % at its foot; where
    // words stand in it, from a third of its height on, never more than 10 %
    expect(globals).toContain("--fill-tile: linear-gradient(rgb(255 255 255 / 0.15), rgb(255 255 255 / 0.06) 60%, rgb(255 255 255 / 0.1));");
    // … and in the morning, whose sky is the lightest, no lighter there than the sky itself
    expect(globals).toMatch(/\[data-cahaya="pagi"\] \{\s*--fill-tile: linear-gradient\(rgb\(255 255 255 \/ 0\.12\), rgb\(28 34 102 \/ 0\.14\) 34%, rgb\(28 34 102 \/ 0\.04\)\);\s*\}/);
    const glass = light === "pagi" ? 0 : 0.1;
    const grounds: Record<string, Colour> = {
      top, foot, tile: lay(WHITE, foot, glass), tileTop: lay(WHITE, top, glass),
      paper: p["sky-paper"], deep: p["sky-paper-deep"], panel: p["sky-panel"],
    };
    const texts = { ink: WHITE, muted: p["sky-ink-muted"], soft: p["sky-ink-soft"], good: onSky["color-good"], action: onSky["color-forest"], notice: onSky["color-notice"] };
    for (const [g, ground] of Object.entries(grounds)) {
      for (const [t, text] of Object.entries(texts)) expect(contrast(text, ground), `${t} on ${g}`).toBeGreaterThanOrEqual(4.5);
      for (const name of CASES) expect(contrast(onSky[`color-case-${name}`], ground), `${name} on ${g}`).toBeGreaterThanOrEqual(3);
      expect(contrast(p["sky-border-ui"], ground), `a control's edge on ${g}`).toBeGreaterThanOrEqual(3);
    }
    // on the coloured grounds
    expect(contrast(WHITE, p["sky-ok"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onSky["color-good"], p["sky-ok"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onSky["color-notice"], p["sky-notice"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onSky["color-mark"], p["sky-mark"])).toBeGreaterThanOrEqual(4.5);
    // what is filled with the action colour: its three stops under its dark text
    for (const stop of ["#ffe07a", "#ffcb38", "#f9b000"]) {
      expect(globals).toContain(stop);
      expect(contrast(p["sky-paper"], hex(stop)), stop).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(LIGHTS)("%s: every text on the sheet and its tiles has 4.5:1, symbols 3:1", (light) => {
    const p = palette(light);
    const s = sheet(light);
    const night = light === "malam";
    // by day the names mean what they mean on white, with the sheet's own inks; at night they stay the sky's
    expect(globals).toMatch(/html:not\(\[data-cahaya="malam"\]\) \.lembar \{\s*@apply on-white;\s*--color-ink: var\(--b-tinta\);\s*--color-ink-muted: var\(--b-redup\);\s*--color-ink-soft: var\(--b-redup\);/);
    const roles = night ? onSky : onCard;
    const texts = {
      title: s["b-h"], good: roles["color-good"], notice: roles["color-notice"],
      ink: night ? WHITE : s["b-tinta"], muted: night ? p["sky-ink-muted"] : s["b-redup"], soft: night ? p["sky-ink-soft"] : s["b-redup"],
      action: night ? onSky["color-forest"] : p["card-action"],
    };
    const grounds: Record<string, Colour> = night
      ? { sheet: s.lembar, tile: lay(WHITE, s.lembar, 0.1) }
      : { sheet: s.lembar, tile1: p["card-tile-1"], tile2: p["card-tile-2"], chosen: p["card-chosen"], card: p.card };
    for (const [g, ground] of Object.entries(grounds)) {
      for (const [t, text] of Object.entries(texts)) expect(contrast(text, ground), `${t} on ${g}`).toBeGreaterThanOrEqual(4.5);
      for (const name of CASES) expect(contrast(roles[`color-case-${name}`], ground), `${name} on ${g}`).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(LIGHTS)("%s: every text on the card and its tiles has 4.5:1, lines and symbols 3:1, white on what is filled 4.5:1", (light) => {
    const p = palette(light);
    const grounds: Record<string, Colour> = { card: p.card, tile1: p["card-tile-1"], tile2: p["card-tile-2"], chosen: p["card-chosen"], paper: onCard["color-paper"], deep: onCard["color-paper-deep"] };
    const texts = { ink: onCard["color-ink"], muted: onCard["color-ink-muted"], soft: onCard["color-ink-soft"], good: onCard["color-good"], notice: onCard["color-notice"], action: p["card-action"] };
    for (const [g, ground] of Object.entries(grounds)) {
      for (const [t, text] of Object.entries(texts)) expect(contrast(text, ground), `${t} on ${g}`).toBeGreaterThanOrEqual(4.5);
      for (const name of CASES) expect(contrast(onCard[`color-case-${name}`], ground), `${name} on ${g}`).toBeGreaterThanOrEqual(3);
      expect(contrast(onCard["color-border-ui"], ground), `a control's edge on ${g}`).toBeGreaterThanOrEqual(3);
    }
    for (const stop of ["card-button-1", "card-button-2", "card-button-3", "card-action", "card-action-hover"]) expect(contrast(WHITE, p[stop]), stop).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onCard["color-notice"], onCard["color-notice-bg"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onCard["color-good"], onCard["color-ok-bg"])).toBeGreaterThanOrEqual(4.5);
  });

  it("the two buttons of the site (gold, white glass) can be read, at every stop of their colours", () => {
    for (const name of ["gold", "glass"]) {
      const css = new RegExp(`@utility ${name} \\{([\\s\\S]*?)\\n\\}`).exec(globals)?.[1] ?? "";
      const stops = [.../linear-gradient\((#[^)]*)\)/.exec(css)![1].matchAll(/#[0-9a-f]{6}/g)].map((m) => m[0]);
      const ink = hex(/color: (#[0-9a-f]{6});/.exec(css)![1]);
      expect(stops.length).toBeGreaterThan(3);
      for (const stop of stops) expect(contrast(ink, hex(stop)), `${name} ${stop}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
