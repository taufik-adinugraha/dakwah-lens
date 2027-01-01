import { readFileSync } from "node:fs";
import path from "node:path";

import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { duaAnchor, PUBLISHED, sourceLine } from "@/lib/doa";
import { CURATED } from "@/lib/media-videos";
import { EDITION } from "@/test/published";

import { Words } from "./engine";
import { type Answer, buildSearch, type Group, type SiteSearch, type Source } from "./index";
import { videoEntry } from "./static";

// What visitors typed on the played visits of December 2026 stands below as they typed it.

const database = (briefings = EDITION, hash = "1"): Source => ({
  listed: async () => briefings.map((b) => ({ ...b, hash, listed: true })),
  texts: async (ids) => new Map(briefings.filter(({ id }) => ids.includes(id)).map((b) => [b.id, b.summaryMd])),
  videos: async () => CURATED.map(videoEntry),
});

let search: SiteSearch;
beforeAll(async () => {
  search = await buildSearch(database());
});
const lines = (a: Answer, group?: Group) => a.groups.filter((g) => !group || g.group === group).flatMap((g) => g.lines);
const titleOf = (line?: { title: [string, boolean][] }) => line?.title.map(([text]) => text).join("");
const first = (query: string) => search.answer(query).groups[0];

describe("what visitors typed and did not find", () => {
  it("khutbah jujur: the khutbah that speaks about it, with its words marked", () => {
    const a = search.answer("khutbah hutang");
    expect(a.groups[0].group).toBe("bahan");
    expect(a.groups[0].lines[0]).toMatchObject({ kind: "khutbah", href: "/d/2026-12-24-ekonomi-bisnis/khutbah" });
    expect(a.groups[0].lines[0].why).toContainEqual(["utang", true]);
  });

  it("viking: the video, and the place in the atlas", () => {
    const a = search.answer("viking");
    expect(a.groups.map(({ group }) => group)).toEqual(["video", "atlas"]);
    expect(a.groups[0].lines[0].href).toMatch(/^\/media\/video\/[\w-]{11}$/);
    expect(a.groups[1].lines[0].href).toBe("/atlas/#gotland-870");
  });

  it("doa hutang: the page of that du'a, whichever way it is written", () => {
    for (const query of ["doa hutang", "do'a utang", "doa lunas hutang"]) {
      expect(first(query).group, query).toBe("doa");
      expect(first(query).lines[0].href, query).toBe("/doa/hutang");
    }
  });

  it("sholat and salat find the same", () => {
    expect(search.answer("sholat").groups.map(({ total }) => total)).toEqual(search.answer("salat").groups.map(({ total }) => total));
    expect(lines(search.answer("sholat")).length).toBeGreaterThan(5);
  });
});

it("Ilmu Waris is hidden by the owner: no search leads to it", () => {
  for (const query of ["waris", "ilmu waris", "kalkulator waris", "faraid", "pembagian warisan", "hitung waris"])
    for (const { href } of lines(search.answer(query, { each: 1000 }))) expect(href, query).not.toMatch(/\/waris|faraid|inheritance/);
});

describe("a verse or a hadith by its number", () => {
  it.each([
    ["2:282", "Al-Baqarah: 282", "/kitab?q=2%3A282"],
    ["al baqarah 255-257", "Al-Baqarah: 255-257", "/kitab?q=2%3A255-257"],
    ["bukhari 1469", "Sahih al-Bukhari 1469", "/kitab?q=bukhari+1469"],
    ["HR. Muslim no. 2564a", "Sahih Muslim 2564a", "/kitab?q=muslim+2564a"],
  ])("%s", (query, title, href) => {
    const a = search.answer(query);
    expect(a.kitabFirst).toBe(true);
    expect(a.groups).toHaveLength(1);
    expect(titleOf(a.groups[0].lines[0])).toBe(title);
    expect(a.groups[0].lines[0].href).toBe(href);
  });
});

describe("how it understands", () => {
  it("puts a slip of the finger right and says so", () => {
    const a = search.answer("khutbah hutnag");
    expect(a.meant).toMatch(/^khutbah h?utang$/);
    expect(a.groups[0].lines[0].kind).toBe("khutbah");
    expect(search.answer("viknig").meant).toBe("viking");
  });

  it("finds a page by its name, also one of small words", () => {
    for (const [query, href] of [["tentang kami", "/about"], ["cara kerja", "/how-it-works"], ["kontak", "/contact"], ["progres saya", "/dashboard"], ["masuk", "/login"]])
      expect(first(query).lines[0].href, query).toBe(href);
  });

  it("puts the word as it was typed before one that only sounds like it", () => {
    expect(first("syafaat").group).toBe("belajar");
    expect(titleOf(first("saffat").lines[0])).toBe("Surah As-Saffat");
  });

  it("says when the kind that was asked for has nothing about it", () => {
    const a = search.answer("kultum viking");
    expect(a.missing).toBe("kultum");
    expect(a.groups[0].group).toBe("video");
  });

  it("shows the kitab first when a hadith was asked for", () => {
    expect(search.answer("hadits niat").kitabFirst).toBe(true);
    expect(search.answer("niat").kitabFirst).toBe(false);
  });

  it("says when only some of the words were found together", () => {
    expect(search.answer("tapioka viking").state).toBe("some");
  });

  it("answers nothing with nothing", () => {
    expect(search.answer("asdfghjkl")).toMatchObject({ state: "nothing", groups: [] });
    for (const query of ["", "  ", "?!", "a"]) expect(search.answer(query).state, query).toBe("unsaid");
    expect(() => search.answer("x".repeat(100_000))).not.toThrow();
  });

  it("looks at the beginning of a word while it is being typed", () => {
    expect(lines(search.answer("vik", { unfinished: true })).some(({ href }) => href === "/atlas/#gotland-870")).toBe(true);
    expect(lines(search.answer("vik")).some(({ href }) => href === "/atlas/#gotland-870")).toBe(false);
  });

  it("brings more of one kind when it is asked for alone", () => {
    const few = search.answer("doa").groups.find(({ group }) => group === "doa")!;
    const [all, ...others] = search.answer("doa", { only: "doa", each: 60 }).groups;
    expect(others).toEqual([]);
    expect(few.lines).toHaveLength(4);
    expect(all.lines.length).toBe(Math.min(60, all.total));
    expect(all.total).toBe(few.total);
  });
});

describe("religious texts", () => {
  it("quotes an article about fiqh with its questions only: a sentence of an answer would stand without its kitab", () => {
    const line = lines(search.answer("mabuk"), "bahan").find(({ kind }) => kind === "fiqh")!;
    expect(line.why!.map(([t]) => t).join("")).toMatch(/^Kalau cuma seteguk dan tidak sampai mabuk, bagaimana\?/);
    // Found in an answer: the article stands there without a quote.
    const quiet = lines(search.answer("fasilitas kesehatan"), "bahan").find(({ kind }) => kind === "fiqh")!;
    expect(quiet.why).toBeNull();
  });

  it("names a du'a by its meaning, word for word, with its source", () => {
    const du = lines(search.answer("doa hutang")).find(({ kind }) => kind === "doa")!;
    expect(du.detail).toMatch(/\d/);
    const library = JSON.stringify(readFileSync(path.join(import.meta.dirname, "../../data/dua-library.json"), "utf8"));
    for (const part of titleOf(du)!.split("…")) expect(library).toContain(part.trim());
  });
});

describe("a prayer that two books have", () => {
  it("is one answer with both sources, by the words of either, and is quoted as it stands on its page", () => {
    const d = PUBLISHED.find(({ entries: [a, b] }) => b && a.translation_id !== b.translation_id && a.corpus !== b.corpus)!;
    const answers = d.entries.map(({ translation_id }) => {
      const { groups } = search.answer(translation_id, { only: "doa", each: 1000 });
      return groups[0].lines.filter(({ href }) => d.entries.some((e) => href.endsWith(`#${duaAnchor(e)}`)));
    });
    for (const found of answers) {
      expect(found).toHaveLength(1);
      expect(found[0].href.endsWith(`#${duaAnchor(d.entries[0])}`)).toBe(true);
      expect(found[0].detail).toBe(sourceLine(d));
      for (const part of titleOf(found[0])!.split("…")) expect(d.translation_id).toContain(part.trim());
    }
  });
});

describe("what it keeps", () => {
  const kept = () => ({ words: new Words(), site: [], briefings: new Map() });

  it("forgets a briefing that is no longer listed, and reads only a new or changed one", async () => {
    const memory = kept();
    const all = database();
    const read = vi.spyOn(all, "texts");
    const found = async (source: Source) => lines((await buildSearch(source, memory)).answer("bakso"), "bahan").length;
    expect(await found(all)).toBeGreaterThan(0);
    expect(read.mock.calls.flat(2)).toEqual(["1", "2", "3"]);
    await found(all);
    expect(read).toHaveBeenCalledTimes(1);

    const changed = database([{ ...EDITION[0], summaryMd: EDITION[0].summaryMd.replace(/bakso/gi, "siomay") }, ...EDITION.slice(1)], "2");
    expect(await found(changed)).toBe(0);
    expect(await found(database(EDITION.slice(1)))).toBe(0);
    expect([...memory.briefings.keys()]).toEqual(["2", "3"]);
  });

  afterEach(() => vi.doUnmock("./source"));
  it("without the database it searches the rest, and says so", async () => {
    vi.resetModules();
    vi.doMock("./source", () => ({ database: { listed: () => Promise.reject(new Error("no database")) } }));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { getSiteSearch } = await import("./index");
    const a = (await getSiteSearch()).answer("doa hutang");
    expect(a.partial).toBe(true);
    expect(a.groups[0].lines[0].href).toBe("/doa/hutang");
    // Nothing may be said about what could not be read.
    expect((await getSiteSearch()).answer("khutbah hutang").missing).toBeNull();
    expect(warn).toHaveBeenCalled();
  });
});
