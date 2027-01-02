import { describe, expect, it } from "vitest";

import recordings from "@/data/doa-suara.json";

import { anchorsOf, duasForTopic, PUBLISHED } from "./doa";
import { DOA_MEDIA, doaVoice } from "./doa-voice";
import { recordedDzikir } from "./dzikir";

/** What each recording was read from: a du'a of the library, or a text of the two lists of dzikir. */
const textOf = new Map([...PUBLISHED.map((d) => [anchorsOf(d)[0], d.arabic] as const), ...recordedDzikir()]);
/** Only the letters, so that a vowel sign more or less hides nothing. */
const letters = (t: string) =>
  t
    .normalize("NFC")
    .replace(/[^\u0621-\u064a]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي");

describe("the recordings of the du'a", () => {
  it("belong to a du'a of the site, and were read from the very text it shows", () => {
    for (const [anchor, { file }] of Object.entries(recordings)) {
      const arabic = textOf.get(anchor)!;
      expect(arabic, anchor).toBeDefined();
      expect(doaVoice(anchor, arabic), anchor).toBe(DOA_MEDIA + file);
      expect(doaVoice(anchor, `${arabic} `), anchor).toBeUndefined();
      expect(file).toMatch(new RegExp(`^${anchor}\\.[0-9a-f]{10}\\.mp3$`));
    }
  });

  it("never have an AI voice read a du'a that is made of words of the Qur'an", () => {
    const VERSES = [
      "قل هو الله احد",
      "قل اعوذ برب",
      "ربنا اتنا في الدنيا حسنة",
      "سبحان الذي سخر لنا هذا",
      "انا لله وانا اليه راجعون",
      "وجهت وجهي للذي فطر",
      "ربنا لا تزغ قلوبنا",
      "ربنا ظلمنا انفسنا",
      "حسبنا الله ونعم الوكيل",
      "لا اله الا انت سبحانك اني كنت",
      "الله لا اله الا هو الحي القيوم",
      "حسبي الله لا اله الا هو",
    ].map(letters);
    for (const anchor of Object.keys(recordings)) {
      const text = letters(textOf.get(anchor)!);
      expect(
        VERSES.filter((v) => text.includes(v)),
        anchor,
      ).toEqual([]);
    }
  });

  it("are there for the whole of a topic or for none of it, but for the verses", () => {
    for (const [slug, silent] of [
      ["rezeki", []],
      ["sakit-syifa", []],
    ] as const)
      expect(
        duasForTopic(slug)
          .filter((d) => !doaVoice(anchorsOf(d)[0], d.arabic))
          .map((d) => anchorsOf(d)[0]),
      ).toEqual(silent);
  });
});
