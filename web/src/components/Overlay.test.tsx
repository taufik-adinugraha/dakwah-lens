import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Overlay } from "./Overlay";
import { routeFile } from "@/test/route-file";

const SRC = join(__dirname, "..");
const files = readdirSync(SRC, { recursive: true, encoding: "utf8" }).filter(
  (f) => f.endsWith(".tsx") && !f.endsWith(".test.tsx"),
);

describe("windows that open over a page", () => {
  it("are a native dialog, which the browser draws above the header", () => {
    const html = renderToStaticMarkup(
      <Overlay label="Sabar" className="flex" onClose={() => {}}>
        <button data-close aria-label="Tutup" />
      </Overlay>,
    );
    expect(html).toMatch(/^<dialog aria-label="Sabar"/);
  });

  // A `fixed inset-0` layer inside the page lies under the sticky header wherever the
  // page's wrapper is `isolate`. Whoever draws one must leave the page: the Overlay, or a portal.
  it("are never a fixed layer inside the page", () => {
    const inside = files.filter((f) => {
      const s = readFileSync(join(SRC, f), "utf8");
      return s.includes('role="dialog"') && !s.includes("createPortal");
    });
    expect(inside).toEqual([]);
  });

  it("have a button that says it closes, not that it opens", () => {
    const grid = readFileSync(routeFile("flyers/FlyerGrid.tsx"), "utf8");
    expect(grid).toContain("closeLabel={labels.close}");
  });
});
