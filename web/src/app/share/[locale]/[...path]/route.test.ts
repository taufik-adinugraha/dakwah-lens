import { expect, it, vi } from "vitest";

const text = vi.hoisted(() => vi.fn(async (_: string, path: string) => (path === "kitab" ? { title: "Pustaka Kitab" } : null)));
const draw = vi.hoisted(() => vi.fn(async () => Buffer.from("png")));
vi.mock("@/lib/share-picture-text", () => ({ pictureText: text }));
vi.mock("@/lib/share-picture", () => ({ drawPicture: draw }));

const { GET } = await import("./route");
const get = (locale: string, ...path: string[]) => GET(new Request("http://x"), { params: Promise.resolve({ locale, path }) });

it("answers with the page's picture, drawn once", async () => {
  for (let i = 0; i < 2; i++) {
    const res = await get("id", "kitab.png");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(await res.text()).toBe("png");
  }
  expect(draw).toHaveBeenCalledTimes(1);
});

it("draws nothing for an address that is no page of ours", async () => {
  draw.mockClear();
  for (const [locale, ...path] of [["id", "kitab"], ["id", "bebas.png"], ["id", ".png"], ["xx", "kitab.png"], ["id", "kitab", "x.png"]]) {
    expect((await get(locale, ...path)).status, path.join("/")).toBe(404);
  }
  expect(draw).not.toHaveBeenCalled();
});
