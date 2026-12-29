"use server";

import { and, eq, inArray } from "drizzle-orm";
import { getLocale } from "next-intl/server";
import { z } from "zod";

import { auth } from "@/auth";
import { db, schema } from "@/db";
import { getPassage } from "@/lib/kitab-retrieval";
import type { SavedKind } from "@/lib/saved";
import { readUndoToken, undoToken } from "@/lib/saved-undo";
import { savedRefs } from "@/sky/pages/kitab/data";

/**
 * Keeps a kitab passage in the reader's account, or lets it go when it is there already. The form sends only
 * `passage`, the kitab and the number in the database ("bn-120"): what is kept is taken from the database here,
 * so nothing a browser sends can pass for a text of the kitab. The passage is kept with its text, so it
 * can still be read when the collection changes.
 *
 * Nothing is revalidated: that would draw the page of the search again, and search once more. /saved is
 * read anew each time it is opened.
 */
export async function savePassage(
  before: { saved: boolean; failed?: "signed_out" | "error" },
  form: FormData,
): Promise<{ saved: boolean; failed?: "signed_out" | "error" }> {
  const session = await auth();
  if (!session?.user?.id) return { saved: before.saved, failed: "signed_out" };
  const userId = session.user.id;
  try {
    const locale = (await getLocale()) === "en" ? "en" : "id";
    const { hits } = await getPassage(String(form.get("passage") ?? ""), locale);
    if (!hits[0]) return { saved: before.saved, failed: "error" };
    const { corpus, citation, arabic, translation } = hits[0];
    const refs = savedRefs(hits[0]);
    const gone = await db
      .delete(schema.bookmarks)
      .where(and(eq(schema.bookmarks.userId, userId), eq(schema.bookmarks.kind, "kitab"), inArray(schema.bookmarks.refId, refs)))
      .returning({ id: schema.bookmarks.id });
    if (gone.length) return { saved: false };
    await db
      .insert(schema.bookmarks)
      .values({ userId, kind: "kitab", refId: refs[0], payload: { corpus, citation, arabic, translation } });
    return { saved: true };
  } catch (err) {
    console.error("[saved] passage:", err instanceof Error ? err.message : err);
    return { saved: before.saved, failed: "error" };
  }
}

/** What the button on /saved gets back. `undo` goes into its form, so the next press puts the item back. */
export type Released = { saved: boolean; undo?: string; failed?: "signed_out" | "error" };

/** Lets a saved item go, or puts it back as it was, with its text, its place in the list and its date. */
export async function releaseSaved(before: Released, form: FormData): Promise<Released> {
  const session = await auth();
  if (!session?.user?.id) return { ...before, failed: "signed_out" };
  const userId = session.user.id;
  const undo = form.get("undo");
  try {
    if (typeof undo === "string" && undo) {
      const row = readUndoToken(undo, userId);
      if (!row) return { ...before, failed: "error" };
      await db
        .insert(schema.bookmarks)
        .values({ ...row, createdAt: new Date(row.createdAt) })
        .onConflictDoNothing();
      return { saved: true };
    }
    const id = z.uuid().safeParse(form.get("id"));
    if (!id.success) return { ...before, failed: "error" };
    const [row] = await db
      .delete(schema.bookmarks)
      .where(and(eq(schema.bookmarks.id, id.data), eq(schema.bookmarks.userId, userId)))
      .returning();
    // Gone already, in another tab: that is what was asked for.
    if (!row) return { saved: false };
    const { kind, refId, payload, createdAt } = row;
    return { saved: false, undo: undoToken({ id: row.id, userId, kind, refId, payload, createdAt: createdAt.toISOString() }) };
  } catch (err) {
    console.error("[saved] release:", err instanceof Error ? err.message : err);
    return { ...before, failed: "error" };
  }
}

/**
 * Check which of a batch of (kind, ref_id) pairs the current user has
 * saved. Single round-trip — the search results page calls this once
 * with all visible hits so each card knows whether to render as
 * "saved" or "not saved".
 *
 * Returns a Set-like { [ref_id]: true } for the items that ARE saved.
 * Anonymous users get an empty map.
 */
export async function getSavedFlags(
  kind: SavedKind,
  refIds: string[],
): Promise<Record<string, boolean>> {
  if (refIds.length === 0) return {};
  const session = await auth();
  if (!session?.user?.id) return {};

  const rows = await db
    .select({ refId: schema.bookmarks.refId })
    .from(schema.bookmarks)
    .where(
      and(
        eq(schema.bookmarks.userId, session.user.id),
        eq(schema.bookmarks.kind, kind),
      ),
    );
  const saved = new Set(rows.map((r) => r.refId));
  const result: Record<string, boolean> = {};
  for (const id of refIds) {
    if (saved.has(id)) result[id] = true;
  }
  return result;
}
