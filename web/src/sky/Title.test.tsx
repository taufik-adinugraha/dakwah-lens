import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Title } from "./Title";

const html = (words: string) => renderToStaticMarkup(<Title>{words}</Title>);
const plain = (words: string) => html(words).replace(/<[^>]+>/g, "");

describe("a title that breaks well", () => {
  it("never changes the words", () => {
    for (const words of [
      "Rumah yang Berat, Dipikul Bersama",
      "Masjid al-Qibli, al-Aqsa",
      "Ketika Harga Naik: Amanah, Sabar, dan Saling Menolong",
      "Satu",
    ])
      expect(plain(words)).toBe(words);
  });

  it("breaks at its colon, or at its only comma", () => {
    const parts = (words: string) => html(words).split("inline-block").length - 1;
    expect(parts("Rumah yang Berat, Dipikul Bersama")).toBe(2);
    expect(parts("Ketika Harga Naik: Amanah, Sabar, dan Saling Menolong")).toBe(2);
    expect(parts("Amanah, Sabar, dan Saling Menolong")).toBe(0);
  });

  it("keeps a word with a hyphen and the last two words in one piece", () => {
    expect(html("Menjaga Tempat Anak-Anak Kita Belajar")).toBe(
      'Menjaga Tempat <span class="u">Anak-Anak</span> <span class="u">Kita Belajar</span>',
    );
  });
});
