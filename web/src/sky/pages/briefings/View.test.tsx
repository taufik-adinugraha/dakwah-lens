import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";

import type { MaterialsProps } from "./data";
import { drawingsFor } from "./pictures";
import { BriefingsView } from "./View";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));

const fixture = (name: string) =>
  (
    JSON.parse(readFileSync(join(process.cwd(), `scripts/sky-preview/fixtures/${name}.json`), "utf8")) as {
      props: MaterialsProps;
    }
  ).props;
const props = fixture("briefings");
const page = (more: Partial<MaterialsProps> = {}) => renderSky(<BriefingsView {...props} {...more} />);
const plain = (s: string) => s.replace(/\s+/g, " ").trim();
const t = messages.Briefing;

describe("Bahan Dakwah", () => {
  it("has every piece of every theme as a link with its title, before a script runs", () => {
    const html = page();
    const text = textOf(html);
    for (const theme of props.themes) {
      expect(html).toContain(`href="/id${theme.href}"`);
      for (const piece of theme.pieces) {
        expect(html).toContain(`href="/id${piece.href}"`);
        if (piece.title) expect(text).toContain(plain(piece.title));
      }
    }
  });

  it("leads to the chapters of the briefing, to every article, theme and collection", () => {
    const html = page();
    for (const id of ["ringkasan", "angka", "tema", "poin", "dalil"])
      expect(html).toContain(`href="/id${props.themes[0].href}#${id}"`);
    for (const a of [...props.fiqh!.articles, ...props.tafsir!.articles]) expect(html).toContain(`href="/id${a.href}"`);
    for (const o of props.others) expect(html).toContain(`href="/id${o.href}"`);
    for (const to of ["/radar", "/khutbah-kultum", "/flyers/public"]) expect(html).toContain(`href="/id${to}"`);
  });

  it("says what the light, the ring and the bars show also in words", () => {
    const text = textOf(page());
    expect(text).toContain("Positif 25,7%, Netral 35,4%, Negatif 38,9%");
    expect(text).toContain("175 unggahan dan berita pekan ini");
    expect(text).toContain("Paling ramai: Perayaan Natal 2026.");
    expect(text).toContain(messages.KhutbahKultum.disclaimer);
  });

  it("doesn't call an old edition this week's", () => {
    expect(textOf(page())).toContain(t.page_title);
    const old = textOf(page({ thisWeek: false }));
    expect(old).toContain(t.hub_title_newest);
  });

  it("stands with pieces, numbers and tracks missing", () => {
    const text = textOf(renderSky(<BriefingsView {...fixture("briefings.few")} />));
    expect(text).toContain("Isra Mikraj");
    expect(text).not.toContain(t.hub_tafsir);
    expect(text).toContain("Artikel 1");
    const [only] = props.themes;
    const bare = page({ themes: [{ ...only, pieces: [], posts: null, tone: null, threads: null }] });
    expect(bare).toContain(`href="/id${only.href}"`);
    expect(bare).not.toContain('class="jenis"');
  });

  it("without an edition says so, and still shows the last briefing of each theme", () => {
    const empty = fixture("briefings.empty");
    const html = renderSky(<BriefingsView {...empty} />);
    expect(textOf(html)).toContain(`${empty.listedDays} hari`);
    expect(empty.others).toHaveLength(14);
    for (const o of empty.others) expect(html).toContain(`href="/id${o.href}"`);
  });
});

describe("drawingsFor", () => {
  it("draws each article once, by what it is about", () => {
    const drawings = drawingsFor(props.fiqh!.articles.map((a) => [a.name, a.title, a.question]));
    expect(new Set(drawings).size).toBe(drawings.length);
    expect(drawings).toEqual(props.fiqh!.articles.map((a) => a.drawing));
  });
});
