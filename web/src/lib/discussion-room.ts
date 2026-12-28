import { getBriefingBySlug } from "@/lib/briefing-data";

/**
 * The name of a discussion room: the slug of the briefing it belongs to, `2026-12-24-hukum-keadilan`
 * or `2026-08-16-maulid-1448`. The one check for every place that takes a room name from outside.
 * Three places used to keep their own list of five names from before the 14 themes, so replies,
 * mutes and the links in the mails quietly did nothing (found 28 December 2026).
 */
const SHAPE = /^(?:(\d{4})-(\d{2})-(\d{2})-)?[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** The length of `briefing_slug` in the database. */
const MAX_LENGTH = 64;

/** Can this be a room? The shape only, without asking the database. */
export function isRoomSlug(slug: string): boolean {
  if (slug.length > MAX_LENGTH) return false;
  const m = SHAPE.exec(slug);
  if (!m) return false;
  if (!m[1]) return !/^\d{4}-\d{2}-\d{2}/.test(slug);
  // An impossible day (2026-02-31) makes the database throw instead of finding nothing.
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

/** The briefing whose room this is, or null: exactly the rooms whose page opens. */
export async function findRoom(slug: string) {
  return isRoomSlug(slug) ? getBriefingBySlug(slug) : null;
}
