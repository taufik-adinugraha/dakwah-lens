/* What every page in the new look has to keep to. A page that moves is checked here by itself, through its
 * View and its example data in scripts/sky-preview/fixtures; its own tests stand beside it. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import postcss from "postcss";
import type { ComponentType } from "react";
import { describe, expect, it, vi } from "vitest";

import { pageLook } from "./pages";
import { renderSky, textOf } from "./test/render";

vi.mock("@/app/auth-actions", () => ({ signOutAction: async () => {} }));
vi.mock("@/app/[locale]/(sky)/saved/actions", () => ({ savePassage: async () => ({ saved: true }), releaseSaved: async () => ({ saved: false }) }));
vi.mock("@/app/[locale]/(classic)/admin/system/actions", () => ({ deleteComment: async () => {} }));
vi.mock("@/app/[locale]/(sky)/login/actions", () => ({ googleSignInAction: async () => {} }));
vi.mock("@/app/[locale]/(sky)/groups/[slug]/actions", () => ({ loadGroupPosts: async () => ({ posts: [], more: false, next: 0 }) }));
// Reads the texts through Next; here they are all there.
vi.mock("./messages", () => ({ WithMessages: ({ children }: { children: React.ReactNode }) => children }));

const WEB = join(__dirname, "../..");
const LOCALE = join(WEB, "src/app/[locale]");
const FIXTURES = join(WEB, "scripts/sky-preview/fixtures");
const ls = (dir: string) => readdirSync(dir, { recursive: true, encoding: "utf8" });

const addresses = (group: string) =>
  ls(join(LOCALE, group))
    .filter((f) => basename(f) === "page.tsx")
    .map((f) => `/${dirname(f) === "." ? "" : dirname(f)}`);
const moved = ls(join(__dirname, "pages")).filter((f) => basename(f) === "View.tsx").map(dirname);
const fixtures = readdirSync(FIXTURES)
  .filter((f) => f.endsWith(".json"))
  .map((file) => ({ file, ...(JSON.parse(readFileSync(join(FIXTURES, file), "utf8")) as Fixture) }));
type Fixture = { page: string; path: string; props?: Record<string, unknown> };

describe("pages.ts", () => {
  it("knows every page outside /admin", () => {
    const all = [...addresses("(classic)"), ...addresses("(sky)")];
    const unknown = all
      .filter((a) => !a.startsWith("/admin") && a !== "/[...slug]")
      .filter((a) => pageLook(`/id${a.replace(/\[[^\]]+\]/g, "x")}`).name === "lost");
    expect(unknown).toEqual([]);
  });

  it("knows a page with and without its language, and what isn't a page", () => {
    expect(pageLook("/id/about")).toBe(pageLook("/about"));
    expect(pageLook("/id")).toBe(pageLook("/"));
    expect(pageLook("/id/briefings/x/khutbah").name).toBe(pageLook("/id/d/x/khutbah").name);
    expect(pageLook("/id/tidak-ada").name).toBe("lost");
  });

  it("leads one step up to a page that exists, and from a page inside a part never straight home", () => {
    const all = [...addresses("(classic)"), ...addresses("(sky)")].map((a) => a.replace(/\[[^\]]+\]/g, "x"));
    for (const { above } of all.map(pageLook)) if (above) expect(pageLook(above).name, above).not.toBe("lost");
    expect(pageLook("/doa/rezeki").above).toBe("/doa");
    const parts = ["/briefings", "/kitab", "/media/video"];
    const lone = all.map((a) => ({ a, look: pageLook(a) })).filter(({ a, look }) => look.marked && !look.above && !parts.includes(a));
    expect(lone.map(({ a }) => a)).toEqual([]);
  });
});

describe("a moved page", () => {
  it.each(moved)("%s has example data, so it can be looked at", (page) => {
    expect(fixtures.map((f) => f.page)).toContain(page);
  });

  it.each(moved)("%s keeps its css to itself", (page) => {
    const dir = join(__dirname, "pages", page);
    for (const file of readdirSync(dir).filter((f) => f.endsWith(".css"))) {
      const outside = postcss
        .parse(readFileSync(join(dir, file), "utf8"))
        .nodes.filter((n) => n.type !== "comment")
        .filter((n) => !(n.type === "atrule" && /^(keyframes|property|font-face)$/.test(n.name)))
        .map((n) => (n.type === "rule" ? n.selector : n.toString().slice(0, 60)))
        .filter((selector) => !/^:where\(\[data-halaman="[\w-]+"\]\)$/.test(selector));
      expect(outside, file).toEqual([]);
    }
  });

  it.each(moved)("%s writes a state of <html> as `&.state`, and takes no name of the frame's", (page) => {
    const dir = join(__dirname, "pages", page);
    const text = (end: RegExp) =>
      readdirSync(dir)
        .filter((f) => end.test(f) && !f.includes(".test."))
        .map((f) => readFileSync(join(dir, f), "utf8"))
        .join("\n");
    const css = text(/\.css$/);
    const states = [...text(/\.js$/).matchAll(/\b(?:html|akar|documentElement)\.classList\.\w+\("([\w-]+)"/g)];
    // The css stands inside :where([data-halaman]), so ".state .thing" would look for a state below <html>.
    for (const [, state] of states) expect(css).not.toMatch(new RegExp(`(^|[\\s,])\\.${state}(?![\\w-])`, "m"));
    expect(css).not.toMatch(/\.(akun|balik|ke-atas|kabar-kaca|pengumuman|tempel)(?![\w-])/);
  });

  describe.each(fixtures)("$file", ({ page, path, props = {} }) => {
    const html = async () => {
      const views: Record<string, ComponentType<Record<string, unknown>>> = await import(`./pages/${page}/View.tsx`);
      const View = Object.entries(views).find(([name]) => name.endsWith("View"))![1];
      return renderSky(<View {...props} />);
    };

    it("is a page that pages.ts knows, with css of that name", () => {
      const { name } = pageLook(path);
      if (!["lost", "failed"].includes(page)) expect(name).not.toBe("lost");
      const css = readdirSync(join(__dirname, "pages", page)).filter((f) => f.endsWith(".css"));
      for (const file of css)
        expect(readFileSync(join(__dirname, "pages", page, file), "utf8")).toContain(`[data-halaman="${name}"]`);
    });

    it("has one <h1>, whole texts, and its own words for what isn't there", async () => {
      const done = await html();
      expect(done.match(/<h1[ >]/g)).toHaveLength(1);
      expect(textOf(done)).not.toMatch(/undefined|NaN|\[object |\{\w+\}/);
    });

    it("gives every picture its words and its size, and every link one address", async () => {
      const done = await html();
      for (const [img] of done.matchAll(/<img [^>]*>/g)) expect(img).toMatch(/(?=.* alt=")(?=.* width=")(?=.* height=")/);
      for (const [, href] of done.matchAll(/ href="([^"]*)"/g)) expect(href).not.toMatch(/^\/id\/(id|en|atlas|belajar)(\/|$)|^$/);
      const ids = [...done.matchAll(/ id="([^"]*)"/g)].map(([, id]) => id);
      expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
    });

    it("marks Arabic as Arabic", async () => {
      const without = (await html()).replace(/<(\w+)[^>]* lang="ar"[^>]*>[\s\S]*?<\/\1>/g, "");
      // Letters only: the salawat, the star between two lines of a poem and a stray mark stand in Indonesian too.
      expect(textOf(without).match(/[\u0620-\u06D3]+/g)).toBeNull();
    });
  });
});

describe("public/langit", () => {
  const files = ls(join(WEB, "public/langit")).filter((f) => /\.\w+$/.test(f) && f !== "CREDITS.md");

  it("has every picture that styles, scripts and pages name", () => {
    const missing = ls(__dirname)
      .filter((f) => /\.(css|js|tsx?)$/.test(f) && !f.includes(".test."))
      .flatMap((f) => [...readFileSync(join(__dirname, f), "utf8").matchAll(/["'(`]\/langit\/([\w./-]+\.\w+)/g)])
      .map(([, name]) => name)
      .filter((name) => !existsSync(join(WEB, "public/langit", name)));
    expect(missing).toEqual([]);
  });

  it("has a line in CREDITS.md for each", () => {
    const credits = readFileSync(join(WEB, "public/langit/CREDITS.md"), "utf8");
    const known = [...credits.matchAll(/`([\w./*-]+\.\w+)`/g)].map(
      ([, name]) => new RegExp(`^${name.replaceAll(".", "\\.").replaceAll("*", ".*")}$`),
    );
    expect(files.filter((f) => !known.some((line) => line.test(f)))).toEqual([]);
  });
});
