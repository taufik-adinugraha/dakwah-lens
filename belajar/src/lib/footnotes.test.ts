import { describe, expect, it } from "vitest";

import { SURAHS } from "@/lib/content";

import { withoutFootnoteMarks } from "./footnotes";

describe("a translation without its footnote markers", () => {
  it("drops the markers and the space before them, nothing else", () => {
    expect(withoutFootnoteMarks("Pemilik hari pembalasan.[1]")).toBe("Pemilik hari pembalasan.");
    expect(withoutFootnoteMarks("Segala puji [2] bagi Allah,[10] Tuhan")).toBe("Segala puji bagi Allah, Tuhan");
    expect(withoutFootnoteMarks("(jalan) mereka [yang benar]")).toBe("(jalan) mereka [yang benar]");
  });

  it("leaves no marker in the translation of any lesson's ayah, and every other letter as it was", () => {
    const letters = (s: string) => s.replace(/\[\d+\]/g, "").replace(/\s+/g, "");
    let marked = 0;
    for (const surah of SURAHS) {
      for (const ayah of surah.ayat) {
        {
          const { text } = ayah.translation;
          const plain = withoutFootnoteMarks(text);
          expect(plain).not.toMatch(/\[\d+\]/);
          expect(letters(plain)).toBe(letters(text));
          if (plain !== text) marked++;
        }
      }
    }
    expect(marked).toBeGreaterThan(0);
  });
});
