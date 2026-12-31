import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../../../../messages/id.json";
import type { SavedRow } from "@/sky/pages/saved/data";

const state = vi.hoisted(() => ({ user: null as { id: string } | null, answers: [] as unknown[], asked: 0 }));
vi.mock("@/auth", () => ({ auth: async () => (state.user ? { user: state.user } : null) }));
vi.mock("./actions", () => ({ releaseSaved: async () => ({ saved: false }) }));
vi.mock("@/app/[locale]/(sky)/saved/actions", () => ({ releaseSaved: async () => ({ saved: false }) }));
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
    for (const f of ["from", "where", "orderBy", "limit", "groupBy"]) chain[f] = () => chain;
    const answer = state.answers[state.asked++];
    chain.then = (ok: (v: unknown) => unknown) => Promise.resolve(answer).then(ok);
    return chain;
  };
  return { schema: await import("@/db/schema"), db: { select: step } };
});

const { default: Page, generateMetadata } = await import("./page");
const given = (query: Record<string, string> = {}) => ({ params: Promise.resolve({ locale: "id" }), searchParams: Promise.resolve(query) });
const draw = async (query?: Record<string, string>) =>
  renderToStaticMarkup(
    <NextIntlClientProvider locale="id" messages={id} timeZone="Asia/Jakarta">
      {await Page(given(query))}
    </NextIntlClientProvider>,
  );
const row = (n: number, kind = "kitab"): SavedRow => ({
  id: `0b9e1f0c-1111-4222-8333-${String(n).padStart(12, "0")}`,
  kind,
  refId: `bukhari-${n}`,
  payload:
    kind === "kitab"
      ? { corpus: "bukhari", citation: `Sahih al-Bukhari ${n}`, arabic: "نص", translation: "Artinya" }
      : { platform: "x", author: "nama", text: "Berita", url: "https://example.org/1" },
  createdAt: new Date("2026-12-27T03:00:00Z"),
});

beforeEach(() => Object.assign(state, { user: { id: "u1" }, answers: [], asked: 0 }));

describe("what somebody saved", () => {
  it("opens without an account, says where the rest is, and asks the database nothing", async () => {
    state.user = null;
    const html = await draw({ kind: "bacaan" });
    expect(html).toContain("Belum ada simpanan di perangkat ini.");
    expect(html).toContain("/id/login?callbackUrl=%2Fid%2Fsaved%3Fkind%3Dbacaan");
    expect(state.asked).toBe(0);
  });

  it("shows every item, with the kinds as links and a way to let each go", async () => {
    state.answers = [[row(1), row(2), row(3, "post")], [{ kind: "kitab", n: 2 }, { kind: "post", n: 1 }]];
    const html = await draw();
    expect(html.match(/<article /g)).toHaveLength(3);
    expect(html).toContain("Semua 3");
    expect(html).toContain("/id/saved?kind=post");
    expect(html).toContain("Lepas Sahih al-Bukhari 1 dari simpanan");
    expect(state.asked).toBe(2);
  });

  it("asks once more only when there are more than it shows and a kind is asked for", async () => {
    state.answers = [[row(1)], [{ kind: "kitab", n: 300 }, { kind: "post", n: 1 }], [row(3, "post")]];
    const html = await draw({ kind: "post" });
    expect(state.asked).toBe(3);
    expect(html.match(/<article /g)).toHaveLength(1);
    expect(html).toContain("Postingan 1");
  });

  it("opens one passage by itself, or everything when it was let go since", async () => {
    state.answers = [[row(1)], [{ kind: "kitab", n: 2 }]];
    expect(await draw({ buka: row(1).id })).toContain("Semua yang Anda simpan");
    Object.assign(state, { asked: 0, answers: [[], [{ kind: "kitab", n: 2 }], [row(1), row(2)]] });
    expect((await draw({ buka: row(9).id })).match(/<article /g)).toHaveLength(2);
  });

  it("is not for search engines", async () => {
    expect(await generateMetadata(given())).toMatchObject({ title: "Yang Anda simpan", robots: { index: false } });
  });
});
