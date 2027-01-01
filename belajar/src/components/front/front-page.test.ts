import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { NextIntlClientProvider } from "next-intl";
import { type ComponentProps, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/font/local", () => ({ default: () => ({ variable: "" }) }));

import en from "../../../messages/en.json";
import id from "../../../messages/id.json";
import skyEn from "../../sky/messages/en.json";
import skyId from "../../sky/messages/id.json";

import { SURAHS } from "@/lib/content";
import { kosakataAyah, kosakataIndex, kosakataPath } from "@/lib/kosakata";
import { LIBRARY } from "@/lib/library";
import { TEXT_SIZE_SCRIPT } from "@/lib/textSize";
import { quizAyah } from "@/lib/quiz-content";
import { headScript } from "@/sky/light";

import { frontData } from "./data";
import { FrontFrame } from "./FrontFrame";
import { FrontPage, type FrontPageProps } from "./FrontPage";

// The front page as the server sends it, that is also what a reader without scripts gets: everything the
// module offers can be reached from it, and nothing that is switched off shows.
const BELAJAR = fileURLToPath(new URL("../../../", import.meta.url));
const read = (rel: string) => readFileSync(join(BELAJAR, rel), "utf8");

type Locale = "id" | "en";
const MSG = {
  id: { ...id, Sky: skyId.Sky, App: { ...skyId.App, ...id.App }, Footer: { ...skyId.Footer, ...id.Footer } },
  en: { ...en, Sky: skyEn.Sky, App: { ...skyEn.App, ...en.App }, Footer: { ...skyEn.Footer, ...en.Footer } },
};
const dataOf = (locale: Locale) =>
  frontData({
    surah: SURAHS.find((s) => s.slug === "al-fatihah")!,
    quizOf: (n) => quizAyah("al-fatihah", n),
    index: kosakataIndex(),
    path: kosakataPath(),
    verse: kosakataAyah("2:255")!,
    concepts: LIBRARY.concepts,
    locale,
  });

function render(props: Partial<FrontPageProps> = {}, locale: Locale = "id"): string {
  const page = createElement(FrontPage, { data: dataOf(locale), coming: ["Al-Ikhlas", "Ayat Kursi"], vocabulary: true, waris: null, ...props });
  const frame: ComponentProps<typeof FrontFrame> = { now: Date.parse("2026-12-29T09:00:00Z"), children: page };
  const intl: ComponentProps<typeof NextIntlClientProvider> = { locale, messages: MSG[locale], timeZone: "Asia/Jakarta", children: createElement(FrontFrame, frame) };
  return renderToStaticMarkup(createElement(NextIntlClientProvider, intl));
}
const hrefs = (html: string) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/g)].map((m) => m[1].replaceAll("&amp;", "&"));
const words = (html: string) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/ ([,:])/g, "$1");

describe("the front page without a script", () => {
  const html = render();
  const links = new Set(hrefs(html));

  it("leads to everything Belajar offers", () => {
    for (const to of [
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => `/belajar/id/quran/al-fatihah/${n}`),
      "/belajar/id/quran",
      "/belajar/id/quran/pengantar",
      "/belajar/id/konsep",
      ...LIBRARY.concepts.map((c) => `/belajar/id/konsep/${c.id}`),
      "/belajar/id/kosakata/bertahap/0/1",
      "/belajar/id/kosakata?hal=1",
      "/belajar/id/kredit",
      "https://www.youtube.com/shorts/69AP9M8Kxd0",
    ])
      expect(links, to).toContain(to);
  });

  it("leads to the main site: its home page, its parts, its foot, and the bridge that is counted", () => {
    for (const to of ["/", "/atlas/", "/media/video", "/briefings", "/kitab", "/dashboard", "/about", "/privacy", "/terms"]) {
      expect([...links].some((l) => l === to || l === `/id${to === "/" ? "" : to}`), to).toBe(true);
    }
    expect(html).toMatch(/data-main-site="hub"[^>]*><a[^>]*href="[^"]*utm_[^"]*"/);
    expect(html).toMatch(/<a[^>]*data-brand=""/);
  });

  it("keeps share, the text size and the label every page carries", () => {
    for (const mark of ["data-share-toggle", "data-share-panel", "data-share-whatsapp", "data-share-copy", "data-share-status"]) expect(html).toContain(`${mark}=""`);
    for (const size of ["normal", "besar", "sangat-besar"]) expect(html).toContain(`data-size="${size}"`);
    expect(words(html)).toContain(id.Footer.disclaimer);
  });

  it("says the numbers of the graph in words, and names what is coming next", () => {
    expect(words(html)).toContain("100 kata: 57,5%");
    expect(words(html)).toMatch(/Segera hadir: Al-Ikhlas, Ayat Kursi/);
  });

  it("has a part on the page for each of the three things, and no id twice", () => {
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.filter((v, i) => ids.indexOf(v) !== i)).toEqual([]);
    for (const part of ["fatihah", "tata", "kosakata"]) {
      expect(links).toContain(`#${part}`);
      expect(ids).toContain(part);
    }
  });
});

describe("the switches (lib/features.ts)", () => {
  it("shows Ilmu Waris only while it is on, with its own label", () => {
    expect(render()).not.toMatch(/waris/i);
    const on = render({ waris: { href: "/waris", title: "Ilmu Waris", chip: "Dibantu AI" } });
    expect(hrefs(on)).toContain("/belajar/id/waris");
    expect(words(on)).toContain("Ilmu Waris Dibantu AI");
  });

  it("begins with the first cards of the course, never one word of the dictionary, and shows no vocabulary at all while that is hidden", () => {
    const list = hrefs(render());
    expect(list.filter((h) => /kosakata\/bertahap\/[0-9]+\/[0-9]+$/.test(h)).length).toBeGreaterThan(0);
    expect(list.filter((h) => h.includes("kosakata/kata/"))).toEqual([]);
    const none = render({ vocabulary: false }, "en");
    expect(hrefs(none).filter((h) => h.includes("kosakata"))).toEqual([]);
    expect(none).not.toContain('id="kosakata"');
    // The video stays, though its place was in that part.
    expect(none).toContain("data-hub-video");
  });
});

describe("before the first paint", () => {
  it("the page's light and the reader's text size are both set, by the layout's one script", () => {
    expect(read("src/app/(front)/[locale]/layout.tsx")).toContain("headScript() + TEXT_SIZE_SCRIPT");
    const html = { dataset: {} as Record<string, string>, classList: { add: () => {} } };
    const document = { documentElement: html, createElement: () => ({}), head: { appendChild: () => {} } };
    const run = new Function("document", "location", "localStorage", "setTimeout", headScript() + TEXT_SIZE_SCRIPT);
    run(document, { search: "?cahaya=malam" }, { getItem: (k: string) => (k === "khutbah-ukuran" ? "2" : null) }, () => {});
    expect(html.dataset).toEqual({ cahaya: "malam", textSize: "besar" });
  });
});

describe("the lessons stay light", () => {
  it("the sky behind them comes after the lesson, nothing of the front page is in it, and the texts of both stay on the server", () => {
    const code = (f: string) => read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const layout = code("src/app/[locale]/layout.tsx");
    expect(layout).not.toMatch(/components\/front/);
    expect(layout).toMatch(/NOT_FOR_LESSONS[^\n]*"Front", "Sky"/);
    // What the browser gets of the frame: the engine only by a dynamic import, asked for after the page is there.
    const dir = "src/components/frame";
    const frame = readdirSync(join(BELAJAR, dir)).filter((f) => /\.tsx?$/.test(f) && !f.includes(".test."));
    expect(frame.length).toBeGreaterThan(6);
    for (const f of [...frame.map((n) => `${dir}/${n}`), "src/app/[locale]/layout.tsx"]) {
      expect(code(f), f).not.toMatch(/from "(@\/sky\/engine|@\/components\/front|\.\/frame")/);
      expect(code(f), f).not.toMatch(/from "@\/sky\/(?!chrome\/(BackToTop|Footer|Marks)"|SkyLink"|light"|lib\/step-back")/);
    }
    expect(code(`${dir}/FrameScript.tsx`)).toMatch(/useEffect\(\(\) => \{[\s\S]*void import\("\.\/frame"\)/);
    expect(readdirSync(join(BELAJAR, dir)).filter((f) => f.endsWith(".js"))).toEqual(["frame.js"]);
    // The drawings of the front page (its graphs, its jar) are not in the styles of a lesson.
    const globals = read("src/app/globals.css");
    expect(globals).not.toMatch(/@import "[^"]*(front\.css|grafik\.css)/);
    // A link to the front page may not fetch its styles and fonts beforehand.
    expect(read("src/app/[locale]/not-found.tsx")).toMatch(/href=\{hubHref\(\)\}\s+prefetch=\{false\}/);
    expect(read("src/components/frame/BackArrow.tsx")).toContain("prefetch={up === hubHref() ? false : undefined}");
    expect(read("src/components/frame/SiteHeader.tsx")).toContain('import { SkyLink } from "@/sky/SkyLink";'); // a plain <a>
    const front = read("src/app/(front)/[locale]/layout.tsx");
    expect(front).not.toMatch(/globals\.css|\.\.\/fonts/);
  });

  it("has the same texts in both languages", () => {
    expect(Object.keys(en.Front).sort()).toEqual(Object.keys(id.Front).sort());
  });
});
