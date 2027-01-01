import { describe, expect, it } from "vitest";

import { EDITION, SAVED, wholeTexts } from "@/test/published";

import { MATERIAL_KINDS, openingOf, piecesOf, questionOf } from "./materials";

const [ECONOMY, FIQH, TAFSIR] = EDITION;
/** Without the signs of markdown, to look a sentence up in the published text. */
const bare = (md: string) => md.replace(/[*_`]|^#+ /gm, "").replace(/\s+/g, " ").toLowerCase();
/** The sentences of an opening that don't stand in the text. A greeting in front may be left out ("Hadirin, ayat ini …"). */
const invented = (opening: string, md: string) => {
  const said = bare(md);
  return opening.split(/ ?… ?/).map(bare).filter((part) => !said.includes(part.trim()));
};

describe("piecesOf", () => {
  it("finds the eight parts of a theme briefing, each with its page and its own title", () => {
    expect(piecesOf(ECONOMY).map(({ kind, href, title }) => [kind, href, title])).toEqual([
      ["khutbah", "/d/2026-12-24-ekonomi-bisnis/khutbah", "Nafkah Menurut Kemampuan, Hati Tetap Lapang"],
      ["kultum", "/d/2026-12-24-ekonomi-bisnis/kultum", "Derajat yang Tidak Dijual di Pasar"],
      ["kajian", "/d/2026-12-24-ekonomi-bisnis/kajian", "Menakar Dapur Tanpa Rasa Malu"],
      ["kisah", "/d/2026-12-24-ekonomi-bisnis/kisah", "Dua Dirham di Meja Ibnu Umar"],
      ["content", "/d/2026-12-24-ekonomi-bisnis/content", "Jajan Boleh, Asal Tidak Berlebihan"],
      ["home", "/d/2026-12-24-ekonomi-bisnis/home", "Mengapa Harga Bakso Bisa Naik?"],
      ["genz", "/m/2026-12-24-ekonomi-bisnis", "Boros: Watak Pribadi atau Cermin Sistem?"],
      ["action", "/d/2026-12-24-ekonomi-bisnis/action", "Satu RT Menakar Dapur Bersama"],
    ]);
  });

  it("finds the four articles of Fiqh and of Tafsir, each with the question it answers", () => {
    const fiqh = piecesOf(FIQH);
    expect(fiqh.map(({ kind, nth, href }) => [kind, nth, href])).toEqual(
      [1, 2, 3, 4].map((n) => ["fiqh", n, `/d/2026-12-24-fiqh-pekan-ini/artikel-${n}`]),
    );
    expect(fiqh[0].title).toBe("Banyaknya Memabukkan, Sedikitnya Haram");
    expect(fiqh[0].opening).toBe("Kalau cuma seteguk dan tidak sampai mabuk, bagaimana?");
    const tafsir = piecesOf(TAFSIR);
    expect(tafsir.map(({ kind, nth }) => [kind, nth])).toEqual([1, 2, 3, 4].map((n) => ["tafsir", n]));
    expect(tafsir[3].href).toBe("/d/2026-12-24-tafsir-pekan-ini/tafsir-4");
  });

  it("says nothing that isn't in the published text, word for word", () => {
    for (const b of EDITION)
      for (const { kind, title, opening } of piecesOf(b)) {
        expect(b.summaryMd, kind).toContain(title!);
        expect(opening, kind).toBeTruthy();
        expect(invented(opening!, b.summaryMd), kind).toEqual([]);
      }
  });

  it("leaves out what a briefing doesn't have", () => {
    const only = ECONOMY.summaryMd.slice(0, ECONOMY.summaryMd.indexOf("### Kultum"));
    expect(piecesOf({ ...ECONOMY, summaryMd: only }).map(({ kind }) => kind)).toEqual(["khutbah"]);
    expect(piecesOf({ ...ECONOMY, summaryMd: "" })).toEqual([]);
  });

  it("doesn't take the note about a missing story for a story", () => {
    // As it stood in September 2026, before a story was found for every theme.
    const note = `### Kisah Pendek — "Tidak Tersedia Pekan Ini"

*Kisah Pendek tidak tersedia untuk tema ini pekan ini — tidak ada sumber kisah yang layak diambil dari kitab untuk tema ini, dan kisah tidak ditulis dari ingatan.*
`;
    expect(piecesOf({ ...ECONOMY, summaryMd: `## Strategi & Aksi Dakwah\n\n${note}` })).toEqual([]);
  });

  it("reads a hook that stands below its label", () => {
    const body = '**Hook (5 detik).**\n"Ibadah kamu gitu-gitu aja? Kemungkinan besar kamu salah hitung."\n\n**Body (45 detik).**\n"Guys, ada cara ngitung yang jarang kita pakai."';
    expect(openingOf("content", body)).toBe('"Ibadah kamu gitu-gitu aja? Kemungkinan besar kamu salah hitung."');
  });

  it("gives an occasion its own address", () => {
    expect(piecesOf({ ...ECONOMY, occasionSlug: "isra-mikraj-1448" })[0].href).toBe("/d/2026-12-24-isra-mikraj-1448/khutbah");
  });
});

describe("questionOf", () => {
  it("quotes an answer only when its first sentence says whose word it is", () => {
    const [first, , third] = piecesOf(FIQH);
    expect(questionOf(first.body).teaser).toMatch(/^Bulugh al-Maram 1439 memuat sabda Nabi ﷺ/);
    expect(questionOf(third.body).teaser).toMatch(/^Sahih Muslim 2230/);
    // "Mulailah dari pengukuran" is our advice, not a kitab's.
    expect(questionOf(piecesOf(FIQH)[3].body).teaser).toBeNull();
  });
});

const texts = wholeTexts();
describe.runIf(texts.length)("every text below READING_TEXTS", () => {
  it.each(texts)("%s", (name, summaryMd) => {
    const themeGroup = /reply_fiqh/.test(name) ? FIQH.themeGroup : /reply_tafsir/.test(name) ? TAFSIR.themeGroup : "Ekonomi & Bisnis";
    const pieces = piecesOf({ themeGroup, occasionSlug: null, generatedAt: SAVED, summaryMd });
    expect(pieces.length).toBeGreaterThan(0);
    for (const { kind, title, opening, body } of pieces) {
      expect(MATERIAL_KINDS).toContain(kind);
      expect(body.length).toBeGreaterThan(200);
      expect(invented(title ?? "", summaryMd), kind).toEqual([]);
      expect(invented(opening ?? "", summaryMd), kind).toEqual([]);
    }
  });
});
