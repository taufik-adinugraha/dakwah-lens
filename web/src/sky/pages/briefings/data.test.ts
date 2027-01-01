import { describe, expect, it, vi } from "vitest";

import type { BriefingHub, HubTheme } from "@/lib/briefing-hub";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));

const { materials } = await import("./data");
const { BRIEFING_GROUPS } = await import("@/lib/briefing-data");

const at = new Date("2026-12-31T09:00:00+07:00");
const theme = (themeGroup: string): HubTheme => ({
  themeGroup,
  href: "/briefings/x",
  parts: [],
  posts: null,
  sentiment: null,
  threads: null,
});
const page = (groups: string[], { start = {}, days = 0 }: { start?: BriefingHub["start"]; days?: number } = {}) => {
  const rows = new Map(groups.map((g) => [g, { themeGroup: g, generatedAt: at }]));
  return materials({
    edition: rows,
    latest: rows,
    special: [],
    hub: { themes: groups.map(theme), start, fiqh: null, tafsir: null },
    overview: null,
    now: at.getTime() + days * 24 * 60 * 60 * 1000,
    listedDays: 10,
    day: (d) => d.toISOString().slice(0, 10),
  });
};

describe("materials", () => {
  it("opens with the theme of the week's khutbah, the rest in their usual order", () => {
    const groups = BRIEFING_GROUPS.slice(0, 5);
    const { themes, start } = page([...groups], { start: { khutbah: groups[3], kultum: groups[1] } });
    expect(themes.map((t) => t.group)).toEqual([groups[3], groups[0], groups[1], groups[2], groups[4]]);
    expect(start).toEqual({ khutbah: 0, kultum: 2, kisah: 0 });
  });

  it("has places for five; the others of a full edition keep their briefing and their date", () => {
    const last = BRIEFING_GROUPS.at(-1)!;
    const { themes, others } = page([...BRIEFING_GROUPS], { start: { khutbah: last } });
    expect(themes).toHaveLength(5);
    expect(themes[0].group).toBe(last);
    expect(others).toHaveLength(BRIEFING_GROUPS.length - 5);
    expect(others.every((o) => o.date && o.href.startsWith("/briefings/2026-12-31-"))).toBe(true);
  });

  it("leads a theme without any briefing to its page", () => {
    const { others } = page([BRIEFING_GROUPS[0]]);
    expect(others[0]).toMatchObject({ date: null, href: expect.stringMatching(/^\/groups\//) });
  });

  it("counts an edition as this week's for eight days", () => {
    expect(page([BRIEFING_GROUPS[0]], { days: 7 }).thisWeek).toBe(true);
    expect(page([BRIEFING_GROUPS[0]], { days: 9 }).thisWeek).toBe(false);
    expect(page([]).thisWeek).toBe(false);
  });
});
