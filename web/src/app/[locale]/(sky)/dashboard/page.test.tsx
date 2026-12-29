import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../../../../messages/id.json";
import { CURATED } from "@/lib/media-videos";

const state = vi.hoisted(() => ({
  user: null as { id: string; name?: string; email?: string } | null,
  answers: [] as unknown[],
  asked: 0,
  briefings: true,
}));
vi.mock("@/auth", () => ({ auth: async () => (state.user ? { user: state.user } : null) }));
vi.mock("@/lib/media-videos", async (original) => ({
  ...(await original<typeof import("@/lib/media-videos")>()),
  mediaVideos: async () => CURATED,
}));
vi.mock("@/lib/briefing-data", () => ({
  getCurrentBriefings: async () => {
    if (!state.briefings) throw new Error("the database is away");
    return [{ slug: "2026-12-31-pendidikan", name: "Pendidikan", secret: "not for the browser" }];
  },
}));
vi.mock("@/sky/messages", () => ({ WithMessages: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    setRequestLocale: () => {},
    getTranslations: async ({ namespace }: { namespace: string }) =>
      createTranslator({ locale: "id", messages: id, namespace: namespace as never }),
  };
});
// Each question to the database takes the next answer.
vi.mock("@/db", async () => {
  const step = () => {
    const chain: Record<string, unknown> = {};
    for (const f of ["from", "where", "orderBy", "limit"]) chain[f] = () => chain;
    const answer = state.answers[state.asked++];
    chain.then = (ok: (v: unknown) => unknown) => Promise.resolve(answer).then(ok);
    return chain;
  };
  return { schema: await import("@/db/schema"), db: { select: step } };
});

const { default: Page } = await import("./page");
const open = (query: Record<string, string> = {}) =>
  Page({ params: Promise.resolve({ locale: "id" }), searchParams: Promise.resolve(query) });
/** What the page hands to its view, and so to the browser. */
const given = async () => (await open()).props;
const draw = async (query?: Record<string, string>) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={id} timeZone="Asia/Jakarta">
      {await open(query)}
    </NextIntlClientProvider>,
  );
beforeEach(() => Object.assign(state, { user: null, answers: [], asked: 0, briefings: true }));

describe("the progress page", () => {
  it("opens without an account and asks the database for nothing personal", async () => {
    const { name, saved, week, videos } = await given();
    expect([name, saved]).toEqual([null, null]);
    expect(week).toEqual([{ slug: "2026-12-31-pendidikan", name: "Pendidikan" }]);
    expect(videos).toHaveLength(CURATED.length);
    expect(videos[0]).not.toHaveProperty("blurb");
    expect(state.asked).toBe(0);
  });

  it("greets somebody by name and hangs up what they saved", async () => {
    const answers = [
      [{ profile: null }],
      [{ id: "s1", kind: "kitab", payload: { citation: "Sahih al-Bukhari 1" }, createdAt: new Date(1766900000000) }],
      [{ total: 23 }],
    ];
    Object.assign(state, { user: { id: "u1", name: "Aisyah Putri", email: "aisyah@example.id" }, answers });
    expect((await given()).saved).toEqual({
      total: 23,
      newest: [{ id: "s1", kind: "kitab", name: "Sahih al-Bukhari 1", when: 1766900000000 }],
    });
    state.asked = 0;
    const html = await draw();
    expect(html).toContain("Aisyah");
    expect(html).not.toContain("aisyah@example.id");
  });

  it("stands without the briefings when the database is away", async () => {
    state.briefings = false;
    const quiet = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await given()).week).toEqual([]);
    expect(await draw()).toContain("/id/briefings");
    quiet.mockRestore();
  });

  it("tells somebody who was sent away from another page why they are here", async () => {
    expect(await draw({ error: "forbidden" })).not.toBe(await draw());
  });
});
