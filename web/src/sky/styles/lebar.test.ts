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

/** The same slip in two places: `.tepi` (dasar.css) brings the plain `--m`, a class beside it in the page brings the max-width. */
const besideTepi = (views: string, css: string) => {
  const beside = new Set(
    [...views.matchAll(/className="([^"]*)"/g)]
      .map(([, names]) => names.split(/\s+/))
      .filter((names) => names.includes("tepi"))
      .flat(),
  );
  beside.delete("tepi");
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{([^{}]*)\}/g)].flatMap(
    ([, selectors, body]) => selectors.split(",").map((s) => ({ last: s.trim().split(/[\s>+~]+/).at(-1) ?? "", body })),
  );
  return [...beside].filter((name) => {
    const own = rules.filter(({ last }) => last.split(/[.:]/).includes(name));
    return (
      own.some(({ body }) => /(?:^|[;\s])max-width:[^;]*\d(px|em|rem|ch)/.test(body)) &&
      !own.some(({ body }) => /padding[^;]*:[^;]*min\(var\(--m\)/.test(body))
    );
  });
};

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

  it("keep their width: no max-width on a class that stands beside `tepi`", () => {
    const view = '<div className="tepi dua">';
    expect(besideTepi(view, ".dua { max-width: 1200px; }")).toEqual(["dua"]);
    expect(besideTepi(view, ".dua { max-width: 1200px; } .dua.tepi { padding-inline: min(var(--m), 66px); }")).toEqual([]);
    expect(besideTepi('<div className="dua">', ".dua { max-width: 1200px; }")).toEqual([]);
    const pages = readdirSync("src/sky/pages", { withFileTypes: true }).filter((entry) => entry.isDirectory());
    expect(pages.length).toBeGreaterThan(15);
    const found = pages.flatMap(({ name }) => {
      const files = readdirSync(`src/sky/pages/${name}`, { recursive: true, encoding: "utf8" });
      const all = (end: string) =>
        files.filter((f) => f.endsWith(end)).map((f) => readFileSync(`src/sky/pages/${name}/${f}`, "utf8")).join("\n");
      return besideTepi(all(".tsx"), all(".css")).map((c) => `${name}: .${c}`);
    });
    expect(found).toEqual([]);
  });
});
