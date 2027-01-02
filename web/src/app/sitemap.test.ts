import { beforeEach, describe, expect, it, vi } from "vitest";

const known = vi.hoisted(() => ({ rows: [] as Record<string, unknown>[], broken: false }));
vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: async () => {
          if (known.broken) throw new Error("no database");
          return known.rows;
        },
      }),
    }),
  },
  schema: { briefings: {} },
}));
vi.mock("@/lib/media-videos", () => ({
  mediaVideos: async () => [{ youtubeId: "024Uq2NxWF4", published: "2026-12-30T22:46:38+00:00" }],
}));

const { default: sitemap } = await import("./sitemap");
const paths = async () => (await sitemap()).map(({ url }) => new URL(url).pathname);

vi.useFakeTimers({ now: new Date("2027-01-02T12:00:00+07:00") });
const weekly = {
  generatedAt: new Date("2026-12-31T04:00:00+07:00"),
  themeGroup: "Ekonomi & Bisnis",
  occasionSlug: null,
  headlineStats: { hub_pick: { khutbah: {} } } as unknown,
  hasEn: false,
};

beforeEach(() => {
  known.rows = [weekly];
  known.broken = false;
});

describe("the sitemap", () => {
  it("names each page once, all at the one Indonesian address", async () => {
    const all = await paths();
    expect(new Set(all).size).toBe(all.length);
    for (const path of all) expect(path).toMatch(/^\/(id(\/|$)|atlas\/$)/);
  });

  it("has a weekly briefing, its seven pieces and its room", async () => {
    const all = await paths();
    for (const path of ["/id/d/2026-12-31-ekonomi-bisnis", "/id/d/2026-12-31-ekonomi-bisnis/khutbah", "/id/m/2026-12-31-ekonomi-bisnis"])
      expect(all).toContain(path);
    expect(all.filter((p) => p.startsWith("/id/d/"))).toHaveLength(8);
    // The students' piece redirects to the room.
    expect(all).not.toContain("/id/d/2026-12-31-ekonomi-bisnis/genz");
  });

  it("has no page that says `noindex` itself", async () => {
    const all = await paths();
    for (const path of ["/id/media", "/id/radar", "/id/dashboard", "/id/saved", "/id/cari"]) expect(all).not.toContain(path);
  });

  it("keeps of an older briefing only the pieces that stay in the index", async () => {
    vi.setSystemTime(new Date("2027-02-20T12:00:00+07:00"));
    known.rows = [weekly, { ...weekly, themeGroup: "Fiqh Pekan Ini", headlineStats: null }, { ...weekly, themeGroup: "Hukum & Keadilan", headlineStats: null }];
    expect((await paths()).filter((p) => /^\/id\/[dm]\//.test(p))).toEqual([
      "/id/d/2026-12-31-ekonomi-bisnis/khutbah",
      ...[1, 2, 3, 4].map((n) => `/id/d/2026-12-31-fiqh-pekan-ini/artikel-${n}`),
    ]);
    vi.setSystemTime(new Date("2027-01-02T12:00:00+07:00"));
  });

  it("still opens without the database", async () => {
    known.broken = true;
    const all = await paths();
    expect(all).toContain("/id/khutbah-kultum");
    expect(all.some((p) => p.startsWith("/id/d/"))).toBe(false);
  });
});
