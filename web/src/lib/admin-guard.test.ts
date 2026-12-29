import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

/**
 * Every page under /admin checks the role itself, before it reads anything. The shared layout is not
 * enough: Next.js renders a page beside its layout, so a signed-in member could receive the page's data
 * although the layout sends them away. proxy.ts only asks whether somebody is signed in.
 */
const ADMIN = join(__dirname, "../app/[locale]/(classic)/admin");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return pages(path);
    return name === "page.tsx" ? [path] : [];
  });
}

describe("admin pages", () => {
  const found = pages(ADMIN);

  it("finds the pages", () => {
    expect(found.length).toBeGreaterThanOrEqual(19);
  });

  it.each(found.map((path) => [path.slice(ADMIN.length + 1), path]))(
    "%s checks the role before it reads data",
    (_name, path) => {
      const source = readFileSync(path, "utf8");
      const body = source.slice(source.indexOf("export default async function"));
      const guard = body.search(/await (requireSystemAccess|requireSuperadmin)\(\)|role !== "admin" && role !== "superadmin"/);
      const firstRead = body.search(/\bdb\b|await (?!auth\(\)|params|searchParams|getTranslations|requireSystemAccess\(\)|requireSuperadmin\(\))/);
      expect(guard, "no role check in the page").toBeGreaterThan(-1);
      if (firstRead > -1) expect(guard, "data is read before the role check").toBeLessThan(firstRead);
    },
  );
});
