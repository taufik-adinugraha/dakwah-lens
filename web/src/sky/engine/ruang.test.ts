import { afterEach, describe, expect, it, vi } from "vitest";

import { pageLook } from "../pages";
import { ruang } from "./ruang";

/** One run on a page that isn't there: which of the engine's hooks the climb took. `script`: the page's own. */
function run(path: string, script?: (Ruang: { pasang: (values: object) => void }) => void) {
  const kind = `data-${pageLook(path).sky}`;
  vi.stubGlobal("document", {
    documentElement: { hasAttribute: (name: string) => name === kind, dataset: { cahaya: "malam" } },
  });
  const later: (() => void)[] = [];
  const Situs = { $: () => null, $$: () => [], TENANG: false, atur: vi.fn(), saatUkur: vi.fn(), minta: vi.fn() };
  const Lapang = { mendarat: vi.fn(() => ({})) };
  const W = { Situs, Lapang, Langit: {}, on: () => {}, setTimeout: (f: () => void) => later.push(f), Ruang: null };
  ruang(W as never);
  if (script) script(W.Ruang as never);
  later.splice(0).forEach((f) => f());
  return [Situs.atur.mock.calls.length, Lapang.mendarat.mock.calls.length];
}
afterEach(() => vi.unstubAllGlobals());

describe("the shared climb into the sky", () => {
  it("starts by itself on a page that climbs", () => {
    expect(run("/about")).toEqual([1, 1]);
  });

  it("starts once when the page's script gives its own values", () => {
    expect(run("/kitab", (Ruang) => Ruang.pasang({ awan: 0 }))).toEqual([1, 1]);
  });

  it("leaves pages with a sky of their own alone: one moon, one ground", () => {
    expect(run("/")).toEqual([0, 0]);
    expect(run("/dashboard")).toEqual([0, 0]);
  });
});
