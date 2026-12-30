import { conceptIndexHref, hubHref, introHref, kosakataHref, kosakataPathHref, quranHref } from "./routes";

/**
 * The page above a page: where the header's arrow leads somebody who has no page of this site behind them.
 * Paths without locale, as next-intl's usePathname gives them.
 */
export function above(pathname: string): string {
  const [part, ...rest] = pathname.split("/").filter(Boolean);
  // A lesson leads to its surah; a surah, and lesson zero, to the list.
  if (`/${part}` === quranHref()) return rest.length === 0 ? hubHref() : rest.length === 1 || pathname === introHref() ? quranHref() : `${quranHref()}/${rest[0]}`;
  if (`/${part}` === conceptIndexHref()) return rest.length === 0 ? hubHref() : conceptIndexHref();
  if (`/${part}` === kosakataHref()) {
    if (rest.length === 0) return hubHref();
    if (rest[0] !== "bertahap" || rest.length === 1) return kosakataHref();
    // The test of a group leads to its cards, everything else of the course to its map.
    return rest.length === 4 ? `${kosakataPathHref()}/${rest[1]}/${rest[2]}` : kosakataPathHref();
  }
  if (part === "waris" && rest.length > 0) return "/waris";
  return hubHref();
}
