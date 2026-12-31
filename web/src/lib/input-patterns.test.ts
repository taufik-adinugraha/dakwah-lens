import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/** Every `pattern="…"` of a field, with the file it stands in. */
function patterns(folder: string): [string, string][] {
  return fs
    .readdirSync(folder, { recursive: true, encoding: "utf8" })
    .filter((f) => f.endsWith(".tsx"))
    .flatMap((f) => [...fs.readFileSync(path.join(folder, f), "utf8").matchAll(/\spattern="([^"]+)"/g)].map((m): [string, string] => [f, m[1]]));
}

describe("the patterns of the fields", () => {
  const all = patterns(path.join(__dirname, ".."));

  // A browser reads them with the "v" flag, where a bare "-" at the end of a class is a fault: it then checks nothing.
  it.each(all)("%s: %s is one a browser can read", (_, pattern) => {
    expect(() => new RegExp(`^(?:${pattern})$`, "v")).not.toThrow();
  });

  it("lets the id of a YouTube channel through, and no @handle", () => {
    const [, channel] = all.find(([file]) => file.endsWith("AddChannelForm.tsx"))!;
    const fits = new RegExp(`^(?:${channel})$`, "v");
    expect(fits.test("UCabcdefghijklmnopq_-012")).toBe(true);
    expect(fits.test("@dakwahlens")).toBe(false);
  });
});
