import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { ACTIVITY_FROM } from "@/lib/activity";
import { DONATIONS_OPEN } from "@/lib/donations";
import { SOCIAL_ACCOUNTS } from "@/lib/social-accounts";
import { routeFile } from "@/test/route-file";

import { renderSky, textOf } from "../test/render";
import type { Visitor } from "./Account";
import { Footer } from "./Footer";
import { Frame } from "./Frame";
import { Header } from "./Header";

vi.mock("@/app/auth-actions", () => ({ signOutAction: async () => {} }));

const hrefs = (html: string) => [...html.matchAll(/<a [^>]*?href="([^"]*)"/g)].map(([, href]) => href);
const nav = (html: string) => /<nav[\s\S]*?<\/nav>/.exec(html)![0];

describe("the foot", () => {
  const html = renderSky(<Footer now={ACTIVITY_FROM - 1} />);

  it("has its eight links, in this order, each to a page that exists", () => {
    const links = ["about", "how-it-works", "transparency", "contact", "discussions", "login", "privacy", "terms"];
    expect(hrefs(nav(html))).toEqual(links.map((page) => `/id/${page}`));
    for (const page of links) expect(existsSync(routeFile(`${page}/page.tsx`)), page).toBe(true);
  });

  it("names every link in words, not only in the drawing", () => {
    const words = [...nav(html).matchAll(/<a [\s\S]*?<\/a>/g)].map(([a]) => textOf(a));
    expect(words.slice(0, 6)).toEqual(["Tentang Kami", "Cara Kerja", "Transparansi", "Kontak", "Diskusi", "Masuk"]);
    expect(words[7]).toBe("Ketentuan");
  });

  it("leads somebody who is signed in to their account instead of the login page, with the same drawing", () => {
    const own = renderSky(<Footer now={0} signedIn />);
    expect(hrefs(nav(own)).filter((href) => /login|dashboard/.test(href))).toEqual(["/id/dashboard"]);
    expect(textOf(nav(own))).toContain("Akun");
    expect(textOf(nav(own))).not.toContain("Masuk");
    expect(own.match(/data-j="\d+"/g)).toEqual(html.match(/data-j="\d+"/g));
  });

  it("announces the change of the privacy page beside its link until that day", () => {
    expect(textOf(html)).toContain("Privasi berubah mulai 9 Januari");
    expect(textOf(renderSky(<Footer now={ACTIVITY_FROM} />))).not.toContain("berubah mulai");
  });

  it("leads to our own accounts, by name", () => {
    for (const { name, url } of SOCIAL_ACCOUNTS) {
      const link = [...html.matchAll(/<a [^>]*>/g)].map(([a]) => a).find((a) => a.includes(`href="${url}"`));
      expect(link, name).toMatch(new RegExp(`aria-label="[^"]*${name}`));
      expect(link).toContain('rel="noopener noreferrer"');
    }
  });

  it("asks for a donation only when there is an account to give to", () => {
    expect(hrefs(html).includes("/id#donate")).toBe(DONATIONS_OPEN);
  });
});

describe("the header", () => {
  it("leads to the five parts, the search and the progress", () => {
    const html = renderSky(<Header visitor={null} />);
    expect(hrefs(nav(html))).toEqual(["/atlas/", "/id/media/video", "/id/briefings", "/belajar/id", "/id/kitab"]);
    expect(hrefs(html)).toEqual(expect.arrayContaining(["/id", "/id/kitab#cari", "/id/dashboard"]));
    expect(html).not.toContain("/admin");
  });

  it.each([
    ["user", []],
    ["admin", ["/id/admin/users", "/id/admin/rooms"]],
    ["superadmin", ["/id/admin/users", "/id/admin/rooms", "/id/admin/system"]],
  ])("shows a signed-in %s what belongs to them", (role, admin) => {
    const visitor: Visitor = { email: "siti@example.id", name: null, role };
    const html = renderSky(<Header visitor={visitor} />);
    expect(hrefs(html).filter((href) => href.includes("/admin"))).toEqual(admin);
    expect(hrefs(html)).toEqual(expect.arrayContaining(["/id/dashboard", "/id/saved"]));
    expect(textOf(html)).toContain("siti");
  });
});

describe("the frame", () => {
  const frame = (more = {}) =>
    renderSky(
      <Frame visitor={null} notice={null} flash={null} deploy={null} now={ACTIVITY_FROM} {...more}>
        <h1>Isi</h1>
      </Frame>,
    );

  it("starts with the way to the content, and holds one <main>", () => {
    const html = frame();
    expect(html).toMatch(/^(<link [^>]*>)*<div id="panggung"[^>]*><\/div><a class="lompat" href="#isi">/);
    expect(html.match(/<main /g)).toHaveLength(1);
    expect(html).toContain('<main id="isi" tabindex="-1"><h1>Isi</h1></main>');
  });

  it("shows the notice an admin has switched on, before the page", () => {
    const html = frame({ notice: { message: "Ada perubahan", severity: "warning", aboutTerms: true } });
    expect(html.indexOf("Ada perubahan")).toBeLessThan(html.indexOf("<main"));
    expect(html).toMatch(/Ada perubahan <a href="\/id\/terms">/);
  });
});

it("every picture of the frame is there", () => {
  const html = renderSky(<Header visitor={null} />) + renderSky(<Footer now={0} />);
  const pictures = [...html.matchAll(/ src="(\/[^"]+)"/g)].map(([, src]) => src);
  expect(pictures.length).toBeGreaterThan(1);
  for (const src of pictures) expect(existsSync(join(__dirname, "../../../public", src)), src).toBe(true);
});
