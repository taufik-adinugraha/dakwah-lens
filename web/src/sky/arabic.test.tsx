import { readFileSync } from "node:fs";
import { join } from "node:path";
import { brotliDecompressSync } from "node:zlib";
import { describe, expect, it } from "vitest";

import { closeTanwin, keepPauses, openTanwin } from "./arabic";
import { ArabicText } from "./ArabicText";
import { renderSky } from "./test/render";

// Signs by their numbers, not as Arabic text: what is checked here are the numbers.
const FATHATAN = "\u064B";
const DAMMATAN = "\u064C";
const KASRATAN = "\u064D";
const HIGH_MEEM = "\u06E2";
const LOW_MEEM = "\u06ED";

describe("the open tanwin", () => {
  it("is drawn as the one sign it has in the mushaf", () => {
    expect(openTanwin(`a${FATHATAN}${LOW_MEEM}b`)).toBe("a\u08F0b");
    expect(openTanwin(`a${DAMMATAN}${LOW_MEEM}b`)).toBe("a\u08F1b");
    expect(openTanwin(`a${KASRATAN}${HIGH_MEEM}b`)).toBe("a\u08F2b");
  });

  it("leaves a real iqlab, an ordinary tanwin and everything else alone", () => {
    for (const same of [
      `a${FATHATAN}${HIGH_MEEM}b`,
      `a${DAMMATAN}${HIGH_MEEM}b`,
      `a${KASRATAN}${LOW_MEEM}b`,
      `a${FATHATAN}b${DAMMATAN}c${KASRATAN}`,
      `a${LOW_MEEM}${HIGH_MEEM}`,
      "",
    ])
      expect(openTanwin(same)).toBe(same);
  });

  it("is in our Arabic font", () => {
    const has = letters(join(__dirname, "fonts/langit-arab.woff2"));
    for (const code of [0x08f0, 0x08f1, 0x08f2, 0x0671, 0x0621, 0xfdfa]) expect(has(code), code.toString(16)).toBe(true);
  });
});

describe("ArabicText", () => {
  it("says its language and direction, and shows the repaired text", () => {
    expect(renderSky(<ArabicText>{`a${KASRATAN}${HIGH_MEEM}`}</ArabicText>)).toBe(
      '<p class="ar" lang="ar" dir="rtl">a\u08F2</p>',
    );
    expect(renderSky(<ArabicText as="span" className="besar">{"a"}</ArabicText>)).toBe(
      '<span class="ar besar" lang="ar" dir="rtl">a</span>',
    );
  });

  it("keeps a pause mark on the line of the word before it, and gives a copy its plain space back", () => {
    const [pause, plain] = ["\u06D6", "a \u06D6 b"];
    expect(renderSky(<ArabicText as="span">{plain}</ArabicText>)).toContain(`>a\u00A0${pause} b<`);
    expect(closeTanwin(keepPauses(plain))).toBe(plain);
  });
});

/** Which letters a woff2 file has (its `cmap`). */
function letters(file: string): (code: number) => boolean {
  const b = readFileSync(file);
  let p = 48;
  const number = () => {
    let n = 0;
    for (;;) {
      const c = b[p++];
      n = (n << 7) | (c & 127);
      if (!(c & 128)) return n;
    }
  };
  const [GLYF, LOCA] = [10, 11];
  let before = 0;
  let at = -1;
  for (let i = 0; i < b.readUInt16BE(12); i++) {
    const flags = b[p++];
    const tag = flags & 63;
    if (tag === 63) p += 4;
    let size = number();
    const plain = tag === GLYF || tag === LOCA ? flags >> 6 === 3 : flags >> 6 === 0;
    if (!plain) size = number();
    if (tag === 0) at = before;
    before += size;
  }
  const x = brotliDecompressSync(b.subarray(p, p + b.readUInt32BE(20))).subarray(at);
  const ranges: [number, number][] = [];
  for (let i = 0; i < x.readUInt16BE(2); i++) {
    const o = x.readUInt32BE(8 + i * 8);
    if (x.readUInt16BE(o) === 4) {
      const n = x.readUInt16BE(o + 6) / 2;
      for (let s = 0; s < n; s++) ranges.push([x.readUInt16BE(o + 16 + n * 2 + s * 2), x.readUInt16BE(o + 14 + s * 2)]);
    } else if (x.readUInt16BE(o) === 12)
      for (let s = 0; s < x.readUInt32BE(o + 12); s++)
        ranges.push([x.readUInt32BE(o + 16 + s * 12), x.readUInt32BE(o + 20 + s * 12)]);
  }
  return (code) => ranges.some(([from, to]) => code >= from && code <= to);
}
