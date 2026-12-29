import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { getTableColumns, getTableName, is } from "drizzle-orm";
import { PgDialect, PgTable } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { createElement } from "react";
import { describe, expect, it, vi } from "vitest";

import en from "../../messages/en.json";
import id from "../../messages/id.json";
import { COOKIES, KEPT, NEVER, PrivacyView, RETENTION } from "@/sky/pages/privacy/View";
import { TermsView } from "@/sky/pages/terms/View";
import { renderSky, textOf } from "@/sky/test/render";

/**
 * The privacy page, held against the code. Until 28 December 2026 it said "only two cookies", "this
 * list is complete" and "we never log your IP address", and none of the three was so.
 */
const page = renderSky(createElement(PrivacyView));
const keys = (prefix: string) =>
  Object.keys(id.Privacy)
    .filter((k) => new RegExp(`^${prefix}_\\d+(_name)?$`).test(k))
    .map((k) => Number(k.match(/_(\d+)(_name)?$/)![1]))
    .sort((a, b) => a - b);

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return /\.tsx?$/.test(e.name) && !e.name.includes(".test.") ? [p] : [];
  });

const h = vi.hoisted(() => ({ calls: [] as Array<{ op: string; table: unknown; set?: Record<string, unknown> }> }));
vi.mock("@/auth", () => ({ auth: async () => ({ user: { id: "admin-1", role: "admin" } }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn(), notFound: vi.fn() }));
vi.mock("@/lib/email", async (original) => ({ ...(await original<typeof import("@/lib/email")>()), sendEmail: vi.fn() }));
vi.mock("@/db", async () => {
  const chain = (op: string) => (table: unknown) => {
    const call: (typeof h.calls)[number] = { op, table };
    if (table) h.calls.push(call);
    const it = {
      from: () => it,
      set: (v: Record<string, unknown>) => ((call.set = v), it),
      values: (v: Record<string, unknown>) => ((call.set = v), it),
      where: () => it,
      limit: async () => [{ id: "u1", email: "orang@contoh.id", name: "Orang", role: "admin", status: "approved" }],
      then: (ok: (r: unknown) => unknown) => Promise.resolve([]).then(ok),
    };
    return it;
  };
  return {
    schema: await import("@/db/schema"),
    db: { select: () => chain("select")(null), insert: chain("insert"), update: chain("update"), delete: chain("delete") },
  };
});

describe("the privacy page", () => {
  it("shows every line that is written for it, in both languages", () => {
    const lists = { s1_item: KEPT, s2_item: NEVER, s3_cookie: COOKIES, s7_item: RETENTION };
    for (const [prefix, list] of Object.entries(lists))
      expect([...list].sort((a, b) => a - b), prefix).toEqual(keys(prefix));
    expect(Object.keys(en.Privacy)).toEqual(Object.keys(id.Privacy));
    // "see the next point" in the line about videos.
    expect(KEPT.indexOf(9)).toBe(KEPT.indexOf(8) + 1);
  });

  it.each([
    ["Privacy", page],
    ["Terms", renderSky(createElement(TermsView, { updated: "26 Desember 2026" }))],
  ] as const)("%s says every word of its text in the page itself, with or without scripts", (name, html) => {
    // Only for the tab, the pictures that are shared, and the way home that every page has in its header.
    const elsewhere = ["page_title", "hero_title", "closing_cta_home"];
    const flat = (words: string) => words.replace(/<\/?\w+>/g, "").replace("{date}", "26 Desember 2026").replace(/\s+/g, "");
    const text = flat(textOf(html)) + flat((html.match(/aria-label="[^"]*"/g) ?? []).join());
    const missing = Object.entries(id[name])
      .filter(([key, words]) => !elsewhere.includes(key) && !text.includes(flat(words)))
      .map(([key]) => key);
    expect(missing).toEqual([]);
    expect(flat(id[name].title)).toBe(flat(id[name].hero_title).replace(/\.$/, ""));
  });

  it("every thing that can be clicked has its own point in the text", () => {
    for (const html of [page, renderSky(createElement(TermsView, { updated: "" }))]) {
      const points = [...html.matchAll(/ data-isi="([^"]*)"/g)].map(([, point]) => point);
      expect(points.length).toBeGreaterThan(8);
      for (const point of points) expect(html, point).toContain(` id="${point}"`);
    }
  });

  it("names every cookie the code sets", () => {
    const named = Object.entries(id.Privacy)
      .filter(([k]) => /^s3_cookie_\d+_/.test(k))
      .map(([, v]) => v)
      .join(" ");
    const code = files("src").map((f) => readFileSync(f, "utf8"));
    const ours = new Set(
      code.flatMap((s) => [...s.matchAll(/COOKIE\w*(?:: string)? = "([^"]+)"/g)].map((m) => m[1])),
    );
    expect([...ours].sort()).toEqual(expect.arrayContaining(["dl_flash", "dl_visitor", "dlens_session"]));
    for (const cookie of [...ours, "NEXT_LOCALE", "authjs.session-token", "authjs.csrf-token", "authjs.callback-url"]) {
      expect(named, cookie).toContain(cookie);
    }
  });

  it("has a line for every table that holds an email, a name or an address hash", async () => {
    const schema = await import("@/db/schema");
    const personal = (Object.values(schema) as unknown[])
      .filter((t): t is PgTable => is(t, PgTable))
      .filter((t) => Object.keys(getTableColumns(t)).some((c) => /^(email|donor|displayName|ipHash|userAgent)$/.test(c)))
      .map((t) => getTableName(t));
    // A new one here? Write its line (Privacy.s1_item_*), its period (s7_item_*), and add it.
    expect(personal.sort()).toEqual([
      "contact_messages", // 12
      "donations", // 13
      "mahasiswa_comments", // 10
      "mahasiswa_subscribers", // 11
      "page_views", // 4
      "users", // 1
    ]);
  });

  it("no log line carries an IP address, and a held comment leaves no name either", () => {
    for (const f of files("src")) {
      const logs = readFileSync(f, "utf8").match(/console\.\w+\((?:[^()]|\([^()]*\))*\)/g) ?? [];
      for (const line of logs) expect(line, f).not.toMatch(/\bip\b|safeName|\bua\b/);
    }
  });

  it("a deleted account leaves nothing behind that points to it", async () => {
    const { removeUserAction } = await import("@/app/[locale]/(classic)/admin/actions");
    const form = new FormData();
    form.set("user_id", "u1");
    await removeUserAction(form);
    const done = h.calls.map((c) => `${c.op} ${getTableName(c.table as PgTable)}`);
    expect(done).toEqual(["update page_views", "update brief_errors", "update admin_logs", "delete users", "insert admin_logs"]);
    expect(h.calls[0].set).toEqual({ userId: null });
    expect(new PgDialect().sqlToQuery(h.calls[2].set!.payload as SQL).sql).toContain("- array['email', 'name', 'subject']");
    expect(JSON.stringify(h.calls[4].set)).not.toMatch(/orang/i);
  });

  it("points to the contact page, and keeps the notice of 9 January 2027", () => {
    expect(id.Privacy.s6_p2).toContain("<contact>");
    expect(page).toContain('href="/id/contact"');
    expect(id.Privacy.s1_item_9).toMatch(/^Mulai 9 Januari 2027/);
    expect(page).toMatch(/<li id="aktivitas">Mulai 9 Januari 2027/);
  });

  it("closes with the end of QS 64:17, letter for letter from our own Qur'an text", () => {
    const { ayat } = JSON.parse(readFileSync("../belajar/content/kosakata/ayat-064.json", "utf8"));
    const verse = ayat.find((a: { loc: string }) => a.loc === "64:17");
    expect(verse.ar.endsWith(` ${id.Privacy.closing_arabic}`)).toBe(true);
    expect(verse.translation.text.endsWith(`. ${id.Privacy.closing_translation}`)).toBe(true);
    expect(en.Privacy.closing_arabic).toBe(id.Privacy.closing_arabic);
    expect(id.Privacy.closing_reference).toBe("QS At-Taghabun: 17");
    expect(page).toContain("QS At-Taghabun: 17");
  });
});
