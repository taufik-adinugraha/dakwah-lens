/** The star of an ayah and its number, as on Belajar's front page and in its lists (components/Star.tsx). */
const f1 = (v: number) => v.toFixed(1);

/** The eight-pointed star of an ayah, in a box of 52 x 52. */
export function star(r = 24): string {
  const points = Array.from({ length: 16 }, (_, i) => {
    const q = i % 2 ? r * 0.8 : r;
    return `${f1(26 + q * Math.sin((i * Math.PI) / 8))} ${f1(26 - q * Math.cos((i * Math.PI) / 8))}`;
  });
  return `M${points.join("L")}Z`;
}

/** Arabic-Indic figures, as the mushaf numbers its ayat. */
export const arabicNumber = (n: number) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));

/** Ba with fathah, the mark of lesson zero: the vowel signs it starts with. By code point, so that no editor
 *  puts the letter and its sign in another order. */
export const BA_FATHAH = "\u0628\u064e";
