import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

/**
 * `--m`, the margin of a page, grows on wide screens: 180 px at 1920, 500 px at 2560. A text that is `max-width: 36em`
 * and has it as its padding has nothing left there but one word on a line. Such a rule takes `min(var(--m), 66px)`,
 * which is what `--m` is at 1440.
 */
const squeezed = (css: string) =>
  [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) => {
      const narrow = body.match(/(?:^|[;\s])max-width:([^;]+)/)?.[1] ?? "";
      const sides = [...body.matchAll(/padding(?:-inline|-left|-right)?(?:-start|-end)?:([^;]+)/g)];
      return (
        /\d(px|em|rem|ch)/.test(narrow) &&
        !narrow.includes("var(--m)") &&
        sides.some(([, value]) => value.replace(/min\(var\(--m\)[^)]*\)/g, "").includes("var(--m)"))
      );
    })
    .map(([, selector]) => selector.trim().replace(/\s+/g, " "));

describe("texts on a wide screen", () => {
  it("knows the slip when it sees it", () => {
    expect(squeezed(".a { max-width: 36em; padding: 0 var(--m); }")).toEqual([".a"]);
    expect(squeezed(".a { max-width: 36em; padding: 0 min(var(--m), 66px); }")).toEqual([]);
    expect(squeezed(".a { max-width: calc(var(--isi) + var(--m) * 2); padding-left: var(--m); }")).toEqual(
      [],
    );
  });

  it("keep their width: no max-width together with a padding of plain var(--m)", () => {
    const files = readdirSync("src/sky", { recursive: true, encoding: "utf8" }).filter((file) =>
      file.endsWith(".css"),
    );
    expect(files.length).toBeGreaterThan(20);
    const found = files.flatMap((file) =>
      squeezed(readFileSync(`src/sky/${file}`, "utf8")).map((rule) => `${file}: ${rule}`),
    );
    expect(found).toEqual([]);
  });
});
