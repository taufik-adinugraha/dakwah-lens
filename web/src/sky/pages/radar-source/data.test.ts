import { expect, it, vi } from "vitest";

vi.mock("@/db", () => ({ db: {}, schema: {} }));
const { sourceData, sourceQuery, videoId } = await import("./data");

it("finds the video in every form of a YouTube address", () => {
  for (const url of ["https://www.youtube.com/watch?v=abcdefghi_1", "https://youtu.be/abcdefghi_1?t=3", "https://www.youtube.com/shorts/abcdefghi_1"])
    expect(videoId(url)).toBe("abcdefghi_1");
  expect(videoId("https://example.com/watch?v=short")).toBeNull();
  expect(videoId(null)).toBeNull();
});

it("orders the rising videos by what the last day brought, and keeps all their views beside it", () => {
  const video = (postId: string, viewsNow: number, delta: number, deltaPct: number) => ({
    postId, title: postId, channel: "Kanal", url: null, viewsNow, viewsThen: viewsNow - delta, delta, deltaPct,
  });
  const { rising } = sourceData(
    "youtube",
    sourceQuery("youtube", {}),
    null,
    { risingVideos: [video("old", 3_000_000, 97_000, 3.2), video("new", 189_000, 182_000, 96.3)], topEngaged: [], themeGroupReach: [], regions: [] },
    null,
  );
  expect(rising.map(({ title, views, all, share }) => [title, views, all, share])).toEqual([
    ["new", 182_000, 189_000, 96],
    ["old", 97_000, 3_000_000, 3],
  ]);
});
