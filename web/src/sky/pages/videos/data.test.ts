import { describe, expect, it } from "vitest";

import { CURATED, type MediaVideo } from "@/lib/media-videos";
import { SERIES } from "@/lib/video";
import { filmOf } from "@/sky/films";

import { examples, finds, ON_THE_LINE, plain, searchText } from "./data";

const found = (typed: string) => CURATED.filter((v) => finds(searchText(v), typed)).map((v) => v.title);

describe("the search in the videos", () => {
  it("looks in the title, the blurb, the place and the topics", () => {
    for (const typed of ["Hajar Aswad", "madinah", "banjir", "bukhari"]) expect(found(typed), typed).not.toEqual([]);
    expect(found("kata yang tidak ada di mana pun")).toEqual([]);
  });

  it("does not mind capitals, accents, apostrophes and the order of words", () => {
    expect(plain("Ka’bah, Ka'bah, KABAH, Ka‘bah")).toBe("kabah, kabah, kabah, kabah");
    expect(found("aswad hajar")).toEqual(found("Hajar Aswad"));
    expect(found("  zamzam ").length).toBe(found("Zamzam").length);
  });

  it("shows only examples that find something", () => {
    expect(examples(CURATED).length).toBeGreaterThan(3);
    for (const word of examples(CURATED)) expect(found(word), word).not.toEqual([]);
    expect(examples([])).toEqual([]);
  });
});

describe("the gallery", () => {
  it("has every series on the line once", () => {
    expect([...ON_THE_LINE].sort()).toEqual([...SERIES].sort());
  });

  it("sends the browser neither blurbs nor dates", () => {
    const video: MediaVideo = CURATED[0];
    expect(filmOf(video)).not.toHaveProperty("blurb");
    expect(filmOf(video)).not.toHaveProperty("published");
    expect(filmOf(video)).toMatchObject({ youtubeId: video.youtubeId, title: video.title, shape: video.shape });
  });
});
