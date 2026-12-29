import "server-only";

import { and, asc, desc, eq, inArray, isNull } from "drizzle-orm";

import { db, schema } from "@/db";

const FIRST_PAGE = 10;

/**
 * What a visitor of a discussion room sees first: the ten newest comments (pinned ones before them) with all their
 * replies, and whether an admin closed the room. More come from /api/m/{room}/comments.
 */
export async function getRoomComments(room: string) {
  const c = schema.mahasiswaComments;
  const columns = { id: c.id, displayName: c.displayName, body: c.body, createdAt: c.createdAt, editedAt: c.editedAt };
  const [top, [settings]] = await Promise.all([
    db
      .select({ ...columns, pinned: c.pinned })
      .from(c)
      .where(and(eq(c.briefingSlug, room), eq(c.status, "approved"), isNull(c.parentId)))
      .orderBy(desc(c.pinned), desc(c.createdAt))
      .limit(FIRST_PAGE + 1),
    db
      .select({ mutedAt: schema.mahasiswaRoomSettings.mutedAt })
      .from(schema.mahasiswaRoomSettings)
      .where(eq(schema.mahasiswaRoomSettings.briefingSlug, room))
      .limit(1),
  ]);
  const shown = top.slice(0, FIRST_PAGE);
  // One question for the replies of all of them.
  const replies = shown.length
    ? await db
        .select({ ...columns, parentId: c.parentId })
        .from(c)
        .where(
          and(
            eq(c.status, "approved"),
            inArray(
              c.parentId,
              shown.map((r) => r.id),
            ),
          ),
        )
        .orderBy(asc(c.createdAt))
    : [];
  const plain = (r: (typeof replies)[number] | (typeof top)[number]) => ({
    id: r.id,
    displayName: r.displayName,
    body: r.body,
    createdAt: r.createdAt.toISOString(),
    editedAt: r.editedAt?.toISOString() ?? null,
  });
  return {
    muted: Boolean(settings?.mutedAt),
    more: top.length > FIRST_PAGE,
    items: shown.map((r) => {
      const own = replies.filter((reply) => reply.parentId === r.id).map(plain);
      return { ...plain(r), pinned: r.pinned, replyCount: own.length, replies: own };
    }),
  };
}
