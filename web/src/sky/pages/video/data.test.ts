import { describe, expect, it } from "vitest";

import { CURATED } from "@/lib/media-videos";
import places from "@/sky/places.json";

import { distance, journey, sourceParts } from "./data";

const makkah = [39.83, 21.42] as [number, number];
const jakarta = [106.83, -6.18] as [number, number];

describe("the line over the globe", () => {
  it("is as long as the way really is", () => {
    // Jakarta to Makkah in a straight line: about 7,900 km
    expect(distance(jakarta, makkah)).toBeGreaterThan(7700);
    expect(distance(jakarta, makkah)).toBeLessThan(8100);
    expect(distance(makkah, makkah)).toBe(0);
  });

  it("stands with every video that has a place, and with no other", () => {
    for (const v of CURATED) {
      const way = journey(v);
      expect(!!way, v.title).toBe(!!v.place && places.some(([id]) => id === v.place?.id));
      if (way) expect(way.km, v.title).toBeGreaterThan(99);
    }
    expect(journey({ youtubeId: "x" })).toBeNull();
    expect(journey({ youtubeId: "x", place: { id: "nowhere", name: "Nowhere" } })).toBeNull();
  });

  it("is drawn from Jakarta and rounded, unless the video tells of a journey itself", () => {
    const told = CURATED.map(journey).filter((way) => way?.told);
    expect(told.map((way) => [way?.from.name, way?.name, way?.km, way?.told])).toMatchInlineSnapshot(`
      [
        [
          "Makkah",
          "al-Ahsa",
          1000,
          "more_than",
        ],
        [
          "Makkah",
          "Habasyah",
          800,
          "about",
        ],
      ]
    `);
    for (const way of CURATED.map(journey))
      if (way && !way.told) {
        expect(way.from.name).toBe("Jakarta");
        expect(way.km % 100).toBe(0);
      }
  });
});

// 30 Dec 2026, owner's decision O10: the sources of a video stand under "Isinya", word for word as in our
// pinned comment; the verses and hadith in them open in the kitab library.
describe("the sources of a video", () => {
  const links = (line: string) => sourceParts(line).flatMap(({ text, kitab }) => (kitab ? [[text, kitab]] : []));

  it("makes each verse and each hadith number a link, and leaves the words as they are", () => {
    const line =
      "Sumber: HR. al-Bukhari no. 918, 3583-3585, HR. Muslim no. 49 & 2584, QS. Al-Isra': 44, Ibnu Katsir. Dalil: QS. Ali 'Imran: 31; HR. Muslim (Muqaddimah).";
    expect(sourceParts(line).map((p) => p.text).join("")).toBe(line);
    expect(links(line)).toEqual([
      ["HR. al-Bukhari no. 918", "HR. al-Bukhari no. 918"],
      ["3583-3585", "HR. al-Bukhari no. 3583"],
      ["HR. Muslim no. 49", "HR. Muslim no. 49"],
      ["2584", "HR. Muslim no. 2584"],
      ["QS. Al-Isra': 44", "QS. Al-Isra': 44"],
      ["QS. Ali 'Imran: 31", "QS. Ali 'Imran: 31"],
    ]);
  });

  it("knows every verse and hadith our videos name", () => {
    for (const { title, sources } of CURATED) {
      if (!sources) continue;
      expect(sources, title).not.toMatch(/https?:|@/);
      expect(sourceParts(sources).map((p) => p.text).join(""), title).toBe(sources);
      const plain = sourceParts(sources).filter((p) => !p.kitab).map((p) => p.text).join(" ");
      expect(plain, title).not.toMatch(/QS\.|HR\.(?! Muslim \(Muqaddimah\))/);
    }
  });
});
