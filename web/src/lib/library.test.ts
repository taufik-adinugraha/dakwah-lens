import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { BRIEFING_GROUPS, FIQH_GROUP, ISLAMIC_OCCASION_GROUP, TAFSIR_GROUP } from "@/lib/briefing-data";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { MATERIAL_KINDS } from "@/lib/materials";
import { buildSearch, type Source } from "@/lib/site-search";
import { clearCache } from "@/lib/stale-while-revalidate";
import { EDITION, SAVED, wholeTexts } from "@/test/published";

import type { Asked, Library, Row } from "./library";

type Text = Omit<(typeof EDITION)[number], "occasionSlug"> & { occasionSlug: string | null; eventDate?: string; listed?: boolean };
const source = (texts: Text[]): Source => ({
  listed: async () => texts.map((b) => ({ listed: true, ...b, hash: b.summaryMd.length.toString() })),
  texts: async (ids) => new Map(texts.filter(({ id }) => ids.includes(id)).map((b) => [b.id, b.summaryMd])),
  videos: async () => [],
});
const libraryOf = async (texts: Text[]) => (await buildSearch(source(texts))).library!;

const [economy, fiqh, tafsir] = EDITION as Text[];
const WEEK = "2026-12-21";
const asked = (more: Partial<Asked>): Asked => ({ kind: "khutbah", week: WEEK, theme: null, query: "", ...more });
const title = ({ title }: Row) => title.map(([text]) => text).join("");

let library: Library;
beforeAll(async () => {
  library = await libraryOf(EDITION);
});

describe("a plain list: one kind of one week", () => {
  it.each(MATERIAL_KINDS)("has every %s, with the title it was published under and its own page", (kind) => {
    const { mine, rest } = library.shelf(asked({ kind }));
    const from = kind === "fiqh" ? fiqh : kind === "tafsir" ? tafsir : economy;
    expect(mine.total).toBe(kind === "fiqh" || kind === "tafsir" ? 4 : 1);
    expect(rest).toEqual({ total: 0, rows: [] });
    for (const row of mine.rows) {
      expect(row.kind).toBe(kind);
      expect(row.href).toMatch(/^\/(d\/2026-12-24-[a-z-]+\/[a-z\d-]+|m\/2026-12-24-ekonomi-bisnis)$/);
      expect(row.day).toBe("24 Desember");
      // Word for word: the heading of the text holds the title as it stands here.
      expect(from.summaryMd.split("\n").some((line) => /^#{2,4} /.test(line) && line.includes(title(row)))).toBe(true);
      expect(row.why).toBeNull();
      if (from === economy) expect(row).toMatchObject({ question: null, theme: { slug: "ekonomi-bisnis", special: false } });
      else expect(from.summaryMd.replace(/[*_]/g, "").includes(row.question!), row.question!).toBe(true);
    }
  });

  it("is empty for a week without texts", () => {
    expect(library.shelf(asked({ kind: "kajian", week: "2026-12-14" })).mine.total).toBe(0);
    expect(library.has("2026-12-14")).toBe(false);
    expect(library.has(WEEK)).toBe(true);
  });

  it("has a theme once a week, as it was saved last, and an occasion in the weeks it was written for", async () => {
    const other = { ...economy, id: "9", themeGroup: BRIEFING_GROUPS[0], name: BRIEFING_GROUPS[0] };
    const again = { ...economy, id: "10", generatedAt: new Date("2026-12-25T03:00:00Z") };
    const before = { ...economy, id: "11", generatedAt: new Date("2026-12-17T03:00:00Z") };
    const occasion = {
      ...economy,
      id: "12",
      themeGroup: ISLAMIC_OCCASION_GROUP,
      occasionSlug: "contoh-1448",
      name: "Contoh Hari Besar 1448 H",
      generatedAt: new Date("2026-12-22T03:00:00Z"),
      eventDate: "2026-12-26",
    };
    const many = await libraryOf([economy, other, again, before, occasion]);
    const themes = (week: string) => many.shelf(asked({ week })).mine.rows.map((r) => [r.theme.name, r.day]);
    expect(themes(WEEK)).toEqual([
      ["Contoh Hari Besar 1448 H", "22 Desember"],
      ...[BRIEFING_GROUPS[0], "Ekonomi & Bisnis"].map((name) => [name, name === "Ekonomi & Bisnis" ? "25 Desember" : "24 Desember"]),
    ]);
    expect(themes("2026-12-14")).toEqual([["Ekonomi & Bisnis", "17 Desember"]]);
    // The occasion comes first among the themes one can choose, and Fiqh and Tafsir are none.
    expect(many.themes().map(({ slug }) => slug)).toEqual(["contoh-1448", slugifyGroup(BRIEFING_GROUPS[0]), "ekonomi-bisnis"]);
    expect(library.themes()).toEqual([{ slug: "ekonomi-bisnis", name: "Ekonomi & Bisnis", special: false }]);
  });
});

describe("a theme", () => {
  it("has the kind that was chosen, of every week that is listed, and then all the other kinds", async () => {
    const before = { ...economy, id: "11", generatedAt: new Date("2026-12-17T03:00:00Z") };
    const two = await libraryOf([...EDITION, before] as Text[]);
    const { mine, rest } = two.shelf(asked({ kind: "kisah", theme: "ekonomi-bisnis" }));
    expect(mine.rows.map(({ kind, day }) => [kind, day])).toEqual([
      ["kisah", "24 Desember"],
      ["kisah", "17 Desember"],
    ]);
    expect(rest.total).toBe(14);
    expect(rest.rows.slice(0, 7).map(({ kind }) => kind)).toEqual(["khutbah", "kultum", "kajian", "content", "home", "genz", "action"]);
  });
});

describe("a search in it", () => {
  it("finds the words in the texts, the chosen kind first, and shows where they stand", () => {
    const { mine, rest } = library.shelf(asked({ kind: "khutbah", query: "utang" }));
    expect(mine.rows).toHaveLength(1);
    expect(mine.rows[0].why).toContainEqual([expect.stringMatching(/utang/i), true]);
    expect(rest.rows.every(({ kind }) => kind !== "khutbah")).toBe(true);
    for (const row of [...mine.rows, ...rest.rows]) {
      const said = (row.why ?? []).filter(([text]) => !/^…|…$/.test(text.trim())).map(([text]) => text).join("");
      const from = [economy, fiqh, tafsir].map(({ summaryMd }) => summaryMd.replace(/[*_]/g, "").replace(/\s+/g, " ")).join(" ");
      if (!row.why?.some(([text]) => text.includes("…"))) expect(from).toContain(said.replace(/\s+/g, " "));
    }
  });

  it("keeps to the theme, whatever the week, and puts a slip of the finger right", () => {
    expect(library.shelf(asked({ query: "utang", theme: "ekonomi-bisnis", week: "2026-12-14" })).mine.total).toBe(1);
    expect(library.shelf(asked({ query: "utang", theme: "hukum-keadilan" })).mine.total).toBe(0);
    expect(library.shelf(asked({ query: "hutnag" })).meant).toMatch(/^h?utang$/);
    expect(library.shelf(asked({ query: "viking" }))).toMatchObject({ mine: { total: 0 }, rest: { total: 0 } });
  });
});

describe("how far back it goes", () => {
  it("has thirty days of a theme, each week with its own day and page, and every week by itself", async () => {
    const days = ["2026-12-24", "2026-12-17", "2026-12-10", "2026-12-03", "2026-11-26"];
    const texts = days.map((day, i): Text => ({ ...economy, id: `d${i}`, generatedAt: new Date(`${day}T03:00:00Z`), listed: i < 2 }));
    const { library: long, ...site } = await buildSearch(source(texts)).then((s) => ({ library: s.library!, answer: s.answer.bind(s) }));
    const { mine } = long.shelf(asked({ kind: "kajian", theme: "ekonomi-bisnis" }));
    expect(mine.rows.map(({ day, href }) => [day, href.slice(3, 13)])).toEqual([
      ["24 Desember", days[0]],
      ["17 Desember", days[1]],
      ["10 Desember", days[2]],
      ["3 Desember", days[3]],
      ["26 November", days[4]],
    ]);
    expect(long.themes()).toHaveLength(1);
    for (const week of ["2026-12-21", "2026-12-14", "2026-12-07", "2026-11-30", "2026-11-23"]) expect(long.shelf(asked({ week })).mine.total, week).toBe(1);
    // The search of the site knows only what the rest of the site lists.
    const found = JSON.stringify(site.answer("khutbah utang", { each: 1000 }));
    for (const [i, day] of days.entries()) expect(found.includes(day), day).toBe(i < 2);
  });

  it("may hold texts the rest of the site no longer lists: those stay out of the search of the site", async () => {
    const old: Text = { ...economy, id: "7", generatedAt: new Date("2026-11-19T03:00:00Z"), listed: false };
    const site = await buildSearch(source([old, fiqh]));
    expect(site.library!.shelf(asked({ query: "utang" })).mine.rows[0].href).toBe("/d/2026-11-19-ekonomi-bisnis/khutbah");
    expect(JSON.stringify(site.answer("khutbah utang", { each: 1000 }))).not.toContain("2026-11-19");
  });
});

describe("getLibrary", () => {
  afterEach(() => {
    clearCache();
    vi.useRealTimers();
    vi.doUnmock("./site-search/source");
    vi.resetModules();
  });

  it("reads the texts again when the week that just came out isn't in it, once a minute at most", async () => {
    vi.useFakeTimers({ now: SAVED, toFake: ["Date"] });
    let reads = 0;
    let texts: Text[] = [fiqh];
    vi.doMock("./site-search/source", () => ({ database: { ...source([]), listed: () => (reads++, source(texts).listed()), texts: (ids: string[]) => source(texts).texts(ids) } }));
    vi.resetModules();
    const { getLibrary } = await import("./site-search");
    expect((await getLibrary(WEEK))!.has(WEEK)).toBe(true);
    texts = [{ ...economy, generatedAt: new Date("2026-12-31T03:00:00Z") }, fiqh];
    vi.setSystemTime(new Date("2026-12-24T03:00:30Z"));
    expect((await getLibrary("2026-12-28"))!.has("2026-12-28")).toBe(false);
    expect(reads).toBe(1);
    vi.setSystemTime(new Date("2026-12-24T03:01:30Z"));
    expect((await getLibrary(WEEK))!.has("2026-12-28")).toBe(false);
    expect((await getLibrary("2026-12-28"))!.has("2026-12-28")).toBe(true);
    expect(reads).toBe(2);
  });
});

// Real texts of many weeks: READING_TEXTS=<folder> vitest run src/lib/library
const whole = wholeTexts();
it.runIf(whole.length)("has a title of its own for every text of every week", async () => {
  const groups = [...BRIEFING_GROUPS, FIQH_GROUP, TAFSIR_GROUP];
  const texts = whole.flatMap(([file, summaryMd], i): Text[] => {
    const [, y, m, d, name] = file.match(/(\d{4})(\d\d)(\d\d).*(?:out|reply)_([a-z-]+)\.md$/)!;
    const group = groups.find((g) => slugifyGroup(g).startsWith(name));
    return group ? [{ id: `${i}`, occasionSlug: null, themeGroup: group, name: group, summaryMd, generatedAt: new Date(`${y}-${m}-${d}T03:00:00Z`) }] : [];
  });
  const all = await libraryOf(texts);
  let seen = 0;
  for (const kind of MATERIAL_KINDS)
    for (const { slug } of kind === "fiqh" || kind === "tafsir" ? [{ slug: slugifyGroup(kind === "fiqh" ? FIQH_GROUP : TAFSIR_GROUP) }] : all.themes())
      for (const row of all.shelf(asked({ kind, theme: slug })).mine.rows) {
        seen++;
        const from = texts.find((b) => row.href.includes(b.generatedAt.toISOString().slice(0, 10)) && slugifyGroup(b.themeGroup) === slug)!;
        expect(from.summaryMd.split("\n").some((line) => /^#{2,4} /.test(line) && line.replace(/[*_]/g, "").includes(title(row))), `${row.href}: ${title(row)}`).toBe(true);
        if (row.question) expect(from.summaryMd.replace(/[*_]/g, "")).toContain(row.question);
      }
  console.log(`${texts.length} briefings, ${seen} texts`);
  expect(seen).toBeGreaterThan(texts.length * 3);
}, 60_000);
