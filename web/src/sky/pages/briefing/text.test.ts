import { describe, expect, it } from "vitest";

import { drawingsOf } from "./drawings";
import { chaptersOf } from "./text";
import { townsIn } from "./towns";

const isPiece = (heading: string) => /^(?:Khutbah Jumat|Kultum)/.test(heading);
const read = (markdown: string) => chaptersOf(markdown, isPiece);

const BRIEFING = `## Ringkasan Eksekutif

Pekan ini tercatat **175 unggahan** tentang keluarga.

## Numerik & Tren Pekan Ini

Negatif 38,9%, biasanya 40,3%.

## Tema Utama & Pola Yang Muncul

Kalimat pembuka sebelum tema pertama.

**Rumah tangga yang goyah.** Dari Maros datang kabar perceraian. Dari Pekalongan, bupati bicara soal remaja.

Paragraf kedua tema pertama.

**Anak yang ikut menanggung.** Di Samarinda dan Bantul, anak-anak dibantu warga.

## Poin Kunci untuk Da'i

- **Masalah:** Tetangga menebak isi rumah orang. **Aksi:** Hentikan tebakan tentang rumah orang. **Dalil:** Contoh Kitab 12; QS. Contoh: 3
- **Masalah:** Kantor desa jarang didatangi. **Aksi:** Kenali kantor layanan di desa. **Dalil:** —

## Strategi & Aksi Dakwah

Pengantar bahan.

### Khutbah Jumat — "Contoh"

Isi khutbah yang punya halaman sendiri.

### Bagian Baru — "Tanpa Halaman"

Isi bagian baru.

## Dalil & Sumber

**QS. Contoh: 3**
> Terjemah contoh.
Untuk apa ayat ini disebut.

**Contoh Kitab 12**
> Isi contoh.

*Briefing ini AI-assisted, bukan fatwa otoritatif.*

## Pesan Flyer 1

Isi flyer.
`;

describe("a briefing taken apart", () => {
  const chapters = read(BRIEFING);

  it("finds its chapters", () => {
    expect(chapters.summary).toContain("175 unggahan");
    expect(chapters.numbers).toContain("38,9%");
    expect(chapters.materials).toBe("Pengantar bahan.");
  });

  it("gives every theme its name, its whole text and its towns from west to east", () => {
    const { lead, themes } = chapters.themes!;
    expect(lead).toBe("Kalimat pembuka sebelum tema pertama.");
    expect(themes.map((t) => t.title)).toEqual(["Rumah tangga yang goyah", "Anak yang ikut menanggung"]);
    expect(themes[0].text).toContain("Paragraf kedua");
    expect(themes.map((t) => t.towns.map((town) => town.name))).toEqual([
      ["Pekalongan", "Maros"],
      ["Bantul", "Samarinda"],
    ]);
  });

  it("gives every point a short name, a drawing of its own and its evidences", () => {
    expect(chapters.points).toMatchObject({
      points: [
        { label: "Hentikan tebakan", daleel: ["Contoh Kitab 12", "QS. Contoh: 3"] },
        { label: "Kenali kantor", drawing: "kantor", daleel: [] },
      ],
    });
  });

  it("keeps the words of an evidence apart from what it is there for, and the last line apart from both", () => {
    const { evidence, rest } = chapters.daleel!;
    expect(evidence).toEqual([
      { source: "QS. Contoh: 3", arabic: "", quote: "Terjemah contoh.", note: "Untuk apa ayat ini disebut." },
      { source: "Contoh Kitab 12", arabic: "", quote: "Isi contoh.", note: "" },
    ]);
    expect(rest).toBe("*Briefing ini AI-assisted, bukan fatwa otoritatif.*");
  });

  it("loses no word: what has no page and no place of its own is a chapter", () => {
    expect(chapters.others).toEqual([{ title: 'Bagian Baru — "Tanpa Halaman"', text: "Isi bagian baru." }]);
    const all = JSON.stringify(chapters);
    const words = (text: string) => text.match(/[\p{L}\d]{2,}/gu) ?? [];
    // The names of the known chapters are the page's own words; the khutbah and the flyers have their own pages.
    const left = BRIEFING.replace(/^## .*$/gm, "")
      .replace(/### Khutbah[\s\S]*?(?=### )/, "")
      .replace(/Isi flyer\./, "")
      .replace(/\*\*(?:Masalah|Aksi|Dalil):\*\*/g, "");
    expect(words(left).filter((word) => !all.includes(word))).toEqual([]);
  });
});

describe("a briefing in another form", () => {
  it("keeps the chapters of a holiday, and what stands before the first one", () => {
    const { others, summary } = read(
      "Kata pengantar.\n\n## Latar Belakang\n\nCerita.\n\n## 2. Amalan\n\n- Satu\n- Dua\n",
    );
    expect(summary).toBeNull();
    expect(others).toEqual([
      { title: "", text: "Kata pengantar." },
      { title: "Latar Belakang", text: "Cerita." },
      { title: "Amalan", text: "- Satu\n- Dua" },
    ]);
  });

  it("leaves points and themes without the usual marks as they are written", () => {
    expect(read("## Poin Kunci\n\n- Satu hal.\n- Hal lain.\n").points).toEqual({ list: "- Satu hal.\n- Hal lain." });
    expect(read("## Tema Utama\n\nHanya satu paragraf.\n").themes).toEqual({
      lead: "Hanya satu paragraf.",
      themes: [],
    });
  });

  it("reads the list of evidences of the weekly fiqh and tafsir", () => {
    expect(read("## Dalil & Sumber\n\n- **Contoh Kitab 5** — tentang air\n- tanpa nama\n").daleel).toEqual({
      evidence: [{ source: "Contoh Kitab 5", arabic: "", quote: "", note: "tentang air" }],
      rest: "- tanpa nama",
    });
  });

  it("knows the English names and Windows line ends", () => {
    const { summary, points } = read(
      "## Executive Summary\r\n\r\nText.\r\n\r\n## Key Points\r\n\r\n- **Problem:** A. **Action:** Visit a neighbour today. **Daleel:** —\r\n",
    );
    expect(summary).toBe("Text.");
    expect(points).toMatchObject({ points: [{ label: "Visit a neighbour", problem: "A.", daleel: [] }] });
  });
});

describe("the towns on the map", () => {
  it("lie where they are: Banda Aceh in the far west, Jayapura in the far east, Kupang in the south", () => {
    const [aceh, kupang, jayapura] = townsIn("Dari Banda Aceh, Kupang, dan Jayapura.");
    expect([aceh.name, kupang.name, jayapura.name]).toEqual(["Banda Aceh", "Kupang", "Jayapura"]);
    expect(aceh.x).toBeLessThan(5);
    expect(jayapura.x).toBeGreaterThan(95);
    expect(kupang.y).toBeGreaterThan(90);
  });

  it("aren't names of people, newspapers or ordinary words", () => {
    expect(townsIn("Batu itu keras. Serang balik. Menurut Tribun Medan, pak Malang datang.")).toEqual([]);
    expect(townsIn("Berita dari Banjarmasin Post dan dari Surabaya.").map((t) => t.name)).toEqual(["Surabaya"]);
  });
});

it("draws no point like another", () => {
  const same = Array.from({ length: 8 }, () => ["Datangi kantor kelurahan"]);
  expect(new Set(drawingsOf(same)).size).toBe(8);
});
