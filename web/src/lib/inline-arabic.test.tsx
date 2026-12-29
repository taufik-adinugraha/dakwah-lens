import { renderToStaticMarkup } from "react-dom/server";
import { createElement, Fragment } from "react";
import { describe, expect, it } from "vitest";

import { Article } from "@/app/[locale]/(classic)/m/[id]/Article";
import { isArabicParagraph, wrapInlineArabic } from "./inline-arabic";

const html = (text: string) => renderToStaticMarkup(createElement(Fragment, null, wrapInlineArabic(text)));
const runs = (text: string) => [...html(text).matchAll(/<bdi[^>]*>(.*?)<\/bdi>/g)].map((m) => m[1]);

// Sahih Muslim 2564a and Ibn Jama'ah on QS 49:11, as two khutbahs of 24 December 2026 printed them.
const HADITH = "الْمُسْلِمُ أَخُو الْمُسْلِمِ لاَ يَظْلِمُهُ وَلاَ يَخْذُلُهُ وَلاَ يَحْقِرُهُ ‏.‏ التَّقْوَى هَا هُنَا";
const ADAB = "ومن أدوية احتقار الناس تدبر قوله تعالى: {لا يَسْخَرْ قَوْمٌ مِنْ قَوْمٍ عَسَى أَنْ يَكُونُوا خَيْراً مِنْهُمْ}";

describe("wrapInlineArabic", () => {
  it("keeps a hadith of two sentences in one piece", () => {
    expect(runs(`Beliau bersabda: ${HADITH} (HR. Muslim)`)).toEqual([HADITH]);
  });

  it("keeps لا and the bracket with the verse they belong to", () => {
    expect(runs(`Beliau menulis: ${ADAB}.`)).toEqual([ADAB]);
  });

  it("joins a chapter path that is divided by slashes", () => {
    expect(runs("Adab al-'Alim — ومراعاة طالبه ودرسه / العاشر: isinya")).toEqual(["ومراعاة طالبه ودرسه / العاشر"]);
  });

  it("does not join two terms with Indonesian words between them", () => {
    expect(runs("الصبر (sabar) dan الشكر (syukur)")).toEqual(["الصبر", "الشكر"]);
  });

  it("leaves a lone ﷺ and text without Arabic alone", () => {
    expect(html("Rasulullah ﷺ mengingatkan kita")).toBe("Rasulullah ﷺ mengingatkan kita");
    expect(html("Tanpa Arab, 24 Desember.")).toBe("Tanpa Arab, 24 Desember.");
  });

  it("loses and adds no sign", () => {
    const text = `Awal ${HADITH} tengah (${ADAB}) akhir لا ﷺ.`;
    expect(html(text).replace(/<[^>]+>/g, "")).toBe(text);
  });
});

describe("Article", () => {
  const palette = { bgLight: "", bgMid: "", bgDeep: "", accent: "", accentDeep: "", soft: "", quoteBg: "", quoteBorder: "" };
  const page = (article: string) =>
    renderToStaticMarkup(createElement(Article, { article, qa: [], palette, qaLabel: "" }));

  it("sets an Arabic paragraph as one right-to-left block", () => {
    const out = page(`Beliau bersabda:\n\n${HADITH}\n\n"Seorang Muslim adalah saudara bagi Muslim lainnya."`);
    const block = out.match(/<p dir="rtl"[^>]*>(.*?)<\/p>/);
    expect(block?.[1]).toBe(HADITH);
    expect(out).not.toContain("<bdi");
  });

  it("keeps Indonesian prose left to right", () => {
    expect(isArabicParagraph(`Dalam hadits itu Rasulullah ﷺ bersabda, ${HADITH.slice(0, 40)}, lalu beliau menunjuk ke dada beliau tiga kali di depan para sahabat.`)).toBe(false);
  });
});
