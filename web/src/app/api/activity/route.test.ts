import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ACTIVITY_FROM } from "@/lib/activity";

const stored: unknown[] = [];
let role: string | null = null;
let hdrs: Record<string, string> = {};
vi.mock("@/auth", () => ({ auth: async () => (role ? { user: { role } } : null) }));
vi.mock("@/db", () => ({
  schema: { activityEvents: {} },
  db: { insert: () => ({ values: async (row: unknown) => void stored.push(row) }) },
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(hdrs),
  cookies: async () => ({ get: () => ({ value: "nomor-acak" }) }),
}));

const { POST } = await import("./route");
const send = (body: unknown) =>
  POST(new Request("https://dakwah-lens.id/api/activity", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
const ACT = { event: "video_end", target: "jGSlhTQlZBc", path: "/media/video/jGSlhTQlZBc", locale: "id" };

describe("POST /api/activity", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: ACTIVITY_FROM + 1000 });
    stored.length = 0;
    role = null;
    hdrs = { "user-agent": "Mozilla/5.0 (iPhone) Safari/604.1", "sec-fetch-site": "same-origin" };
  });
  afterEach(() => vi.useRealTimers());

  it("stores one row, with nothing about who it was but the random number", async () => {
    expect((await send({ ...ACT, email: "a@b.id", userId: 7 })).status).toBe(204);
    expect(stored).toEqual([{ ...ACT, seconds: null, sessionId: "nomor-acak" }]);
  });

  it("stores nothing before the announced day", async () => {
    vi.setSystemTime(ACTIVITY_FROM - 1000);
    expect((await send(ACT)).status).toBe(204);
    expect(stored).toEqual([]);
  });

  it("stores no bots, no admins and nothing off the list", async () => {
    hdrs["user-agent"] = "Mozilla/5.0 (compatible; Googlebot/2.1)";
    await send(ACT);
    hdrs["user-agent"] = "Mozilla/5.0 (iPhone) Safari/604.1";
    role = "superadmin";
    await send(ACT);
    role = "user";
    await send({ ...ACT, target: "kata yang diketik" });
    await send("not json");
    expect(stored).toEqual([]);
    await send(ACT);
    expect(stored).toHaveLength(1);
  });

  it("refuses other sites and long bodies", async () => {
    expect((await send("x".repeat(2000))).status).toBe(413);
    hdrs["sec-fetch-site"] = "cross-site";
    expect((await send(ACT)).status).toBe(403);
    expect(stored).toEqual([]);
  });
});
