import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { NextIntlClientProvider } from "next-intl";
import { type ComponentProps, createElement, type FunctionComponent, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { FrontFrame } from "@/components/front/FrontFrame";
import { above } from "@/lib/above";
import { conceptIndexHref, creditsHref } from "@/lib/routes";
import { TEXT_SIZES } from "@/lib/textSize";

import en from "../../../messages/en.json";
import id from "../../../messages/id.json";
import warisEn from "../../../messages/waris/en.json";
import warisId from "../../../messages/waris/id.json";
import skyEn from "../../sky/messages/en.json";
import skyId from "../../sky/messages/id.json";

import { PageHead } from "./PageHead";
import { SiteFrame } from "./SiteFrame";

// WHAT STANDS AROUND EVERY PAGE (owner 2026-12-30: "same top, bottom bar and buttons everywhere"): the website's
// own header, bottom bar and foot, so that nobody who goes from the front page into a lesson thinks they have
// left the site. What the old header's Menu led to (Halaman Belajar, Konsep, Sumber & lisensi, the main site, the
// size of the letters) is on every page, with nothing to open first. Rendered here as the server draws it, in both
// locales; what a browser does with it is checked in CI (scripts/ci/screenshots.mjs frameShots).

type Locale = "id" | "en";
const MSG = {
  id: { ...id, Track: warisId.Track, Sky: skyId.Sky, App: { ...skyId.App, ...id.App }, Footer: { ...skyId.Footer, ...id.Footer } },
  en: { ...en, Track: warisEn.Track, Sky: skyEn.Sky, App: { ...skyEn.App, ...en.App }, Footer: { ...skyEn.Footer, ...en.Footer } },
};
/** The page the frame is drawn on, for the mocks below. */
const at = vi.hoisted(() => ({ locale: "id" as "id" | "en", pathname: "/" }));
beforeEach(() => Object.assign(at, { locale: "id", pathname: "/" }));

vi.mock("next/navigation", async (original) => ({ ...(await original<object>()), usePathname: () => `/${at.locale}${at.pathname}` }));
vi.mock("@/i18n/navigation", () => ({
  usePathname: () => at.pathname,
  useRouter: () => ({ back() {} }),
  Link: ({ href, children, prefetch, ...rest }: { href: unknown; children?: ReactNode; prefetch?: boolean }) =>
    createElement("a", { ...rest, "data-prefetch": prefetch, href: `/belajar/${at.locale}${href === "/" ? "" : String(href)}` }, children),
}));

const BELAJAR = fileURLToPath(new URL("../../../", import.meta.url));
const read = (rel: string) => readFileSync(join(BELAJAR, rel), "utf8");
/** The main site's file: the repo is complete in CI's check, not in the image build. */
const web = (rel: string) => (existsSync(join(BELAJAR, "../web", rel)) ? readFileSync(join(BELAJAR, "../web", rel), "utf8") : null);

const now = Date.parse("2026-12-30T09:00:00Z");
const page = createElement("p", { id: "isi-halaman" }, "…");
const framed = (Frame: typeof SiteFrame | typeof FrontFrame) => createElement(Frame, { now } as ComponentProps<typeof SiteFrame>, page);
function render(locale: Locale, pathname: string, frame: ReactNode = framed(SiteFrame)): string {
  Object.assign(at, { locale, pathname });
  const props: ComponentProps<typeof NextIntlClientProvider> = { locale, messages: MSG[locale], timeZone: "Asia/Jakarta", children: frame };
  return renderToStaticMarkup(createElement(NextIntlClientProvider, props));
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const decode = (s: string) => s.replace(/&(#\d+|[a-z]+);/gi, (all, e: string) => (e[0] === "#" ? String.fromCodePoint(Number(e.slice(1))) : (ENTITIES[e] ?? all)));
const attrs = (tag: string): Record<string, string> => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map(([, k, v]) => [k, decode(v)]));
const text = (html: string) => decode(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const links = (html: string) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)].map((m) => ({ a: attrs(m[1]), text: text(m[2]) }));
const part = (html: string, re: RegExp) => {
  const m = re.exec(html);
  expect(m, String(re)).toBeTruthy();
  return m![0];
};
const headerOf = (html: string) => part(html, /<header class="atas"[\s\S]*?<\/header>/);
const endOf = (html: string) => part(html, /<section[^>]*data-page-end=""[\s\S]*?<\/section>/);

describe("the header", () => {
  it("is the front page's, word for word: emblem, the five parts, search and progress; only the arrow and the mark differ", () => {
    for (const locale of ["id", "en"] as const) {
      const same = (html: string) => headerOf(html).replace(/<a [^>]*class="balik"[\s\S]*?<\/a>/, "").replace(/ aria-current="[^"]*"/, "");
      expect(same(render(locale, "/quran/al-fatihah/1"))).toBe(same(render(locale, "/", framed(FrontFrame))));
    }
  });

  it("leads home, to the parts in the site's order, and marks Belajar, whose name leads to its front page", () => {
    for (const locale of ["id", "en"] as const) {
      const all = links(headerOf(render(locale, "/konsep")));
      const [, home, ...rest] = all;
      const main = (path: string) => `/${locale}${path}`;
      expect("data-brand" in home.a && home.a.href).toBe(main(""));
      // the emblem alone, and it carries the name for whoever listens
      expect(home.text).toBe("");
      expect(headerOf(render(locale, "/konsep"))).toMatch(/<img [^>]*emblem-kecil\.webp[^>]*alt="Dakwah-Lens"|<img [^>]*alt="Dakwah-Lens"[^>]*emblem-kecil\.webp/);
      expect(rest.map((l) => l.a.href)).toEqual(["/atlas/", main("/media/video"), main("/briefings"), `/belajar/${locale}`, main("/kitab"), main("/cari"), main("/dashboard")]);
      expect(all.filter((l) => l.a["aria-current"]).map((l) => [l.a.href, l.a["aria-current"]])).toEqual([[`/belajar/${locale}`, "true"]]);
      expect(links(headerOf(render(locale, "/", framed(FrontFrame)))).find((l) => l.a["aria-current"])?.a["aria-current"]).toBe("page");
    }
    const parts = web("src/sky/chrome/Parts.tsx");
    if (parts) expect([...parts.matchAll(/^\s+\["(\w+)", /gm)].map((m) => m[1])).toEqual([...read("src/components/frame/SiteHeader.tsx").matchAll(/^\s+\["(\w+)", /gm)].map((m) => m[1]));
  });

  it("has a way back first: to the page above for somebody who came from elsewhere, never fetched before the click when it is the front page", () => {
    for (const path of ["/quran", "/quran/al-fatihah/3", "/konsep/idhafah", "/kredit"]) {
      const back = links(headerOf(render("id", path)))[0];
      expect(back.a).toMatchObject({ class: "balik", "aria-label": MSG.id.App.back, href: `/belajar/id${above(path) === "/" ? "" : above(path)}` });
      expect(back.a["data-prefetch"], path).toBe(above(path) === "/" ? "false" : undefined);
    }
  });

  it("has no button and nothing folded away (the letters' size stands at the head of the page)", () => {
    expect(headerOf(render("id", "/konsep"))).not.toMatch(/<button|<details| hidden=|aria-expanded/);
  });

  it("a skip link is the first thing the keyboard meets, and leads to the content", () => {
    const html = render("id", "/konsep");
    expect(links(html)[0].a.href).toBe("#isi");
    expect(html).toMatch(/<main id="isi" tabindex="-1">.*isi-halaman/);
    expect(html.match(/<main\b/g)).toHaveLength(1);
  });
});

describe("the end of every page", () => {
  it("has the mandatory label, in the open, and the doors of the old Menu", () => {
    const want = {
      id: ["Konsep tata bahasa", "Sumber & lisensi"],
      en: ["Grammar concepts", "Sources & licences"],
    };
    for (const locale of ["id", "en"] as const) {
      for (const path of ["/konsep", "/quran/al-fatihah/1", "/kosakata/bertahap/0/1"]) {
        const end = endOf(render(locale, path));
        expect(text(end)).toContain(MSG[locale].Footer.disclaimer);
        expect(end).not.toMatch(/<details| hidden=|sr-only/);
        const [concepts, credits, main] = links(end);
        expect([concepts.text, credits.text]).toEqual(want[locale]);
        expect([concepts.a.href, credits.a.href]).toEqual([`/belajar/${locale}${conceptIndexHref()}`, `/belajar/${locale}${creditsHref()}`]);
        // The bridge to the main site is counted (lib/mainSite.ts).
        expect(main.a["data-main-site"]).toBe("footer");
        expect(main.a.href).toMatch(new RegExp(`^https://dakwah-lens\\.id/${locale}\\?utm_source=belajar&.*utm_campaign=footer$`));
        expect(main.text).toBe(MSG[locale].Front.bridge);
      }
    }
    // Ilmu Waris has a label of its own.
    expect(text(endOf(render("id", "/waris")))).not.toContain(id.Footer.disclaimer);
  });

  it("stands above the site's own foot, on every page: the layout draws the frame for whatever is in it", () => {
    const html = render("id", "/konsep");
    expect(html.indexOf("data-page-end")).toBeGreaterThan(html.indexOf("</main>"));
    expect(html.indexOf("data-page-end")).toBeLessThan(html.indexOf('class="kaki-lapang"'));
    const layout = read("src/app/[locale]/layout.tsx");
    expect(layout).toMatch(/\n\s+<SiteFrame now=\{[^}]+\}>\{children\}<\/SiteFrame>/);
    expect(read("src/components/frame/SiteFrame.tsx")).toMatch(/\n\s+<PageEnd \/>/);
  });
});

describe('"A A"', () => {
  it("stands at the head of a page: two buttons with names, one choice with the reading pages", () => {
    for (const locale of ["id", "en"] as const) {
      const head = render(locale, "/konsep", createElement(PageHead as FunctionComponent<{ title: string }>, { title: "Judul" }));
      const buttons = [...head.matchAll(/<button\b([^>]*)>/g)].map((m) => attrs(m[1]));
      expect(buttons.map((b) => b["aria-label"])).toEqual([MSG[locale].Settings.smaller, MSG[locale].Settings.larger]);
      expect(buttons.map((b) => b["aria-disabled"])).toEqual(["true", "false"]);
      expect(head).toContain(`role="group" aria-label="${MSG[locale].Settings.group_label}"`);
      expect(head.match(/<h1\b/g)).toHaveLength(1);
    }
    expect(TEXT_SIZES).toEqual(["normal", "besar", "sangat-besar"]);
    // The three by name stay in the lesson's Pengaturan.
    expect(read("src/components/lesson/LessonStage.tsx")).toContain("<TextSizeOptions />");
  });

  it("is on every page that is read", () => {
    const dir = join(BELAJAR, "src/app/[locale]");
    const pages = (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith("page.tsx") && !f.startsWith("[...rest]"));
    expect(pages.length).toBeGreaterThan(12);
    // A page's own head, or that of the component it draws.
    const heads = /<PageHead\b|<LetterSize \/>/;
    const drawn: Record<string, string> = {
      "konsep/[id]/page.tsx": "src/components/library/ConceptCard.tsx",
      "kosakata/bertahap/[level]/[batch]/page.tsx": "src/components/kosakata/BatchLearn.tsx",
      "kosakata/bertahap/[level]/[batch]/tes/page.tsx": "src/components/kosakata/PathTest.tsx",
      "kosakata/bertahap/[level]/tes/page.tsx": "src/components/kosakata/PathTest.tsx",
    };
    for (const f of pages) expect(read(`src/app/[locale]/${f}`) + (drawn[f] ? read(drawn[f]) : ""), f).toMatch(heads);
  });
});

describe("the lower edge of the screen", () => {
  it("belongs to one thing at a time: the bar of a lesson, a card or a test, else the site's bottom bar", () => {
    for (const f of ["src/components/lesson/LessonStage.tsx", "src/components/kosakata/NextBarPage.tsx"]) expect(read(f), f).toContain('data-lower-edge=""');
    const css = read("src/app/frame.css");
    expect(css).toMatch(/@media \(max-width: 899px\) \{\s*html:has\(\[data-lower-edge\]\) \.atas \.bagian \{\s*display: none;/);
    // The way out, the header itself, never goes with it.
    expect(css).not.toMatch(/\[data-lower-edge\]\)[^{]*\.atas \{\s*display: none/);
  });
});

describe("the sheet one reads on", () => {
  it("has the ground and the inks of the site's reading pages, in every light", () => {
    const theirs = web("src/sky/reading/baca.css");
    if (!theirs) return;
    const mine = read("src/app/frame.css");
    const names = ["--lembar", "--b-tinta", "--b-redup", "--b-garis", "--jj"];
    const block = (css: string, head: RegExp) => {
      const at = css.search(head);
      expect(at, String(head)).toBeGreaterThan(-1);
      return css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at)).replace(/\s+/g, " ");
    };
    const values = (b: string) => Object.fromEntries(names.map((n) => [n, new RegExp(`${n}: ([^;]+);`).exec(b)?.[1].trim()]));
    const pairs: [RegExp, RegExp][] = [[/:root \{\s*--lembar/, /&\[data-baca\] \{\s*--fs/]];
    for (const l of ["pagi", "sore", "malam"]) pairs.push([new RegExp(`\\[data-cahaya="${l}"\\] \\{\\s*--lembar`), new RegExp(`&\\[data-baca\\]\\[data-cahaya="${l}"\\] \\{`)]);
    for (const [m, t] of pairs) {
      const [a, b] = [values(block(mine, m)), values(block(theirs, t))];
      expect(Object.values(b).every(Boolean)).toBe(true);
      expect(a).toEqual(b);
    }
  });
});

describe("the texts", () => {
  it("are there in both languages, and none of the old Menu is sent any more", () => {
    for (const ns of ["App", "Footer", "Settings"] as const) expect(Object.keys(en[ns]).sort()).toEqual(Object.keys(id[ns]).sort());
    expect(Object.keys(id.App)).not.toEqual(expect.arrayContaining(["menu"]));
    expect(id.App.nav_concepts).toBe("Konsep tata bahasa");
  });
});

describe("CI (it cannot be run on a laptop)", () => {
  it("drives the frame by the markers the components carry", () => {
    const shots = read("scripts/ci/screenshots.mjs");
    const src = ["SiteHeader", "PageEnd", "LetterSize", "PageHead", "SiteFrame"].map((f) => read(`src/components/frame/${f}.tsx`)).join("\n");
    for (const marker of ["data-brand", "data-page-end", "data-letter-size", "data-letter-size-larger", "data-letter-size-smaller", "data-page-head"]) {
      expect(src, marker).toMatch(new RegExp(`\\b${marker}=`));
      expect(shots, marker).toContain(`[${marker}]`);
    }
    expect(shots).toContain("async function frameShots(");
    expect(shots).toContain("await frameShots(page, vp);");
    // A real press and real keys: the letters grow, stay grown on the next page, and the way back goes back.
    expect(shots).toContain('fail("the larger letters are gone on the next page")');
    expect(shots).toContain('fail("the arrow did not go back to the page before")');
  });
});
