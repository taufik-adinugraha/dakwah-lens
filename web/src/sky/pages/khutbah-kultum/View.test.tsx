import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

import { BRIEFING_GROUPS, type KhutbahKultumBriefing } from "@/lib/briefing-data";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { closeTanwin } from "@/sky/arabic";
import { messages, renderSky, textOf } from "@/sky/test/render";

import { scriptsOf, weekName } from "./scripts";
import { LibraryView, type LibraryProps } from "./View";

const words = messages.KhutbahKultum;
const fixture = (name: string): LibraryProps =>
  JSON.parse(readFileSync(path.resolve(__dirname, `../../../../scripts/sky-preview/fixtures/${name}.json`), "utf8"))
    .props;
const page = (name: string, more: Partial<LibraryProps> = {}) =>
  renderSky(<LibraryView {...fixture(name)} {...more} />);
const flat = (text: string) => closeTanwin(text).replace(/\s+/g, " ");

/** The list of one kind, as html. */
const list = (html: string, kind: string) =>
  html.split(`<section class="semua tepi" data-jenis="${kind}"`)[1].split("</section>")[0];

describe("the library of khutbah and kultum", () => {
  it("has every script of the week in both lists, whole, and leads to its page", () => {
    const { scripts } = fixture("khutbah-kultum");
    const html = page("khutbah-kultum");
    for (const kind of ["khutbah", "kultum"] as const) {
      expect(scripts[kind].length).toBe(14);
      const part = list(html, kind);
      const text = flat(textOf(`<section${part}`));
      for (const s of scripts[kind]) {
        expect(part).toContain(`href="/id${s.href}"`);
        expect(s.href).toMatch(new RegExp(`^/d/2026-12-24-[a-z-]+/${kind}$`));
        for (const said of [
          s.title!,
          s.name,
          ...s.steps,
          s.lead ?? "",
          ...s.passages.flatMap((p) => [p.name, p.arabic, p.translation ?? ""]),
        ])
          expect(text).toContain(flat(said));
      }
    }
    // Only the kind that was asked for is open.
    expect(html).toMatch(/data-jenis="kultum" aria-labelledby="h-kultum" hidden=""/);
    expect(html).not.toMatch(/data-jenis="khutbah" aria-labelledby="h-khutbah" hidden=""/);
  });

  it("says 'pekan ini' only about this week", () => {
    const text = textOf(page("khutbah-kultum"));
    expect(text).toContain(
      words.this_week.replace("{week}", "21–27 Des".replace(" ", "\u00a0")).replace(/\u00a0/g, " "),
    );
    expect(text).toContain("Semua khutbah pekan ini");
    // Our own words: links to other weeks and what a khutbah itself says aren't meant.
    const older = textOf(
      page("khutbah-kultum.few")
        .replace(/<a[^>]*data-pekan[\s\S]*?<\/a>/g, "")
        .replace(/<p class="pembuka">[\s\S]*?<\/p>/g, ""),
    );
    expect(older).not.toMatch(/pekan ini/i);
    expect(older).toContain("Semua kultum 28 Des – 3 Jan");
  });

  it("keeps the week and the kind in every address, and none in that of the newest", () => {
    const html = page("khutbah-kultum.few");
    expect(html).toContain('href="/id/khutbah-kultum?week=2026-12-28" data-j="khutbah"');
    expect(html).toContain(
      'href="/id/khutbah-kultum?week=2026-12-28&amp;tab=kultum" data-j="kultum" aria-current="true"',
    );
    for (const week of ["2027-01-04", "2026-12-21", "2026-12-14"])
      expect(html).toContain(`href="/id/khutbah-kultum?week=${week}&amp;tab=kultum"`);
    const newest = page("khutbah-kultum");
    expect(newest).toContain('href="/id/khutbah-kultum" data-j="khutbah"');
    expect(newest).toContain('href="/id/khutbah-kultum?tab=kultum" data-j="kultum"');
  });

  it("hangs the older week on the left and the newer on the right", () => {
    const sides = (html: string) =>
      [...html.matchAll(/class="rak-jauh perlu-skrip (\w+)" data-pekan="([\d-]+)"/g)].map(([, side, week]) => [
        side,
        week,
      ]);
    expect(sides(page("khutbah-kultum.few"))).toEqual([
      ["kiri", "2026-12-21"],
      ["kanan", "2027-01-04"],
    ]);
    // From the newest week there is only an older one.
    expect(sides(page("khutbah-kultum"))).toEqual([["kiri", "2026-12-14"]]);
    const list = page("khutbah-kultum.few").match(/<nav class="pekan-lain[\s\S]*?<\/nav>/)![0];
    expect([...list.matchAll(/data-pekan="([\d-]+)"/g)].map(([, week]) => week)).toEqual([
      "2026-12-14",
      "2026-12-21",
      "2027-01-04",
    ]);
  });

  it("puts special editions first and says that they are", () => {
    const { scripts } = fixture("khutbah-kultum.few");
    expect(scripts.kultum.map((s) => s.special)).toEqual([true, false, false, false, false]);
    expect(list(page("khutbah-kultum.few"), "kultum")).toMatch(
      /^[^>]*>[\s\S]*?<p class="tema-n">Edisi khusus: Contoh Hari Besar 1448 H<\/p>/,
    );
  });

  it("says what is missing", () => {
    const one = page("khutbah-kultum.one");
    expect(one).toContain(`data-jenis="khutbah"><p>Belum ada naskah khutbah untuk pekan ini.</p>`);
    expect(one).toContain(`data-jenis="kultum" hidden=""><p>Belum ada naskah kultum untuk pekan ini.</p>`);
    // when they come, and the last week that has them
    expect(one).toContain(words.comes_out);
    expect(one).toMatch(/<a href="[^"]*\?week=2026-12-21" class="tombol">Khutbah pekan 21–27/);
    expect(textOf(page("khutbah-kultum.nothing"))).toContain(words.empty_all);
    expect(page("khutbah-kultum.nothing")).toMatch(/<a href="\/id\/briefings" class="tombol">|class="tombol" href="\/id\/briefings"/);
  });
});

it("names a week shortly, and one of long ago with its year", () => {
  const now = Date.parse("2027-01-02T00:00:00Z");
  const plain = (s: string) => s.replace(/\u00a0/g, " ");
  expect(plain(weekName("2026-12-21", "id", now))).toBe("21–27 Des");
  expect(plain(weekName("2026-12-28", "id", now))).toBe("28 Des – 3 Jan");
  expect(plain(weekName("2026-03-02", "id", now))).toBe("2–8 Mar 2026");
});

// Real texts of many weeks: READING_TEXTS=<folder of briefings> vitest run src/sky/pages/khutbah-kultum
const texts = process.env.READING_TEXTS;
it.runIf(texts && existsSync(texts))("reads the texts of every week", () => {
  let seen = 0;
  for (const file of readdirSync(texts!).filter((f) => /^briefing_\d+_out_[a-z-]+\.md$/.test(f))) {
    const summaryMd = readFileSync(path.join(texts!, file), "utf8");
    const theme = file.replace(/^.*_out_|\.md$/g, "");
    const themeGroup = BRIEFING_GROUPS.find((g) => slugifyGroup(g) === theme)!;
    const row: KhutbahKultumBriefing = {
      generatedAt: new Date(),
      themeGroup,
      occasionSlug: null,
      summaryMd,
      summaryMdEn: null,
      headlineStats: null,
    };
    for (const kind of ["khutbah", "kultum"] as const) {
      const [script] = scriptsOf([row], kind, "id");
      expect(script, `${file} ${kind}`).toBeDefined();
      seen += 1;
      // Nothing is reworded: every piece stands in the text itself; a long one is cut, with '…',
      // and a step after "Pertama," starts with a capital.
      const source = summaryMd.replace(/[*_]/g, "").replace(/\s+/g, " ").toLowerCase();
      const said = [
        script.title,
        ...script.steps.map((s) => s.replace(/[.:]$/, "")),
        script.lead,
        ...script.passages.flatMap((p) => [p.name, p.arabic, p.translation]),
      ];
      for (const piece of said)
        if (piece)
          expect(source, `${file} ${kind}`).toContain(
            piece.replace(/…$/, "").replace(/[*_]/g, "").replace(/\s+/g, " ").toLowerCase(),
          );
      expect(script.title, `${file} ${kind}`).toBeTruthy();
      expect(script.steps.length + (script.lead ? 1 : 0), `${file} ${kind}`).toBeGreaterThan(0);
    }
  }
  expect(seen).toBeGreaterThan(300);
});
