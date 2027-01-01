import { describe, expect, it } from "vitest";

import { itemOf, type SavedRow } from "./data";

const row = (over: Partial<SavedRow>): SavedRow => ({
  id: "0b9e1f0c-1111-4222-8333-444455556666",
  kind: "kitab",
  refId: "bukhari-12",
  payload: { corpus: "bukhari", citation: "Sahih al-Bukhari 13", arabic: "نص", translation: "Artinya" },
  createdAt: new Date("2026-12-27T18:30:00Z"),
  ...over,
});
const inId = { locale: "id", whole: false } as const;

describe("a saved thing for the page", () => {
  it("keeps the text it was saved with, on the day of Jakarta", () => {
    const item = itemOf(row({}), inId);
    expect(item).toMatchObject({ kind: "kitab", when: "2026-12-28" });
    if (item?.kind !== "kitab") throw new Error("not a passage");
    expect(item.passage.saved).toBe(true);
    expect(item.passage.address).toBe("/kitab?q=Sahih+al-Bukhari+13");
    expect(JSON.stringify(item.passage)).toContain("Artinya");
  });

  it("links by the number in the database when there is no other, and not at all when there is none", () => {
    const saying = { corpus: "riyad", citation: "Bab sabar", arabic: "نص", translation: "" };
    const address = (refId: string) => {
      const item = itemOf(row({ refId, payload: saying }), inId);
      return item?.kind === "kitab" ? item.passage.address : undefined;
    };
    expect(address("riyad-77")).toBe("/kitab?buka=riyad-77");
    expect(address("riyad:Bab sabar")).toBe("");
  });

  it("shows the beginning of a long passage, and all of it when it is opened by itself", () => {
    const long = row({ payload: { corpus: "tafsir", citation: "Tafsir", arabic: "", translation: "Satu kalimat. ".repeat(600) } });
    const size = (whole: boolean) => JSON.stringify(itemOf(long, { locale: "id", whole })).length;
    expect(size(false)).toBeLessThan(5000);
    expect(size(true)).toBeGreaterThan(8000);
  });

  it("takes a post's address only when it is a web address", () => {
    const post = (url: string) => itemOf(row({ kind: "post", payload: { platform: "X", author: "@nama", text: "a  b", url } }), inId);
    expect(post("https://x.com/1")).toMatchObject({ author: "nama", text: "a b", url: "https://x.com/1", platform: "x" });
    expect(post("javascript:alert(1)")).toMatchObject({ url: "" });
  });

  it("leaves out what it does not know", () => {
    expect(itemOf(row({ kind: "flyer" }), inId)).toBeNull();
    expect(itemOf(row({ payload: { corpus: "unknown" } }), inId)).toBeNull();
    expect(itemOf(row({ payload: null }), inId)).toBeNull();
  });
});
