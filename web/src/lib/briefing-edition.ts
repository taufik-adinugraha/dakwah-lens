/**
 * The newest weekly edition (owner decision 2026-12-26).
 *
 * From 31 December 2026 the Thursday batch writes five theme briefings, not
 * all 14, and the themes change every week. A page can therefore no longer
 * take "the latest briefing per theme" as this week's edition: for about three
 * days after a batch, last week's other themes are still listed
 * (briefing-listing.ts) and would stand next to this week's.
 *
 * The rule: the newest weekly theme briefing, plus every weekly theme briefing
 * saved in the 96 hours before it. A window and not a calendar day, because a
 * batch can finish after midnight and a repaired theme is saved again a day or
 * two later; without the wide window that one theme would become an edition of
 * its own. Not more, because the batch before it is about a week older. The
 * selection rule uses the same 96 hours (`BATCH_SPAN` in the API's
 * theme_selection.py): change both or neither. One row per theme, the newest.
 *
 * Fiqh Pekan Ini, Tafsir Pekan Ini and the occasion editions follow their own
 * dates: they neither start an edition nor belong to one.
 */
export const EDITION_WINDOW_HOURS = 96;

export type EditionRow = {
  themeGroup: string | null;
  generatedAt: Date;
  occasionSlug?: string | null;
};

function isWeeklyTheme(row: EditionRow, themes: readonly string[]): boolean {
  return (
    !row.occasionSlug &&
    row.themeGroup !== null &&
    themes.includes(row.themeGroup)
  );
}

/** The rows of the newest edition, newest first. `themes` is the list of the
 *  14 weekly theme groups (`BRIEFING_GROUPS`). */
export function newestEdition<T extends EditionRow>(
  rows: readonly T[],
  themes: readonly string[],
): T[] {
  const weekly = rows
    .filter((r) => isWeeklyTheme(r, themes))
    .sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime());
  if (weekly.length === 0) return [];
  const since = weekly[0].generatedAt.getTime() - EDITION_WINDOW_HOURS * 3_600_000;
  const seen = new Set<string | null>();
  return weekly.filter((r) => {
    if (r.generatedAt.getTime() < since || seen.has(r.themeGroup)) return false;
    seen.add(r.themeGroup);
    return true;
  });
}

/** `rows` without the weekly theme briefings of older editions. Fiqh, Tafsir
 *  and occasion rows stay, and so does the order. */
export function withoutOlderEditions<T extends EditionRow>(
  rows: readonly T[],
  themes: readonly string[],
): T[] {
  const edition = new Set<T>(newestEdition(rows, themes));
  return rows.filter((r) => !isWeeklyTheme(r, themes) || edition.has(r));
}
