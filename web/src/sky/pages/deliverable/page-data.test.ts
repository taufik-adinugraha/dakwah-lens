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

  it("says in its title what it is, in the words people search with, and a khutbah for which Friday", async () => {
    row.current = { ...saved(0), generatedAt: new Date("2026-12-31T04:00:00+07:00") };
    const khutbah = await deliverableMetadata("id", "x", "khutbah");
    expect(khutbah.title).toBe("Khutbah Jumat 1 Januari 2027: Contoh Judul");
    expect(khutbah.openGraph?.title).toBe(khutbah.title);
    expect(khutbah.description).toMatch(/^Naskah khutbah Jumat, 31 Desember 2026, lengkap dengan dalilnya\. Contoh paragraf/);
    // An occasion is saved long before its day: no Friday in the title.
    row.current = { ...row.current, occasionSlug: "isra-mikraj-1448" };
    expect((await deliverableMetadata("id", "x", "khutbah")).title).toBe("Khutbah Jumat: Contoh Judul");
    row.current = { ...saved(1), summaryMd: '### Artikel 1 — "Hajar Aswad Dicium karena Mengikuti Nabi ﷺ"\n\nIsi artikel.' };
    expect((await deliverableMetadata("id", "x", "artikel-1")).title).toBe("Artikel Fiqh: Hajar Aswad Dicium karena Mengikuti Nabi ﷺ");
    row.current = { ...saved(1), summaryMd: "### Khutbah Jumat\n\nTanpa judul." };
    expect((await deliverableMetadata("id", "x", "khutbah")).title).toBe("Khutbah Jumat");
  });

  it("has a name for every kind of piece", async () => {
    const { DELIVERABLE_HEADING_PATTERNS } = await import("@/lib/briefing-data");
    for (const part of Object.keys(DELIVERABLE_HEADING_PATTERNS)) {
      if (/-\d$/.test(part)) continue;
      expect(id.Share, part).toHaveProperty(`title_${part}`);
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
    // The one chosen for the week stays in the index (lib/briefing-listing.ts isKeptInSearch); its neighbours do not.
    vi.useFakeTimers({ now: new Date("2027-03-01T12:00:00+07:00") });
    row.current = { ...saved(30), headlineStats: { hub_pick: { khutbah: {} } } };
    expect((await deliverableMetadata("id", "ekonomi-bisnis", "khutbah")).robots).toBeUndefined();
    expect((await deliverableMetadata("id", "ekonomi-bisnis", "kultum")).robots).toEqual({ index: false, follow: true });
    vi.useRealTimers();
    for (const meta of [listed, older])
      expect(String(meta.alternates?.canonical)).toMatch(/\/d\/\d{4}-\d\d-\d\d-ekonomi-bisnis\/khutbah$/);
  });
});
