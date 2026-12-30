import { expect, test } from "vitest";

import { softHyphens } from "./soft-hyphens";

const cut = (word: string) => softHyphens(word).replaceAll("\u00ad", "-");

test("a long name may be cut between syllables, never inside one", () => {
  expect(cut("Pemerintahan dan Kebijakan")).toBe("Peme-rin-tahan dan Kebi-jakan");
  expect(cut("Lingkungan, Cuaca, dan Bencana")).toBe("Ling-kungan, Cuaca, dan Bencana");
  expect(cut("Hukum dan Kriminalitas")).toBe("Hukum dan Kri-mi-na-li-tas");
  expect(cut("Peringatan 22 Tahun Tsunami")).toBe("Peri-ngatan 22 Tahun Tsunami");
  expect(cut("Pengamanan")).toBe("Peng-amanan");
  expect(cut("Showroom")).toBe("Show-room");
  expect(cut("Kesehatan")).toBe("Kese-hatan");
  expect(cut("Jabodetabek")).toBe("Jabo-de-ta-bek");
});

test("a pair of years is cut after its stroke", () => {
  expect(softHyphens("Nataru 2026/2027")).toBe("Nataru 2026/\u200b2027");
});

test("short words and the text itself stay as they are", () => {
  expect(softHyphens("Ekonomi & Bisnis")).toBe("Ekonomi & Bisnis");
  expect(softHyphens("Sosial & Keluarga").replaceAll("\u00ad", "")).toBe("Sosial & Keluarga");
});
