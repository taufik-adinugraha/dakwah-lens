import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import { shownNote } from "@/sky/reading/labels";
import { sourceForEye } from "@/sky/source-name";
import { messages, renderSky, textOf } from "@/sky/test/render";

import type { BriefingProps, WaitingProps } from "./data";
import { numbersData } from "./Numbers";
import { BriefingView } from "./View";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));

const fixture = <T = BriefingProps,>(name: string) =>
  (JSON.parse(readFileSync(join(process.cwd(), `scripts/sky-preview/fixtures/${name}.json`), "utf8")) as { props: T })
    .props;
const props = fixture("briefing");
const page = (more: Partial<BriefingProps> = {}) => renderSky(<BriefingView {...props} {...more} />);
const t = messages.Briefing;
/** The words of a text without its marks. */
const words = (text: string) => text.replace(/[*_>]/g, "").match(/[\p{L}\d]{2,}/gu) ?? [];

describe("one briefing", () => {
  it("draws a bold word as a title only where every point opens with one", () => {
    const list = (words: string) => page({ chapters: { ...props.chapters, points: { list: words } } });
    expect(list("- **Satu.** Kalimat.\n- **Dua.** Kalimat.")).toContain("daftar-poin berjudul");
    expect(list("- **Satu.** Kalimat.\n- Kalimat yang **menyebut** satu kata.")).not.toContain("berjudul");
  });

  it("shows every word of its chapters before a script runs", () => {
    const { summary, numbers, themes, points, daleel } = props.chapters;
    const html = page();
    const text = textOf(html);
    const all = [
      summary,
      numbers,
      ...themes!.themes.flatMap((theme) => [theme.title, theme.text]),
      ...("points" in points! ? points.points.flatMap((p) => [p.problem, p.action]) : [points!.list]),
      ...daleel!.evidence.flatMap((e) => [sourceForEye(e.source, "id"), e.arabic, e.quote, e.note]),
      shownNote(daleel!.rest!),
    ].join("\n");
    expect(words(all).filter((word) => !text.includes(word))).toEqual([]);
  });

  it("leads to its chapters, and every address in the page exists", () => {
    const html = page();
    const jumps = [...html.matchAll(/href="#([^"]+)"/g)].map((m) => m[1]);
    expect(jumps.slice(0, 6)).toEqual(["ringkasan", "angka", "tema", "poin", "dalil", "bahan"]);
    for (const id of jumps) expect(html, id).toContain(`id="${id}"`);
  });

  it("leads to every material, the passages in Kitab, the news, the discussion and the other briefings", () => {
    const html = page();
    for (const piece of props.pieces) expect(html).toContain(`href="/id${piece.href}"`);
    for (const peer of props.others.peers) expect(html).toContain(`href="/id${peer.href}"`);
    expect(html).toContain(`href="/id${props.others.previous!.href}"`);
    expect(html).toContain(`href="/id${props.posts}"`);
    expect(html).toContain(`href="/id/m/${props.briefing}"`);
    for (const ref of props.references)
      expect(html).toContain(`href="/id/kitab?q=${encodeURIComponent(ref.source).replace(/'/g, "&#x27;")}"`);
    for (const flyer of props.flyers) expect(html).toContain(`href="${flyer.full.replace(/&/g, "&amp;")}"`);
  });

  it("has every number of the graphs in words, and the pile of the rest last", () => {
    const text = textOf(page());
    for (const n of ["175", "38,9%", "35,4%", "25,7%", "biasanya 40,3%", "138 berita dari Media massa"])
      expect(text).toContain(n);
    for (const week of props.weeks) expect(text).toContain(String(week.posts));
    // Without a bar: next to the topics it looked like the largest one.
    expect(text.indexOf(t.b_topic_rest.replace("{count}", "16"))).toBeGreaterThan(text.indexOf("Teknologi dan Digital"));
    expect(numbersData(props)).toMatchObject({ topics: [4, 2, 2, 2, 1], usual: 40.3 });
  });

  it("says once that AI helped and that it is no fatwa, with the rest of its own words or in ours", () => {
    const own = props.chapters.daleel!;
    expect(own.rest).toContain("AI-assisted, bukan fatwa otoritatif. Tanggung jawab keagamaan");
    expect(textOf(page()).match(/\bAI\b/g)).toHaveLength(1);
    expect(textOf(page())).toContain("Dibantu AI, bukan fatwa. Tanggung jawab keagamaan");
    const without = page({ chapters: { ...props.chapters, daleel: { ...own, rest: null } } });
    expect(textOf(without)).toContain(messages.Reading.ai);
  });

  it("doesn't pass off an old one as this week's", () => {
    const old = fixture("briefing.older");
    const html = renderSky(<BriefingView {...old} />);
    expect(textOf(html)).toContain("Bahan ini dibuat Kamis, 24 Desember 2026.");
    expect(html).not.toContain("?tema=");
    expect(textOf(page())).not.toContain("Bahan ini dibuat");
  });

  it("stands for the weekly fiqh and tafsir: articles in a list, no graphs", () => {
    for (const name of ["briefing.fiqh", "briefing.tafsir"]) {
      const html = renderSky(<BriefingView {...fixture(name)} />);
      expect(html, name).not.toContain('id="angka"');
      expect(html.match(/class="artikel-b"/g), name).toHaveLength(1);
      for (const piece of fixture(name).pieces) expect(html).toContain(`href="/id${piece.href}"`);
    }
  });

  it("stands with nothing but a text", () => {
    const html = page({
      chapters: {
        summary: null,
        numbers: null,
        themes: null,
        points: null,
        daleel: null,
        materials: null,
        others: [{ title: "Latar", text: "Cerita." }],
      },
      numbers: null,
      weeks: [],
      posts: null,
      references: [],
      pieces: [],
      flyers: [],
      poster: null,
      others: { ...props.others, peers: [], previous: null },
    });
    expect(textOf(html)).toContain("Cerita.");
    expect(html).not.toMatch(/id="(?:angka|tema|poin|dalil|bahan|flyer|lihat)"/);
  });

  it("has a word for a theme that was never chosen", () => {
    const text = textOf(renderSky(<BriefingView {...fixture<WaitingProps>("briefing.waiting")} />));
    expect(text).toContain("Tema Lingkungan & Bencana belum punya briefing");
  });
});

it("names a passage shortly, with the Arabic title of its chapter inside", () => {
  const [ref] = props.references;
  const sources = props.references.map((r) => r.source).filter((s) => /\p{Script=Arabic}/u.test(s));
  const html = page({ references: [...props.references, { ...ref, source: "Tafsir Contoh on 4:1" }] });
  expect(sources.length).toBeGreaterThan(0);
  for (const source of sources) {
    const [name, title] = source.split(" — ");
    expect(html).toContain(`<summary><span lang="id">${name.replace(/'/g, "&#x27;")}</span>`);
    expect(textOf(html)).toContain(title);
  }
  expect(textOf(html)).toContain("Tafsir Contoh 4:1");
});
