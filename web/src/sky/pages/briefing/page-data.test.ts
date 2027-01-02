import { readFileSync } from "node:fs";

import { isValidElement, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { routeFile } from "@/test/route-file";

const known = vi.hoisted(() => ({ row: null as null | Record<string, unknown> }));
vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));
vi.mock("next-intl/server", () => ({ setRequestLocale: () => {}, getTranslations: async () => (key: string) => key }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("404");
  },
}));
vi.mock("@/lib/briefing-data", async (original) => ({
  ...(await original<typeof import("@/lib/briefing-data")>()),
  getBriefingBySlug: async () => known.row,
  getBriefingNavigation: async () => ({ peers: new Map(), previous: null, next: null }),
  getBriefingWeeks: async () => {
    throw new Error("the database is busy");
  },
}));

const { BriefingPage } = await import("./page-data");
const { BriefingView } = await import("./View");

/** The props the page hands to its view. */
function shown(node: ReactElement): Record<string, unknown> {
  const find = (n: unknown): Record<string, unknown> | undefined => {
    if (Array.isArray(n)) return n.map(find).find(Boolean);
    if (!isValidElement<{ children?: unknown }>(n)) return undefined;
    return n.type === BriefingView ? n.props : find(n.props.children);
  };
  return find(node)!;
}

describe("the page of a briefing", () => {
  it("is the same at both addresses", () => {
    for (const rel of ["d/[brief]/page.tsx", "briefings/[id]/page.tsx"])
      expect(readFileSync(routeFile(rel), "utf8"), rel).toMatch(/return <BriefingPage /);
  });

  it("has a friendly word for a theme without a briefing, and a 404 for what doesn't exist", async () => {
    known.row = null;
    expect(shown(await BriefingPage({ locale: "id", id: "lingkungan-bencana" }))).toEqual({
      waiting: { theme: "lingkungan-bencana", group: "Lingkungan & Bencana" },
    });
    for (const id of ["2026-12-24-lingkungan-bencana", "2026-12-24-tidak-ada", "tidak-ada"])
      await expect(BriefingPage({ locale: "id", id })).rejects.toThrow("404");
  });

  it("stands without the weeks before when they can't be read", async () => {
    known.row = {
      generatedAt: new Date(),
      periodStart: new Date(Date.now() - 7 * 86_400_000),
      periodEnd: new Date(),
      themeGroup: "Sosial & Keluarga",
      occasionSlug: null,
      headlineStats: null,
      summaryMd: "## Ringkasan Eksekutif\n\nContoh.",
      summaryMdEn: null,
      daleelRefs: null,
      adhkarRefs: null,
    };
    expect(shown(await BriefingPage({ locale: "id", id: "sosial-keluarga" }))).toMatchObject({
      theme: "sosial-keluarga",
      older: false,
      weeks: [],
      chapters: { summary: "Contoh." },
    });
  });
});
