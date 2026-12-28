import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return files(path);
    return /\.tsx?$/.test(e.name) && !e.name.includes(".test.") ? [path] : [];
  });

// `font-arabic` is the class globals.css defines. `font-amiri` has a rule only inside the flyer renderer:
// on a page it does nothing, and ten places showed their Arabic in the phone's own font because of it
// (found 28 December 2026).
describe("Arabic font class", () => {
  it("is defined", () => {
    expect(readFileSync(join(SRC, "app/globals.css"), "utf8")).toContain("--font-arabic: var(--font-amiri);");
  });

  it("is the one every page uses", () => {
    const wrong = files(SRC).filter(
      (f) => !f.includes("/lib/flyer/") && /[\s"'`]font-amiri[\s"'`]/.test(readFileSync(f, "utf8")),
    );
    expect(wrong).toEqual([]);
  });
});
