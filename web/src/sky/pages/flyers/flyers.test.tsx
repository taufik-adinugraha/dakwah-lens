import { describe, expect, it } from "vitest";

import { messages, renderSky, textOf } from "@/sky/test/render";

import few from "../../../../scripts/sky-preview/fixtures/flyers.json";

import { flyersOf } from "./data";
import { FlyersView } from "./View";

const card = (n: number, headline: string, source: string) =>
  `### Pesan Flyer ${n} — Suara\n**Headline:** "${headline}"\n**Dalil:** ${source}\n\nSatu kalimat contoh untuk kartu nomor ${n}.\n`;
const briefing = (more: object = {}) => ({
  slug: "2026-12-31-hukum-keadilan",
  theme: "Hukum & Keadilan",
  occasion: null,
  day: "31 Desember 2026",
  text: `## Pesan Flyer\n\n${card(1, "Beri Kerabat Haknya", "QS. An-Nahl: 90")}\n${card(6, "Lindungi Aku", "—")}`,
  ...more,
});

describe("the flyers of the briefings", () => {
  it("carry their message as their name, and only the cards that exist are listed", () => {
    const flyers = flyersOf([briefing()], "id");
    expect(flyers.map(({ name, kind }) => [name, kind])).toEqual([
      ["Beri Kerabat Haknya", "Pesan Pekan Ini"],
      ["Lindungi Aku", "Doa Pekan Ini"],
    ]);
    expect(flyers[0]).toMatchObject({
      topic: "Hukum & Keadilan",
      theme: "hukum-keadilan",
      text: ["Satu kalimat contoh untuk kartu nomor 1.", "QS. An-Nahl: 90"],
      full: "/api/briefings/2026-12-31-hukum-keadilan/flyer?variant=general-a&lang=id",
      file: "dakwah-lens-flyer-2026-12-31-hukum-keadilan-general-a.png",
    });
    expect(flyers[0].small).toBe(`${flyers[0].full}&size=small`);
    // The dash that stands for "no citation" is not read out.
    expect(flyers[1].text).toHaveLength(1);
  });

  it("call the first card Khutbah when it is one of six", () => {
    const text = `## Pesan Flyer\n\n${[1, 2, 3, 4, 5, 6].map((n) => card(n, `Judul ${n}`, "QS. Taha: 114")).join("\n")}`;
    expect(flyersOf([briefing({ text })], "id").map(({ kind }) => kind)).toEqual([
      "Khutbah",
      "Aksi Sosial",
      "Hook Konten",
      "Refleksi Gen Z",
      "Ajakan Sunnah",
      "Doa Pekan Ini",
    ]);
  });

  it("stand under the name of their occasion, and a briefing without flyers has none", () => {
    expect(
      flyersOf([briefing({ theme: "Acara Kalender Islam", occasion: "Isra Mikraj" })], "id")[0].topic,
    ).toBe("Isra Mikraj");
    expect(flyersOf([briefing({ theme: "Acara Nasional" })], "id")[0].topic).toBe("Nasional");
    expect(flyersOf([briefing({ text: "## Pembuka\n\nTanpa kartu." })], "id")).toEqual([]);
  });
});

describe("the page", () => {
  const page = (props: Partial<Parameters<typeof FlyersView>[0]> = {}) =>
    renderSky(<FlyersView flyers={few.props.flyers} month={null} months={few.props.months} {...props} />);

  it("has every flyer as a link to its picture, with its message to read, and asks for no picture by itself", () => {
    const html = page();
    for (const { name, full } of few.props.flyers) {
      expect(html).toContain(`<a href="${full.replaceAll("&", "&amp;")}" aria-label="${name}.`);
      expect(textOf(html)).toContain(name);
    }
    expect(html.replace(/<noscript>.*?<\/noscript>/g, "")).not.toContain('size=small"');
  });

  it("without a flyer leads on, and in a month without any lets one choose another", () => {
    expect(textOf(page({ flyers: [] }))).toContain(messages.Flyers.empty_public_body);
    expect(page({ flyers: [] })).toContain('href="/id/briefings"');
    expect(page({ flyers: [] })).not.toContain('id="bulan"');
    expect(page({ flyers: [], month: "2026-11" })).toContain('id="bulan"');
  });
});
