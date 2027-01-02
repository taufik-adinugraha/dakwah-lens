import { sql } from "drizzle-orm";

/** The parts of the site, the same ones as the home page's doors. Belajar is a separate app with its
 *  own anonymous counts, so it is in neither table. */
export const PART_OF_PATH = sql`
  CASE
    WHEN path = '/' THEN 'home'
    WHEN path ~ '^/atlas(/|$)' THEN 'atlas'
    WHEN path ~ '^/media(/|$)' THEN 'video'
    WHEN path ~ '^/(briefings|d|khutbah-kultum|flyers|m|discussions)(/|$)' THEN 'kit'
    WHEN path ~ '^/(kitab|doa)(/|$)' THEN 'kitab'
    ELSE 'other'
  END`;

export const PART_LABELS: Record<string, string> = {
  home: "Home page",
  atlas: "Atlas of Islamic History",
  video: "Videos and media",
  kit: "Da'wah material (briefings, khutbah, flyers, discussions)",
  kitab: "Kitab & du'a",
  other: "Other pages",
};
