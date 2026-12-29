import { readFileSync } from "node:fs";

import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import en from "../../messages/en.json";
import id from "../../messages/id.json";
import { routeFile } from "@/test/route-file";

/**
 * Two ways the login page used to leave people stuck, until 28 December 2026: a verification link
 * that had expired (nothing on the page sent a new one), and a connection that dropped (the error
 * page took the form, and everything typed in it, away).
 */
const h = vi.hoisted(() => ({
  user: null as null | { id: string; verified: Date | null },
  set: [] as Array<Record<string, unknown>>,
  mails: [] as Array<{ to: string; text: string }>,
  later: [] as Array<() => unknown>,
  ip: "1.1.1.1",
  search: new URLSearchParams(),
}));

vi.mock("next/server", () => ({ after: (job: () => unknown) => void h.later.push(job) }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": h.ip }) }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useSearchParams: () => h.search,
}));
vi.mock("next-auth", () => ({ AuthError: class extends Error {} }));
vi.mock("@/auth", () => ({ signIn: vi.fn() }));
vi.mock("@/i18n/navigation", () => ({ Link: (p: { children: React.ReactNode }) => <a>{p.children}</a> }));
vi.mock("@/lib/auth-tokens", () => ({
  issueAuthToken: async () => ({ token: "new-token" }),
  consumeAuthToken: async (_kind: string, email: string) => email,
}));
vi.mock("@/lib/email", async (original) => ({
  ...(await original<typeof import("@/lib/email")>()),
  sendEmail: async (mail: (typeof h.mails)[number]) => void h.mails.push(mail),
}));
vi.mock("@/db", async () => {
  const it = {
    from: () => it,
    where: () => it,
    set: (v: Record<string, unknown>) => (h.set.push(v), it),
    limit: async () => (h.user ? [h.user] : []),
  };
  return { schema: await import("@/db/schema"), db: { select: () => it, update: () => it } };
});

const { forgotPasswordAction, resendVerificationAction, resetPasswordAction } = await import(
  "@/app/[locale]/(classic)/login/actions"
);
const { LoginForm } = await import("@/components/LoginForm");
const { failureKey } = await import("@/lib/form-failure");
const { redirect } = await import("next/navigation");

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};
let n = 0;
/** An address and a network nobody used before: the limits remember both. */
const fresh = () => {
  n++;
  h.ip = `10.0.${n >> 8}.${n & 255}`;
  return `orang${n}@contoh.id`;
};

beforeEach(() => {
  Object.assign(h, { user: null, set: [], mails: [], later: [], search: new URLSearchParams() });
});

describe("a new verification link", () => {
  it("answers the same for every address, and mails only the one still waiting", async () => {
    const waiting = { id: "u1", verified: null };
    const answers = [];
    for (const user of [null, { id: "u2", verified: new Date() }, waiting]) {
      h.user = user;
      answers.push(await resendVerificationAction(form({ email: fresh() })));
      // The mail goes out after the answer: the wait doesn't tell either.
      expect(h.mails).toEqual([]);
    }
    expect(answers).toEqual([{ ok: true }, { ok: true }, { ok: true }]);
    expect(h.later).toHaveLength(1);
    await h.later[0]();
    expect(h.mails[0].to).toBe(`orang${n}@contoh.id`);
    expect(h.mails[0].text).toContain("token=new-token");
  });

  it("stops after three an hour for one address, with or without an account", async () => {
    for (const user of [null, { id: "u1", verified: null }]) {
      h.user = user;
      const email = fresh();
      const results = [];
      for (let i = 0; i < 4; i++) {
        h.ip = `10.9.${n}.${i}`;
        results.push(await resendVerificationAction(form({ email })));
      }
      expect(results.slice(0, 3).every((r) => r.ok)).toBe(true);
      expect(results[3]).toEqual({ ok: false, error: "error_resend_limited" });
    }
  });

  it("stops after five in a quarter of an hour from one network", async () => {
    fresh();
    const results = [];
    for (let i = 0; i < 6; i++) results.push(await resendVerificationAction(form({ email: `a${i}@contoh.id` })));
    expect(results.map((r) => r.ok)).toEqual([true, true, true, true, true, false]);
  });

  it("a password reset by mail proves the address too", async () => {
    const r = await resetPasswordAction(form({ email: fresh(), token: "t", password: "rahasia-sekali" }));
    expect(r.ok).toBe(true);
    const sql = (v: unknown) => new PgDialect().sqlToQuery(v as SQL).sql;
    expect(sql(h.set[0].emailVerified)).toContain("coalesce");
    expect(sql(h.set[0].status)).toContain("then 'approved'");
  });

  it("the reset mail also goes out after the answer", async () => {
    h.user = { id: "u1", verified: null };
    expect(await forgotPasswordAction(form({ email: fresh() }))).toEqual({ ok: true });
    expect(h.mails).toEqual([]);
    await h.later[0]();
    expect(h.mails[0].text).toContain("/login/reset?email=");
  });
});

describe("the login page", () => {
  const page = (search: string, locale: "id" | "en" = "id") => {
    h.search = new URLSearchParams(search);
    return renderToStaticMarkup(
      <NextIntlClientProvider locale={locale} messages={locale === "id" ? id : en} timeZone="Asia/Jakarta">
        <LoginForm />
      </NextIntlClientProvider>,
    );
  };

  it("offers a new link at the sign-in form", () => {
    expect(page("")).toContain(id.Auth.resend_link);
    expect(page("", "en")).toContain(en.Auth.resend_link);
  });

  it("opens ready to send when it is reached from an expired link", () => {
    const html = page("resend=1&email=orang@contoh.id");
    expect(html).toContain('value="orang@contoh.id"');
    expect(html).toMatch(new RegExp(`type="submit"[^>]*>${id.Auth.verify_resend_cta}`));
    expect(html).not.toContain('type="password"');
    const verify = readFileSync(routeFile("auth/verify/page.tsx"), "utf8");
    expect(verify).toContain("/login?resend=1");
  });
});

describe("a request that got no answer", () => {
  it("names the dropped connection, an old page and the rest", () => {
    expect(failureKey(new TypeError("Failed to fetch"))).toBe("error_connection");
    expect(failureKey(new Error("An unexpected response was received from the server."))).toBe("error_generic");
    for (const ns of ["Auth", "Contact", "Discussion"] as const) {
      expect(id[ns].error_connection).toMatch(/^Koneksi terputus\. Tulisan(mu| Anda) masih ada, coba kirim lagi\.$/);
      expect(en[ns].error_connection).toContain("still here");
    }
    for (const ns of ["Auth", "Contact"] as const) expect(id[ns].error_old_page).toBeTruthy();
  });

  it("lets a redirect through: that is a sign-in that worked", () => {
    let thrown: unknown;
    try {
      redirect("/dashboard");
    } catch (err) {
      thrown = err;
    }
    expect(() => failureKey(thrown)).toThrow("NEXT_REDIRECT");
  });

  it.each([
    "src/components/LoginForm.tsx",
    routeFile("contact/ContactForm.tsx"),
    routeFile("login/reset/ResetPasswordForm.tsx"),
    routeFile("m/[id]/CommentForm.tsx"),
  ])("%s catches it", (file) => {
    expect(readFileSync(file, "utf8")).toMatch(/catch \(err\) \{\n\s+set\w+\((\{ tone: "error", message: )?(failureKey|unsent)\(err/);
  });
});
