import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  DOA_LIBRARY_UPDATED,
  DUAS,
  TOPICS,
  duaAnchor,
  duasForTopic,
  hrCitation,
} from "./doa";

const webPath = fileURLToPath(new URL("../data/dua-library.json", import.meta.url));
const apiPath = fileURLToPath(
  new URL("../../../api/src/api/data/dua_library.json", import.meta.url),
);

type Entry = {
  citation: string;
  corpus: string;
  arabic: string;
  translation_id: string;
  tags?: string[];
};

describe("du'a library (web copy)", () => {
  // The same check as scripts/check-doa-parity.mjs, in the suite the deploy
  // runs. The script existed but nothing ran it: #190 dropped two du'a from
  // the API copy on 2026-12-10 and the /doa pages kept publishing them.
  it("matches the API copy on every shared field, by position", () => {
    const api = JSON.parse(readFileSync(apiPath, "utf8")) as Entry[];
    expect(DUAS.length).toBe(api.length);
    api.forEach((a, i) => {
      const w = DUAS[i];
      expect({ i, citation: w.citation, corpus: w.corpus }).toEqual({
        i,
        citation: a.citation,
        corpus: a.corpus,
      });
      expect(w.arabic).toBe(a.arabic);
      expect(w.translation_id).toBe(a.translation_id);
      expect(w.tags ?? []).toEqual(a.tags ?? []);
    });
  });

  it("transliterates every du'a", () => {
    expect(DUAS.filter((d) => !d.transliteration?.trim())).toEqual([]);
  });

  // The sitemap's lastmod for /doa comes from DOA_LIBRARY_UPDATED. Changing
  // the data means bumping the date and this hash together.
  it("pins the data's hash to DOA_LIBRARY_UPDATED", () => {
    const sha = createHash("sha256").update(readFileSync(webPath)).digest("hex");
    expect({ sha, updated: DOA_LIBRARY_UPDATED }).toEqual({
      sha: "5890349ccf2225736ac3d51e02eb33228be9d110188747df424ea158b670e473",
      updated: "2026-12-11",
    });
  });

  it("gives every du'a a unique anchor", () => {
    const anchors = DUAS.map(duaAnchor);
    expect(anchors.every((a) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a))).toBe(true);
    expect(new Set(anchors).size).toBe(DUAS.length);
  });

  it("formats citations the way readers search them", () => {
    const by = (c: string) => DUAS.find((d) => d.citation === c)!;
    expect(hrCitation(by("Sahih al-Bukhari 428"))).toBe("HR. Bukhari no. 428");
    expect(duaAnchor(by("Sahih al-Bukhari 428"))).toBe("bukhari-428");
    const muslim = DUAS.find((d) => d.corpus === "muslim")!;
    expect(hrCitation(muslim)).toMatch(/^HR\. Muslim no\. \d+[a-z]?$/);
  });

  it("publishes no empty topic", () => {
    for (const t of TOPICS) expect(duasForTopic(t.slug).length).toBeGreaterThan(0);
  });
});
