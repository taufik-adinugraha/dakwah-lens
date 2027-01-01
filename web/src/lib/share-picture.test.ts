import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import en from "../../messages/en.json";
import id from "../../messages/id.json";

vi.mock("server-only", () => ({}));
const { drawable, drawPicture, titleSize } = await import("./share-picture");

describe("the picture under a shared link", () => {
  it("is a PNG of 1200 by 630, small enough for WhatsApp", async () => {
    const png = await drawPicture({ title: id.Landing.home_title, line: "Bahan dakwah, 24 Desember 2026" });
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
    expect(png.length).toBeLessThan(300_000);
  });

  it("draws the title large, and smaller when it is long or has a long word", () => {
    expect(titleSize("Pustaka Kitab")).toBe(168);
    expect(titleSize("Berpengetahuan")).toBeLessThan(168);
    const long = titleSize("Menjaga Tempat Anak-Anak Kita Belajar di Tengah Pekan yang Penuh Kabar tentang Sekolah dan Guru");
    expect(long).toBeGreaterThan(56);
    expect(long).toBeLessThan(110);
  });

  it("keeps to letters its font has", () => {
    expect(drawable("Doa Nabi ﷺ di Ta’if — “Raḥmah”")).toBe("Doa Nabi saw. di Ta’if — “Raḥmah”");
    expect(drawable("Allah ﷻ dan رحمة kita 🌙")).toBe("Allah Swt. dan kita");
  });
});

describe("every page a link can lead to", () => {
  const app = "src/app/[locale]/";
  const pages = readdirSync(app, { recursive: true, encoding: "utf8" })
    .filter((path) => path.endsWith("page.tsx"))
    // Without the route group: moving a page from one look to the other changes nothing here.
    .map((path) => ({ path: path.replace(/^\([a-z]+\)\//, ""), text: readFileSync(app + path, "utf8") }));

  it("brings a picture when it says anything to other sites", () => {
    const own = pages.filter(({ text }) => /openGraph:/.test(text));
    expect(own.length).toBeGreaterThan(15);
    expect(own.filter(({ text }) => !/openGraph: shared\(|images: \[/.test(text)).map(({ path }) => path)).toEqual([]);
    expect(readFileSync("src/lib/site-metadata.ts", "utf8")).toContain("openGraph: shared(");
  });

  it("describes itself in its own words", () => {
    const mains = ["about", "contact", "how-it-works", "privacy", "terms", "transparency", "radar", "radar/[platform]", "groups/[slug]"];
    for (const page of mains) {
      expect(pages.find(({ path }) => path === `${page}/page.tsx`)?.text, page).toContain("description: t(");
    }
    for (const messages of [id, en]) {
      expect(JSON.stringify(messages)).not.toMatch(/media intelligence/i);
      const lines = Object.entries(messages.Share).filter(([k]) => k.endsWith("_line")).map(([, v]) => v);
      expect(new Set(lines).size).toBe(lines.length);
      for (const line of [messages.App.description, ...lines]) expect(line.length, line).toBeLessThanOrEqual(165);
    }
  });
});
