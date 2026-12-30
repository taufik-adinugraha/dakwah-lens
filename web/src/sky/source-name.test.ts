import { describe, expect, it } from "vitest";

import { bookAndChapter, sourceForEye } from "./source-name";

describe("the name of a source, for the eye", () => {
  it("spells surahs and books as the Indonesian pages do", () => {
    expect(
      ["QS. An-Nisaa: 36", "QS. Ar-Room: 21", "QS. Al-Mumtahana: 8", "QS. Al-Baqara: 219-220"].map((s) => sourceForEye(s, "id")),
    ).toEqual(["QS. An-Nisa': 36", "QS. Ar-Rum: 21", "QS. Al-Mumtahanah: 8", "QS. Al-Baqarah: 219-220"]);
    expect(sourceForEye("Tafsir Ibn Kathir on 4:1", "id")).toBe("Tafsir Ibnu Katsir 4:1");
    expect(bookAndChapter("Sirah Ibn Hisham — المجلد: الأول / باب", "id")?.book).toBe("Sirah Ibnu Hisyam, jilid 1");
  });

  it("leaves what it doesn't know, and English, as they are", () => {
    expect(sourceForEye("QS. Contoh: 1", "id")).toBe("QS. Contoh: 1");
    expect(sourceForEye("Sahih Muslim 2564a", "id")).toBe("Sahih Muslim 2564a");
    expect(sourceForEye("QS. An-Nisaa: 36", "en")).toBe("QS. An-Nisaa: 36");
  });
});
