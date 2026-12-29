import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * The room names in use today, through every place that takes one from outside. Until 28 December 2026
 * three of them only knew names from before the 14 themes: an admin's reply was not posted, no mail went
 * out and unsubscribing always failed.
 */
const ROOM = "2026-12-24-hukum-keadilan";
const OCCASION = "2026-08-16-maulid-1448";
const TOKEN = "t".repeat(32);

const h = vi.hoisted(() => ({
  /** What the next select / returning answers, in order. */
  rows: [] as unknown[][],
  calls: [] as Array<{ op: string; values?: Record<string, unknown>; where?: SQL }>,
  mails: [] as Array<{ to: string; subject: string; text: string; html: string }>,
  mailOk: true,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));
vi.mock("@/auth", () => ({ auth: async () => ({ user: { id: "admin-1", role: "admin" } }) }));
vi.mock("@/lib/admin-log", () => ({ logAdminAction: vi.fn() }));
vi.mock("@/lib/flash", () => ({ setFlash: vi.fn() }));
vi.mock("@/lib/flyer/content", () => ({ extractMahasiswaContent: () => ({ question: "Apakah adil?" }) }));
vi.mock("@/lib/briefing-data", () => ({
  // Like the real one: a theme or occasion that has a briefing, else null; an impossible day throws.
  getBriefingBySlug: vi.fn(async (slug: string) => {
    if (slug.startsWith("2026-02-31")) throw new Error("date/time field value out of range");
    return /-(hukum-keadilan|maulid-1448)$/.test(slug) ? { summaryMd: "" } : null;
  }),
}));
vi.mock("@/lib/email", async (original) => ({
  ...(await original<typeof import("@/lib/email")>()),
  sendEmail: vi.fn(async (mail: (typeof h.mails)[number]) => {
    h.mails.push(mail);
    return { ok: h.mailOk, provider: "resend" };
  }),
}));
vi.mock("@/db", async () => {
  const schema = await import("@/db/schema");
  const chain = (op: string) => {
    const call: (typeof h.calls)[number] = { op };
    h.calls.push(call);
    const answer = () => Promise.resolve(h.rows.shift() ?? []);
    const it = {
      from: () => it,
      groupBy: () => answer(),
      limit: () => answer(),
      returning: () => answer(),
      values: (v: Record<string, unknown>) => ((call.values = v), it),
      set: (v: Record<string, unknown>) => ((call.values = v), it),
      where: (w: SQL) => ((call.where = w), it),
      onConflictDoUpdate: () => it,
      then: (ok: (r: unknown) => unknown, no: (e: unknown) => unknown) => Promise.resolve([]).then(ok, no),
    };
    return it;
  };
  return {
    schema,
    db: Object.fromEntries(["select", "insert", "update", "delete"].map((op) => [op, () => chain(op)])),
  };
});

const { findRoom, isRoomSlug } = await import("@/lib/discussion-room");
const { postAdminReply, toggleRoomMute } = await import("@/app/[locale]/(classic)/admin/rooms/actions");
const { confirmUnsubscribeAction } = await import("@/app/[locale]/(classic)/m/[id]/unsubscribe/actions");
const { confirmSubscriptionAction } = await import("@/app/[locale]/(classic)/m/[id]/confirm/actions");
const { GET: activity } = await import("@/app/api/m/rooms/activity/route");
const { notifySubscribers } = await import("@/lib/notify-subscribers");
const { subscribeToRoom } = await import("@/lib/room-subscription");
const { setFlash } = await import("@/lib/flash");
const { runHousekeeping } = await import("@/lib/housekeeping");

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
const whereSql = (w?: SQL) => new PgDialect().sqlToQuery(w!).sql;
const settle = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  h.rows.length = h.calls.length = h.mails.length = 0;
  h.mailOk = true;
  vi.mocked(setFlash).mockClear();
});

describe("a room name", () => {
  it.each([ROOM, OCCASION, "2026-12-24-pemerintahan-kebijakan", "2024-02-29-ekonomi", "hukum-keadilan"])("%s is one", (slug) => {
    expect(isRoomSlug(slug)).toBe(true);
  });

  it.each(["", "2026-02-31-hukum-keadilan", "2026-13-01-ekonomi", "2026-12-24", "2026-12-24-", "../admin", "a".repeat(70)])(
    "%j is not, and the database is not asked",
    async (slug) => {
      expect(isRoomSlug(slug)).toBe(false);
      await expect(findRoom(slug)).resolves.toBeNull();
    },
  );
});

describe("an admin in a room of today", () => {
  it.each([ROOM, OCCASION])("replies in %s, and the confirmed addresses get a mail", async (slug) => {
    h.rows.push([{ id: "s1", email: "budi@contoh.id", unsubscribeToken: TOKEN }]);
    await postAdminReply(form({ slug, body: "Terima kasih, ini jawabannya." }));
    await settle();
    expect(h.calls[0]).toMatchObject({ op: "insert", values: { briefingSlug: slug, status: "approved" } });
    expect(h.mails).toHaveLength(1);
    expect(h.mails[0].to).toBe("budi@contoh.id");
    expect(h.mails[0].text).toContain(`/m/${slug}/unsubscribe?token=${TOKEN}`);
  });

  it("mutes it", async () => {
    await toggleRoomMute(form({ slug: ROOM, target: "mute" }));
    expect(h.calls[0]).toMatchObject({ op: "insert", values: { briefingSlug: ROOM } });
  });

  it("is told when there is no such room", async () => {
    await postAdminReply(form({ slug: "2026-12-24-tidak-ada", body: "Halo semua" }));
    expect(h.calls).toEqual([]);
    expect(setFlash).toHaveBeenCalledWith("error", expect.stringContaining("2026-12-24-tidak-ada"));
  });
});

describe("the links in the mails", () => {
  it("unsubscribe", async () => {
    h.rows.push([{ id: "s1" }]);
    await expect(confirmUnsubscribeAction(form({ slug: ROOM, token: TOKEN }))).rejects.toThrow("unsubscribe?confirmed=1");
    expect(h.calls.at(-1)).toMatchObject({ op: "update", values: { unsubscribedAt: expect.any(Date) } });
  });

  it("confirm an address asked this week", async () => {
    h.rows.push([{ id: "s1", confirmedAt: null, unsubscribedAt: null, confirmSentAt: new Date(Date.now() - 86_400_000) }]);
    await expect(confirmSubscriptionAction(form({ slug: ROOM, token: TOKEN }))).rejects.toThrow("confirm?confirmed=1");
    expect(h.calls.at(-1)).toMatchObject({ op: "update", values: { confirmedAt: expect.any(Date), unsubscribedAt: null } });
  });

  it("no longer confirm after 7 days", async () => {
    h.rows.push([{ id: "s1", confirmedAt: null, unsubscribedAt: null, confirmSentAt: new Date(Date.now() - 8 * 86_400_000) }]);
    await expect(confirmSubscriptionAction(form({ slug: ROOM, token: TOKEN }))).rejects.toThrow("confirm?failed=1");
    expect(h.calls.map((c) => c.op)).toEqual(["select"]);
  });
});

describe("an address somebody typed", () => {
  const typed = { briefingSlug: ROOM, commentId: "c1", posterQuestion: "Apakah <adil>?" };
  const row = { id: "s1", token: TOKEN, confirmedAt: null, confirmSentAt: null, unsubscribedAt: null };

  it("gets one mail with a button and nothing else before it is pressed", async () => {
    h.rows.push([row]);
    await subscribeToRoom({ ...typed, email: "satu@contoh.id" });
    expect(h.mails).toHaveLength(1);
    expect(h.mails[0].text).toContain(`/m/${ROOM}/confirm?token=${TOKEN}`);
    expect(h.mails[0].html).toContain("&lt;adil&gt;");
    expect(h.calls.at(-1)).toMatchObject({ op: "update", values: { confirmSentAt: expect.any(Date) } });
  });

  it("is not asked again when it confirmed, but is when it had unsubscribed", async () => {
    h.rows.push([{ ...row, confirmedAt: new Date() }]);
    await subscribeToRoom({ ...typed, email: "dua@contoh.id" });
    expect(h.mails).toHaveLength(0);
    h.rows.push([{ ...row, confirmedAt: new Date(), unsubscribedAt: new Date() }]);
    await subscribeToRoom({ ...typed, email: "dua@contoh.id" });
    expect(h.mails).toHaveLength(1);
    // The unsubscribe itself is not touched by typing the address.
    for (const c of h.calls) expect(c.values ?? {}).not.toHaveProperty("unsubscribedAt");
  });

  it("cannot be flooded: once an hour in a room, three times a day in all", async () => {
    h.rows.push([{ ...row, confirmSentAt: new Date(Date.now() - 600_000) }]);
    await subscribeToRoom({ ...typed, email: "tiga@contoh.id" });
    expect(h.mails).toHaveLength(0);
    for (let i = 0; i < 6; i++) {
      h.rows.push([row]);
      await subscribeToRoom({ ...typed, briefingSlug: `2026-12-2${i}-ekonomi`, email: "Tiga@contoh.id" });
    }
    expect(h.mails).toHaveLength(3);
  });

  it("is asked again when the mail could not be sent", async () => {
    h.mailOk = false;
    h.rows.push([row]);
    await subscribeToRoom({ ...typed, email: "empat@contoh.id" });
    expect(h.calls.map((c) => c.op)).toEqual(["insert"]);
  });

  it("is left out of the room's mails until it confirmed", async () => {
    await notifySubscribers({ briefingSlug: ROOM, kind: "admin_reply", bodyExcerpt: "Halo" });
    expect(whereSql(h.calls[0].where)).toContain('"confirmed_at" is not null');
  });
});

describe("the watched rooms on /briefings", () => {
  it("answers for a room of today", async () => {
    h.rows.push([{ slug: ROOM, approvedTotal: 2, lastActivityAt: "2026-12-26 05:00:00+00" }]);
    const res = await activity(new Request(`https://x.id/api/m/rooms/activity?slugs=${ROOM},../etc`));
    expect(await res.json()).toEqual({
      rooms: [{ slug: ROOM, approvedTotal: 2, lastActivityAt: "2026-12-26T05:00:00.000Z" }],
    });
  });
});

describe("the daily clean-up", () => {
  it("deletes what the privacy page says is deleted", async () => {
    await runHousekeeping();
    const wheres = h.calls.filter((c) => c.op === "delete").map((c) => whereSql(c.where));
    expect(wheres).toHaveLength(4);
    expect(wheres[0]).toMatch(/"verification_tokens"\."expires" </);
    expect(wheres[1]).toMatch(/"confirmed_at" is null and .*"unsubscribed_at" is null and coalesce\(.*"confirm_sent_at", .*"subscribed_at"\) < now\(\) - make_interval\(days/);
    expect(wheres[2]).toMatch(/"page_views"\."occurred_at" < now\(\) - make_interval\(months/);
    expect(wheres[3]).toMatch(/"activity_events"\."occurred_at" < now\(\) - make_interval\(months/);
  });
});
