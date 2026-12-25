import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import en from "../../../messages/en.json";
import id from "../../../messages/id.json";
import { isTwoCardSet } from "./cards";
import { flyerVariantsIn } from "./content";

const card = (n: number, name: string) =>
  `### Pesan Flyer ${n} — ${name}\n**Headline:** "Satu Judul Pendek"\n**Dalil:** QS. Ar-Rahman: 9\n\nIsi pesan yang bisa dibaca sendiri.\n`;
const briefing = (...cards: string[]) =>
  `## Ringkasan Eksekutif\n\nIsi.\n\n## Dalil & Sumber\n\nIsi.\n\n## Pesan Flyer\n\n${cards.join("\n")}`;

describe("flyerVariantsIn", () => {
  it("finds all six cards of an old briefing, in order", () => {
    const old = briefing(...[1, 2, 3, 4, 5, 6].map((n) => card(n, `Kartu ${n}`)));
    const variants = flyerVariantsIn(old);
    expect(variants).toEqual(["general-a", "general-b", "genz-a", "genz-b", "sunnah-a", "sunnah-b"]);
    expect(isTwoCardSet(variants)).toBe(false);
  });

  it("finds the two cards of a new briefing by their numbers, 1 and 6", () => {
    const variants = flyerVariantsIn(briefing(card(1, "Pesan Pekan Ini"), card(6, "Doa Pekan Ini")));
    expect(variants).toEqual(["general-a", "sunnah-b"]);
    expect(isTwoCardSet(variants)).toBe(true);
  });

  it("goes by the number, not the position", () => {
    expect(flyerVariantsIn(briefing(card(6, "Doa Pekan Ini"), card(1, "Pesan Pekan Ini")))).toEqual([
      "general-a",
      "sunnah-b",
    ]);
  });

  it("finds none without a flyer section (Fiqh, Tafsir, the earliest briefings)", () => {
    expect(flyerVariantsIn("## Artikel Fiqh Pekan Ini\n\nIsi.\n")).toEqual([]);
    expect(flyerVariantsIn("")).toEqual([]);
  });

  it("reads the section on its own, as the public gallery passes it", () => {
    const md = briefing(card(1, "Pesan Pekan Ini"), card(6, "Doa Pekan Ini"));
    expect(flyerVariantsIn(md.slice(md.indexOf("\n## Pesan Flyer")))).toEqual(["general-a", "sunnah-b"]);
  });
});

describe("the flyer section's texts", () => {
  const text = (locale: "id" | "en", count: number) => {
    const t = createTranslator({ locale, messages: locale === "en" ? en : id, namespace: "Briefing" });
    return [t("brief_flyer_section_body", { count }), t("brief_flyer_section_show", { count })];
  };

  it("keep the words of a six-card briefing", () => {
    expect(text("id", 6)).toEqual([
      "Enam flyer siap-bagi dengan pesan dan visual berbeda — termasuk ajakan sunnah pekan ini dan satu doa yang bisa langsung dibaca. Download, posting ke IG / WA story / grup pengajian.",
      "Tampilkan 6 preview flyer",
    ]);
    expect(text("en", 6)).toEqual([
      "Six share-ready flyers, each carrying a different angle on the week — including a timely sunnah invitation and one du'a you can recite right away. Download, post to IG / WA story / community group.",
      "Show 6 flyer previews",
    ]);
  });

  it("say two for the two-card set", () => {
    expect(text("id", 2)[0]).toMatch(/^Dua flyer siap-bagi: /);
    expect(text("id", 2)[1]).toBe("Tampilkan 2 preview flyer");
    expect(text("en", 2)[0]).toMatch(/^Two share-ready flyers: /);
    expect(text("en", 1)[1]).toBe("Show 1 flyer preview");
  });
});
