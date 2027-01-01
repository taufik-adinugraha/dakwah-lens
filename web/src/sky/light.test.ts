import { readFileSync } from "node:fs";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

import { BAR_COLOUR, headScript, lightAt, lightNow, LIGHTS } from "./light";

/** Runs the script of the head on a page that isn't there. */
function head(hour: number, search = "") {
  const classes = new Set<string>();
  const page = { dataset: {} as Record<string, string>, bar: "", later: () => {}, classes };
  const [h, m] = [Math.floor(hour), Math.round((hour % 1) * 60)];
  runInNewContext(headScript(), {
    location: { search },
    Date: class {
      getHours = () => h;
      getMinutes = () => m;
    },
    setTimeout: (run: () => void, ms: number) => {
      expect(ms).toBe(8000);
      page.later = run;
    },
    document: {
      documentElement: {
        dataset: page.dataset,
        classList: {
          add: (c: string) => classes.add(c),
          remove: (c: string) => classes.delete(c),
          contains: (c: string) => classes.has(c),
        },
      },
      createElement: () => ({}),
      head: { appendChild: (meta: { name: string; content: string }) => (page.bar = `${meta.name} ${meta.content}`) },
    },
  });
  return page;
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

  it("is the same in the head, before the first paint, as in the engine", () => {
    for (let quarter = 0; quarter < 96; quarter++) {
      const hour = quarter / 4;
      const now = new Date(2026, 11, 29, Math.floor(hour), (hour % 1) * 60);
      expect(head(hour).dataset.cahaya, `${hour}`).toBe(lightNow("", now));
    }
  });

  it("can be asked for in the address, and a wrong name is ignored", () => {
    const noon = new Date(2026, 11, 29, 12);
    for (const light of LIGHTS) {
      expect(lightNow(`?x=1&cahaya=${light}`, noon)).toBe(light);
      expect(head(12, `?x=1&cahaya=${light}`).dataset.cahaya).toBe(light);
    }
    expect(lightNow("?cahaya=malamnya", noon)).toBe("siang");
    expect(head(12, "?cahaya=malamnya").dataset.cahaya).toBe("siang");
  });

  it("gives the browser's bar the colour of the top of the sky", () => {
    const css = readFileSync(join(__dirname, "styles/lapang.css"), "utf8");
    const tops = [...css.matchAll(/--l-atas:\s*rgb\((\d+),?\s+(\d+),?\s+(\d+)\)/g)].map(
      ([, ...rgb]) => `#${rgb.map((n) => Number(n).toString(16).padStart(2, "0")).join("")}`,
    );
    expect(tops).toEqual(LIGHTS.map((light) => BAR_COLOUR[light]));
    expect(head(20).bar).toBe(`theme-color ${BAR_COLOUR.malam}`);
  });

  it("goes back to the page without scripts when the engine never starts", () => {
    const failed = head(12);
    expect([...failed.classes]).toEqual(["hidup"]);
    failed.later();
    expect([...failed.classes]).toEqual([]);
    const started = head(12);
    started.classes.add("siap");
    started.later();
    expect(started.classes.has("hidup")).toBe(true);
  });
});
