import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import { BRIEFING_LISTED_DAYS } from "@/lib/briefing-listing";
import { routeFile } from "@/test/route-file";

import id from "../../../../messages/id.json";

const row = vi.hoisted(() => ({ current: null as null | Record<string, unknown> }));
vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));
vi.mock("@/lib/briefing-data", async (original) => ({
  ...(await original<typeof import("@/lib/briefing-data")>()),
  getBriefingBySlug: async () => row.current,
}));
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  return {
    setRequestLocale: () => {},
    getTranslations: async ({ namespace }: { namespace?: string }) =>
      createTranslator({ locale: "id", messages: id, namespace: namespace as never }),
  };
});

const { deliverableMetadata } = await import("./page-data");

const saved = (daysAgo: number) => ({
  generatedAt: new Date(Date.now() - daysAgo * 86_400_000),
  themeGroup: "Ekonomi & Bisnis",
  occasionSlug: null,
  headlineStats: null,
  summaryMd:
    '## Strategi & Aksi Dakwah\n\n### Khutbah Jumat — "Contoh Judul"\n\nContoh paragraf pertama yang cukup panjang untuk dibaca sebagai keterangan halaman ini.',
  summaryMdEn: null,
});

describe("the metadata of a piece", () => {
  it("is what both addresses take", () => {
    for (const rel of ["d/[brief]/[deliverable]/page.tsx", "briefings/[id]/[deliverable]/page.tsx"]) {
      expect(readFileSync(routeFile(rel), "utf8"), rel).toMatch(/return deliverableMetadata\(/);
    }
  });

  it("goes with noindex once its briefing is no longer listed, and names the shared address either way", async () => {
    row.current = saved(1);
    const listed = await deliverableMetadata("id", "ekonomi-bisnis", "khutbah");
    expect(listed.robots).toBeUndefined();
    expect(listed.title).toContain("Contoh Judul");
    row.current = saved(BRIEFING_LISTED_DAYS + 1);
    const older = await deliverableMetadata("id", "ekonomi-bisnis", "khutbah");
    expect(older.robots).toEqual({ index: false, follow: true });
    for (const meta of [listed, older])
      expect(String(meta.alternates?.canonical)).toMatch(/\/d\/\d{4}-\d\d-\d\d-ekonomi-bisnis\/khutbah$/);
  });
});
