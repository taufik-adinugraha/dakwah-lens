import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import { applyLight, BAR_COLOUR, LIGHT_SCRIPT, type Light, lightAt, lightNow, LIGHTS } from "./light";

// THE FOUR LIGHTS (owner 2026-12-29): which one it is at an hour, that the head's script says the same before
// the first paint, and that every text of the palette (app/light.css, app/globals.css) can be read in each.

const APP = fileURLToPath(new URL("../app/", import.meta.url));
const read = (name: string) => readFileSync(join(APP, name), "utf8");

/** Runs the head's script on a page that isn't there. */
function head(hour: number, search = "") {
  const dataset: Record<string, string> = {};
  let bar = "";
  runInNewContext(LIGHT_SCRIPT, {
    location: { search },
    Date: class {
      getHours = () => Math.floor(hour);
      getMinutes = () => Math.round((hour % 1) * 60);
    },
    document: {
      documentElement: { dataset },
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

  it("changes the page only when the light does, the browser's bar with it", () => {
    let writes = 0;
    const dataset = new Proxy({} as Record<string, string>, { set: (o, k, v) => ((o[k as string] = v), writes++, true) });
    const bar = { content: "", setAttribute: (_: string, v: string) => void (bar.content = v) };
    const page = { documentElement: { dataset }, querySelector: () => bar } as unknown as Document;
    applyLight("sore", page);
    applyLight("sore", page);
    expect([dataset.cahaya, writes, bar.content]).toEqual(["sore", 1, BAR_COLOUR.sore]);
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
const palette = (light: Light) => variables(new RegExp(`\\[data-cahaya="${light}"\\] \\{([^}]*)\\}`).exec(lightCss)?.[1] ?? "");
/** The fixed colours of the sky's roles, and those of the card. */
const onSky = variables(/@theme static \{([\s\S]*?)\n\}/.exec(globals)?.[1] ?? "");
const onCard = variables(/@utility white-card \{([\s\S]*?)\n\}/.exec(globals)?.[1] ?? "");
const WHITE = hex("#ffffff");

describe("the palette", () => {
  it("gives every light the same variables, each registered (so it fades) and in the fade's list", () => {
    const names = Object.keys(palette("siang")).sort();
    expect(names.length).toBeGreaterThan(25);
    const registered = [...lightCss.matchAll(/@property --([\w-]+) \{ syntax: "<color>"; inherits: true; initial-value: (#[0-9a-f]{6}); \}/g)];
    expect(registered.map((m) => m[1]).sort()).toEqual(names);
    const fades = /transition-property:([^;]+);/.exec(lightCss)?.[1] ?? "";
    expect([...fades.matchAll(/--([\w-]+)/g)].map((m) => m[1]).sort()).toEqual(names);
    for (const light of LIGHTS) expect(Object.keys(palette(light)).sort(), light).toEqual(names);
    // Without the attribute (scripts off) it is day.
    for (const [, name, value] of registered) expect(hex(value), name).toEqual(palette("siang")[name]);
  });

  it.each(LIGHTS)("%s: the browser's bar is the top of the sky", (light) => {
    expect(hex(BAR_COLOUR[light])).toEqual(palette(light)["sky-1"]);
  });

  it.each(LIGHTS)("%s: every text on the sky and its panels has 4.5:1, lines and symbols 3:1", (light) => {
    const p = palette(light);
    // the sky at its three heights and where the light at its foot is strongest (its centre lies 4% under the window,
    // where 87.9% of its share is left); the panels, plain and with their gloss
    const share = (Number(/at 78% 104%, color-mix\(in srgb, var\(--sky-glow\) (\d+)%/.exec(globals)?.[1]) / 100) * 0.879;
    const glass = (c: Colour) => lay(p["sky-glow"], lay(WHITE, c, 0.02), 0.09);
    const grounds: Record<string, Colour> = {
      top: p["sky-1"], middle: p["sky-2"], foot: p["sky-3"], glow: lay(p["sky-glow"], p["sky-3"], share),
      paper: p["sky-paper"], deep: p["sky-paper-deep"], panel: p["sky-panel"], tileLeft: lay(WHITE, p["sky-panel"], 0.1), tileRight: glass(p["sky-panel"]),
    };
    const texts = { ink: WHITE, muted: p["sky-ink-muted"], soft: p["sky-ink-soft"], good: onSky["color-good"], action: onSky["color-forest"], notice: onSky["color-notice"] };
    for (const [g, ground] of Object.entries(grounds)) {
      for (const [t, text] of Object.entries(texts)) expect(contrast(text, ground), `${t} on ${g}`).toBeGreaterThanOrEqual(4.5);
      for (const name of ["raf", "nasb", "jarr", "mabni"]) expect(contrast(onSky[`color-case-${name}`], ground), `${name} on ${g}`).toBeGreaterThanOrEqual(3);
      expect(contrast(p["sky-border-ui"], ground), `a control's edge on ${g}`).toBeGreaterThanOrEqual(3);
    }
    // on the coloured grounds
    expect(contrast(WHITE, p["sky-ok"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onSky["color-good"], p["sky-ok"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onSky["color-notice"], p["sky-notice"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onSky["color-mark"], p["sky-mark"])).toBeGreaterThanOrEqual(4.5);
    // the yellow button's three stops under its dark text
    for (const stop of ["#ffe07a", "#ffcb38", "#f9b000"]) {
      expect(globals).toContain(stop);
      expect(contrast(p["sky-paper"], hex(stop)), stop).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(LIGHTS)("%s: every text on the card and its tiles has 4.5:1, lines and symbols 3:1, white on its buttons 4.5:1", (light) => {
    const p = palette(light);
    const grounds: Record<string, Colour> = { card: p.card, tile1: p["card-tile-1"], tile2: p["card-tile-2"], chosen: p["card-chosen"], paper: onCard["color-paper"], deep: onCard["color-paper-deep"] };
    const texts = { ink: onCard["color-ink"], muted: onCard["color-ink-muted"], soft: onCard["color-ink-soft"], good: onCard["color-good"], notice: onCard["color-notice"], action: p["card-action"] };
    for (const [g, ground] of Object.entries(grounds)) {
      for (const [t, text] of Object.entries(texts)) expect(contrast(text, ground), `${t} on ${g}`).toBeGreaterThanOrEqual(4.5);
      for (const name of ["raf", "nasb", "jarr", "mabni"]) expect(contrast(onCard[`color-case-${name}`], ground), `${name} on ${g}`).toBeGreaterThanOrEqual(3);
      expect(contrast(onCard["color-border-ui"], ground), `a control's edge on ${g}`).toBeGreaterThanOrEqual(3);
    }
    for (const stop of ["card-button-1", "card-button-2", "card-button-3", "card-action", "card-action-hover"]) expect(contrast(WHITE, p[stop]), stop).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onCard["color-notice"], onCard["color-notice-bg"])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onCard["color-good"], onCard["color-ok-bg"])).toBeGreaterThanOrEqual(4.5);
  });
});
