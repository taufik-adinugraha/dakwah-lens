import localFont from "next/font/local";

/* Letters of the sky pages, from our own files (fonts/, each with its licence; all SIL OFL 1.1).
 * Titles: Marcellus in one weight; its own figures go up and down, so every figure, percent sign and
 * ampersand comes from Nunito Sans. The three are one stack in styles/dasar.css (--judul), figures first. */

export const text = localFont({
  src: "../app/fonts/nunito-sans-latin.woff2",
  weight: "200 1000",
  variable: "--f-teks",
  display: "swap",
  adjustFontFallback: false,
});

export const titleFigures = localFont({
  src: "../app/fonts/nunito-sans-digits.woff2",
  variable: "--f-angka",
  display: "block",
  adjustFontFallback: false,
  declarations: [{ prop: "unicode-range", value: "U+25-26, U+30-39" }],
});

export const title = localFont({
  src: "../app/fonts/marcellus-latin.woff2",
  weight: "400",
  variable: "--f-judul",
  display: "block",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215",
    },
  ],
});

/** For names written with ā, ḥ, ṣ …: fetched only by a page that has one in a title. */
export const titleExtended = localFont({
  src: "../app/fonts/marcellus-latin-ext.woff2",
  weight: "400",
  variable: "--f-judul-luas",
  display: "block",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF",
    },
  ],
});

/** Arabic: Scheherazade New in a smaller cut of its own name. Fetched only by a page with Arabic. */
export const arabic = localFont({
  src: "../app/fonts/langit-arab.woff2",
  variable: "--f-arab",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const fontClasses = [text, titleFigures, title, titleExtended, arabic].map((f) => f.variable).join(" ");
