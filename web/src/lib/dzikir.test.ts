import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { DUAS } from "./doa";
import { DOA_MEDIA } from "./doa-voice";
import { DZIKIR_UPDATED, dzikirOf, OLD_PLACES, placeOfDzikir, RECITER_MEDIA, TIMES } from "./dzikir";

const all = TIMES.map((time) => ({ time, list: dzikirOf(time) }));
const letters = (t: string) => t.normalize("NFC").replace(/[^\u0621-\u064a]/g, "");

describe("the dzikir of the morning and of the evening", () => {
  it("are two lists in a fixed order, each with its counts", () => {
    const counts = all.map(({ list }) => list.map(({ id, times }) => `${id} ${times}`));
    expect(counts[0]).toHaveLength(20);
    expect(counts[1]).toHaveLength(16);
    const begin = [
      "ayat-kursi 1",
      "al-ikhlas 3",
      "al-falaq 3",
      "an-nas 3",
      "sayyidul-istighfar 1",
      "al-mulku-lillah 1",
    ];
    for (const list of counts) expect(list.slice(0, 6)).toEqual(begin);
    expect(counts[0].slice(-3)).toEqual(["tahlil 100", "tasbih 100", "istighfar 100"]);
    expect(counts[1].slice(-2)).toEqual(["kalimat-tammat 3", "tasbih 100"]);
  });

  it("say morning in the morning and evening in the evening", () => {
    const said = (time: number, id: string) => letters(all[time].list.find((d) => d.id === id)!.arabic!);
    for (const id of ["al-mulku-lillah", "allahumma-bika"]) expect(said(0, id)).not.toBe(said(1, id));
    expect(said(0, "al-mulku-lillah")).toMatch(/^أصبحناوأصبحالملك.*هذااليوم/);
    expect(said(1, "al-mulku-lillah")).toMatch(/^أمسيناوأمسىالملك.*هذهالليلة/);
    expect(said(0, "allahumma-bika")).toMatch(/^اللهمبكأصبحنا.*النشور$/);
    expect(said(1, "allahumma-bika")).toMatch(/^اللهمبكأمسينا.*المصير$/);
  });

  it("have for every entry its words, a meaning, a source and a sound", () => {
    for (const { time, list } of all)
      for (const d of list) {
        const what = `${time} ${d.id}`;
        expect(!!d.arabic, what).toBe(!d.verses);
        if (d.arabic) expect(d.latin, what).toBeTruthy();
        expect(d.meaning.length, what).toBeGreaterThan(10);
        expect(d.told || d.sources.length, what).toBeTruthy();
        expect(d.voice.files.length, what).toBeGreaterThan(0);
      }
  });

  it("have the verses read by a reciter, each verse with its own file, and nothing else by him", () => {
    for (const { list } of all)
      for (const d of list) {
        expect(
          d.voice.files.every((f) => f.startsWith(d.verses ? RECITER_MEDIA : DOA_MEDIA)),
          d.id,
        ).toBe(true);
        if (!d.verses) expect(d.voice.files).toHaveLength(1);
        else expect(d.voice.files).toHaveLength(d.verses.lines.length + (d.verses.opening ? 1 : 0));
      }
    const of = (id: string) => all[0].list.find((d) => d.id === id)!.voice;
    expect(of("ayat-kursi").files).toEqual([`${RECITER_MEDIA}002255.mp3`]);
    expect(of("an-nas").files.map((f) => f.slice(-10, -4))).toEqual([
      "001001",
      "114001",
      "114002",
      "114003",
      "114004",
      "114005",
      "114006",
    ]);
    expect(of("hasbiyallah")).toEqual({ files: [`${RECITER_MEDIA}009129.mp3`], from: 3.18 });
  });

  it("take over the library's own text where a du'a stands there too", () => {
    const library = new Set(DUAS.map((d) => d.arabic));
    for (const id of ["sayyidul-istighfar", "fathiras-samawat"])
      expect(library.has(all[0].list.find((d) => d.id === id)!.arabic!), id).toBe(true);
    expect(library.has(all[1].list.find((d) => d.id === "kalimat-tammat")!.arabic!)).toBe(true);
  });

  it("have a place for every old link, and the place is there", () => {
    for (const [old, place] of Object.entries(OLD_PLACES)) {
      const [, time, id] = /^\/doa\/dzikir-(pagi|petang)#(.+)$/.exec(place)!;
      expect(
        dzikirOf(time as "pagi").map((d) => d.id),
        old,
      ).toContain(id);
    }
    expect(placeOfDzikir("muslim-2708a")).toBe("/doa/dzikir-petang#kalimat-tammat");
    expect(placeOfDzikir("riyadhus-shalihin-1453-2")).toBe("/doa/dzikir-petang#allahumma-bika");
  });

  it("pin the data's hash to DZIKIR_UPDATED", () => {
    const file = fileURLToPath(new URL("../data/dzikir.json", import.meta.url));
    expect(existsSync(file)).toBe(true);
    expect({ sha: createHash("sha256").update(readFileSync(file)).digest("hex"), updated: DZIKIR_UPDATED }).toEqual({
      sha: "461a67b57e688f8f76e655377171cb6d521ccda1d516b5e5a2e700bcb5b09cbc",
      updated: "2027-01-02",
    });
  });
});
