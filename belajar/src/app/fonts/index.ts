import { Amiri } from "next/font/google";
import localFont from "next/font/local";

/**
 * The module's faces. Titles are set in Marcellus, everything else in Nunito Sans, Arabic in Amiri
 * (globals.css: --font-display, --font-body, --font-arabic).
 *
 * The Latin ones are files beside this one, so a build fetches nothing for them:
 *   marcellus-latin[-ext].woff2      Marcellus 1.000, Google Fonts' own subsets
 *   nunito-sans-latin[-ext].woff2    Nunito Sans 3.101 (variable, 200 to 1000), Google Fonts' own subsets
 *   nunito-sans-digits.woff2         the digits, "%" and "&" of Nunito Sans at a light weight, for titles
 * Both faces are under the SIL Open Font License 1.1 (OFL-Marcellus.txt, OFL-Nunito-Sans.txt); the digits
 * keep the name Nunito Sans, which has no reserved name.
 *
 * latin-ext holds the transliteration's letters (ā ī ū ḥ ṣ ḍ ṭ ẓ ṡ ż). Without it they fall back to a
 * system font, and qāla came out as "qaɫa" in a heading once (CI screenshot, 2026-11-03). Marcellus has
 * only some of them; the rest come from Nunito Sans. The browser fetches a file only for a page that uses
 * one of its letters (unicode-range), so only the two everyday files are preloaded.
 *
 * `adjustFontFallback` only on the last face of the row: its resized system font takes every letter, so
 * no face after it would ever be asked.
 */

const nunito = localFont({
  src: "./nunito-sans-latin.woff2",
  variable: "--font-nunito",
  weight: "200 1000",
  display: "swap",
  adjustFontFallback: "Arial",
  fallback: ["system-ui", "sans-serif"],
});
const nunitoExt = localFont({
  src: "./nunito-sans-latin-ext.woff2",
  variable: "--font-nunito-ext",
  weight: "200 1000",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-0130, U+0132-0151, U+0154-02BA, U+02BC, U+02BE-02BF, U+02C7-02CC, U+02DD, U+0300-0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20BD, U+2113",
    },
  ],
});
const marcellus = localFont({
  src: "./marcellus-latin.woff2",
  variable: "--font-marcellus",
  weight: "400",
  display: "swap",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212, U+2215",
    },
  ],
});
const marcellusExt = localFont({
  src: "./marcellus-latin-ext.woff2",
  variable: "--font-marcellus-ext",
  weight: "400",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    { prop: "unicode-range", value: "U+0100-0130, U+0132-0151, U+0154-017E, U+0192, U+01FC-01FF, U+1E80-1E85, U+1EF2-1EF3" },
  ],
});
const digits = localFont({
  src: "./nunito-sans-digits.woff2",
  variable: "--font-digits",
  weight: "400",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+0025-0026, U+0030-0039" }],
});

/** Arabic, unchanged (docs/belajar-research/senior-ux.md §3.1; the rules for its marks are in globals.css). */
const amiri = Amiri({
  variable: "--font-amiri",
  weight: ["400", "700"],
  subsets: ["arabic"],
  display: "swap",
});

/** The classes that put every face's variable on <html>. */
export const fontVariables = [nunito, nunitoExt, marcellus, marcellusExt, digits, amiri].map((f) => f.variable).join(" ");
