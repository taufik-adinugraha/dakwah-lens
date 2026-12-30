/**
 * Where a long Indonesian word may be cut, so that a narrow line ends in a real hyphen ("Peme-rintahan") and never in the
 * middle of a syllable. A cut stands before the consonant that opens the next syllable; ng, ny, sy and kh are one
 * consonant. The ending -an keeps its stem ("Ling-kungan", never "Lingku-ngan"), peng- keeps its own letters, and at least
 * three letters stand on each side. A pair of years ("2026/2027") is cut after its stroke.
 */
export function softHyphens(text: string): string {
  return text.replace(/\p{L}{8,}/gu, (word) => {
    const units = word.match(/ng|ny|sy|kh|\p{L}/giu)!;
    const vowel = (unit: string) => /^[aeiou]$/i.test(unit);
    const stem = /an$/i.test(word) ? word.length - 3 : word.length - 2;
    const head = /^[pm]eng[aeiou]/i.exec(word)?.[0].length ?? 0;
    let out = "";
    let at = 0;
    let last = 0;
    units.forEach((unit, i) => {
      const next = units[i + 1];
      const opens = i > 0 && !vowel(unit) && next !== undefined && vowel(next) && /[aeiou]/i.test(word.slice(0, at));
      const natural = opens && at >= 3 && at - last > 1 && at < stem - (unit.length - 1);
      if (natural || (head > 0 && at === head - 1)) {
        out += "\u00ad";
        last = at;
      }
      out += unit;
      at += unit.length;
    });
    return out;
  }).replace(/(\d{4}\/)(?=\d{4})/g, "$1\u200b");
}
