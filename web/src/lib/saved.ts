/** What can be saved: a passage from the kitab, or a post from the media pages. Custom briefings
 *  could be saved too until they were retired (2026-12-26); those rows stay in the table unseen. */
export const SAVED_KINDS = ["kitab", "post"] as const;
export type SavedKind = (typeof SAVED_KINDS)[number];

/** One line that names a saved item: the kitab's citation, or the start of the post. */
export function savedTitle(payload: Record<string, unknown> | null): string {
  const text = [payload?.citation, payload?.text, payload?.author].find((v) => typeof v === "string" && v.trim());
  return typeof text === "string" ? text.trim().replace(/\s+/g, " ").slice(0, 120) : "";
}
