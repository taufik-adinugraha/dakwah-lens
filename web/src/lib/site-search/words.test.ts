import { describe, expect, it } from "vitest";

import { apart, heard, isSmall, roots, sound } from "./words";

describe("sound", () => {
  it("hears one word in the ways people write it", () => {
    for (const [first, ...others] of [
      ["salat", "sholat", "shalat", "solat", "Sholah"],
      ["khutbah", "khotbah", "kutbah", "Khutbah"],
      ["utang", "hutang"],
      ["syukur", "sukur"],
      ["aqidah", "akidah"],
      ["jumat", "Jum'at", "Jum’at"],
      ["ghibah", "gibah", "Ghībah"],
      ["Bukhari", "bukhori"],
      ["muharram", "Muharam"],
    ])
      for (const other of others) expect(sound(other), other).toBe(sound(first));
  });

  it("keeps words apart that are two", () => {
    expect(sound("sabar")).not.toBe(sound("sebar"));
    expect(sound("hajar")).not.toBe(sound("hijrah"));
  });

  it("knows Arabic with and without its vowel signs", () => {
    expect(sound("صَلَاةٌ")).toBe(sound("صلاة"));
  });
});

it("heard gives each word its place in the text", () => {
  const text = "Shalat Jum'at, lalu kerja.";
  expect(heard(text).map(({ from, to }) => text.slice(from, to))).toEqual(["Shalat", "Jum'at", "lalu", "kerja"]);
});

describe("roots", () => {
  it("finds what a word grew from", () => {
    for (const [word, root] of [["kejujuran", "jujur"], ["mencuri", "curi"], ["menulis", "tulis"], ["anaknya", "anak"], ["ibunya", "ibu"]])
      expect(roots(sound(word)), word).toContain(sound(root));
  });

  it("doesn't cut a word that only looks grown", () => {
    for (const word of ["kepala", "berat", "keluarga", "bulan", "pekan"]) expect(roots(sound(word)), word).toEqual([]);
  });
});

it("small words say nothing alone", () => {
  expect(["yang", "tentang", "untuk"].every((w) => isSmall(sound(w)))).toBe(true);
  expect(isSmall(sound("sabar"))).toBe(false);
});

it("apart counts letters, and two that changed places as one", () => {
  expect(apart("jujur", "jujru", 2)).toBe(1);
  expect(apart("viking", "viknig", 1)).toBe(1);
  expect(apart("sabar", "sadar", 2)).toBe(1);
  expect(apart("sabar", "syukur", 2)).toBe(3);
});
