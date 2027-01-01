import { createHmac, timingSafeEqual } from "crypto";

import { getNextAuthSecret } from "./secrets";

/**
 * What was let go can be put back for as long as the page is open: the server gives the whole row back,
 * signed, and only takes a row it signed itself. So nothing has to be kept about what was thrown away, and no
 * browser can put in a text that never came from us.
 */
export type SavedRecord = { id: string; userId: string; kind: string; refId: string; payload: Record<string, unknown>; createdAt: string };

const sign = (body: string) => createHmac("sha256", getNextAuthSecret()).update(`saved|${body}`).digest("base64url");

export function undoToken(row: SavedRecord): string {
  const body = Buffer.from(JSON.stringify(row)).toString("base64url");
  return `${body}.${sign(body)}`;
}

/** The row, or null when it was not signed here or belongs to somebody else. */
export function readUndoToken(token: string, userId: string): SavedRecord | null {
  const [body, signature = ""] = token.split(".");
  const [given, own] = [Buffer.from(signature), Buffer.from(sign(body))];
  if (given.length !== own.length || !timingSafeEqual(given, own)) return null;
  const row = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SavedRecord;
  return row.userId === userId ? row : null;
}
