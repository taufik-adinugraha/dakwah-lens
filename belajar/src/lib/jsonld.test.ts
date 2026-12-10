import { describe, expect, it } from "vitest";

import { jsonLdHtml, lexemeTermLd, listSetLd, wordTermLd } from "./jsonld";

const SET = "Kosakata Al-Qur'an";
const MIN = { rank: 1, ar: "مِن", translit: "min", meaning: "dari; di antara" };

describe("Kosakata structured data", () => {
  it("a word page is a DefinedTerm of the list, at its own canonical address", () => {
    const d = wordTermLd("id", SET, MIN);
    expect(d).toMatchObject({
      "@context": "https://schema.org",
      "@type": "DefinedTerm",
      name: "مِن",
      alternateName: "min",
      description: "dari; di antara",
      url: "https://dakwah-lens.id/belajar/id/kosakata/kata/1",
      termCode: "1",
      inDefinedTermSet: { "@type": "DefinedTermSet", name: SET, url: "https://dakwah-lens.id/belajar/id/kosakata?hal=1" },
    });
  });

  it("a lesson word's entry points at /kosakata/{id}", () => {
    expect(lexemeTermLd("id", SET, { id: "rabb", ar: "رَبّ", translit: "rabb", meaning: "Tuhan" }).url).toBe(
      "https://dakwah-lens.id/belajar/id/kosakata/rabb",
    );
  });

  it("a page of the list holds the terms it shows, each linked to its word page", () => {
    const d = listSetLd("id", SET, 2, [{ ...MIN, rank: 101 }]);
    expect(d["@type"]).toBe("DefinedTermSet");
    expect(d.mainEntityOfPage).toBe("https://dakwah-lens.id/belajar/id/kosakata?hal=2");
    expect(d.hasDefinedTerm).toEqual([
      expect.objectContaining({ "@type": "DefinedTerm", url: "https://dakwah-lens.id/belajar/id/kosakata/kata/101", termCode: "101" }),
    ]);
  });

  it("no text can close the script tag", () => {
    const html = jsonLdHtml(wordTermLd("id", SET, { ...MIN, meaning: "</script><script>alert(1)</script>" }));
    expect(html).not.toContain("</script");
    expect(JSON.parse(html).description).toBe("</script><script>alert(1)</script>");
  });
});
