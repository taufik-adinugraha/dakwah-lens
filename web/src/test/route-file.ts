import { existsSync } from "node:fs";
import { join } from "node:path";

const LOCALE = join(__dirname, "../app/[locale]");

/** The two worlds under `[locale]`: the sky pages, and admin with every page that has not moved yet. */
export const ROUTE_GROUPS = ["(sky)", "(classic)"] as const;

/**
 * For tests that read a page's source: `routeFile("radar/page.tsx")` finds it in whichever group it
 * stands today, so moving a page breaks no test that has nothing to do with the move.
 */
export function routeFile(path: string): string {
  const found = ROUTE_GROUPS.map((group) => join(LOCALE, group, path)).filter(existsSync);
  if (found.length !== 1) throw new Error(`${path} stands in ${found.length} route groups, it should be one`);
  return found[0];
}
