import { beforeEach, describe, expect, it, vi } from "vitest";

import id from "../../messages/id.json";
import { DELIVERABLE_HEADING_PATTERNS } from "@/lib/briefing-data";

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
    getTranslations: async ({ namespace }: { namespace?: string }) =>
      createTranslator({ locale: "id", messages: id, namespace: namespace as never }),
  };
});

const { briefingDescription, briefingMetadata, partLine } = await import("./briefing-metadata");
const { pictureText } = await import("./share-picture-text");

const BRIEFING = `## Ringkasan Eksekutif

Pekan ini **1.204 postingan** masuk ke tema ini.

## Numerik & Tren Pekan Ini

| Ukuran | Angka |
|---|---|
| Total | 1.204 |

## Tema Utama & Pola Yang Muncul

**Tepung yang naik, lapak yang berhitung.** Kabar yang paling jelas pekan ini datang dari dapur para pembuat makanan. Harga tepung naik lagi, dan pedagang kecil menghitung ulang ukuran serta harga jualannya supaya pembeli tidak pergi.

**Kedua.** Kalimat lain.

## Strategi & Aksi Dakwah

### Khutbah Jumat — "Nafkah Menurut Kemampuan, Hati Tetap Lapang"

Isi khutbah.

### Mahasiswa: Poster Artikel & Diskusi — "Judul"

Isi.
`;
const day = new Date("2026-12-24T03:00:00+07:00");

beforeEach(() => {
  row.current = { themeGroup: "Ekonomi & Bisnis", occasionSlug: null, generatedAt: day, summaryMd: BRIEFING, summaryMdEn: null };
});

describe("what stands under a shared briefing", () => {
  it("is the first theme with its whole sentence, not the figures", () => {
    expect(briefingDescription(BRIEFING)).toBe(
      "Tepung yang naik, lapak yang berhitung. Kabar yang paling jelas pekan ini datang dari dapur para pembuat makanan.",
    );
  });

  it("is the summary for a briefing without that section, and nothing for one without either", () => {
    const fiqh = "## Ringkasan Eksekutif\n\nPekan ini empat kabar mengantar kita ke empat persoalan fiqh yang dekat dengan rumah.\n\n## Artikel\n\nx";
    expect(briefingDescription(fiqh)).toBe("Pekan ini empat kabar mengantar kita ke empat persoalan fiqh yang dekat dengan rumah.");
    expect(briefingDescription("## Lain\n\nteks")).toBeNull();
  });

  it("is one fixed line for a part, with the date", async () => {
    expect(await partLine("id", "khutbah", day)).toBe("Naskah khutbah Jumat, 24 Desember 2026, lengkap dengan dalilnya.");
    for (const part of Object.keys(DELIVERABLE_HEADING_PATTERNS) as Array<keyof typeof DELIVERABLE_HEADING_PATTERNS>) {
      expect(await partLine("id", part, day)).toMatch(/^[A-Z].*, 24 Desember 2026, .*\.$/);
    }
  });

  it("goes with noindex once the briefing is no longer listed, at every address", async () => {
    row.current = { ...row.current, generatedAt: new Date("2026-06-01T05:00:00+07:00") };
    for (const part of [undefined, "khutbah"] as const) {
      expect((await briefingMetadata("id", "2026-06-01-ekonomi-bisnis", part)).robots).toEqual({ index: false, follow: true });
    }
    row.current = { ...row.current, generatedAt: new Date() };
    expect((await briefingMetadata("id", "x")).robots).toBeUndefined();
  });

  it("comes with the picture of that page", async () => {
    const meta = await briefingMetadata("id", "2026-12-24-ekonomi-bisnis");
    expect(meta.description).toMatch(/^Tepung yang naik/);
    expect(meta.openGraph?.images).toMatchObject([{ url: "/share/id/d/2026-12-24-ekonomi-bisnis.png", width: 1200, height: 630 }]);
    const part = await briefingMetadata("id", "2026-12-24-ekonomi-bisnis", "khutbah");
    expect(part.openGraph?.images).toMatchObject([{ url: "/share/id/d/2026-12-24-ekonomi-bisnis/khutbah.png" }]);
    expect(part.openGraph?.description).toBe("Naskah khutbah Jumat, 24 Desember 2026, lengkap dengan dalilnya.");
  });

  it("names the address with the date, also when it was opened as the newest of its theme", async () => {
    const meta = await briefingMetadata("id", "ekonomi-bisnis");
    expect(String(meta.alternates?.canonical)).toMatch(/\/d\/2026-12-24-ekonomi-bisnis$/);
    expect(meta.openGraph?.images).toMatchObject([{ url: "/share/id/d/2026-12-24-ekonomi-bisnis.png" }]);
  });
});

describe("the words on a picture", () => {
  it("are the page's own", async () => {
    expect(await pictureText("id", "home")).toEqual({ title: id.Landing.home_title });
    expect(await pictureText("id", "flyers/public")).toEqual({ title: "Galeri Flyer" });
    expect(await pictureText("id", "doa/ampunan")).toEqual({ title: "Doa Minta Ampunan" });
    expect(await pictureText("id", "groups/ekonomi-bisnis")).toEqual({ title: "Ekonomi & Bisnis" });
    expect(await pictureText("id", "d/2026-12-24-ekonomi-bisnis")).toEqual({
      title: "Ekonomi & Bisnis",
      line: "Bahan dakwah, 24 Desember 2026",
    });
    expect(await pictureText("id", "d/2026-12-24-ekonomi-bisnis/khutbah")).toEqual({
      title: "Nafkah Menurut Kemampuan, Hati Tetap Lapang",
      line: "Khutbah Jumat, 24 Desember 2026",
    });
  });

  it("are never taken from the address", async () => {
    for (const path of ["apa saja", "groups/bebas", "doa/bebas", "constructor", "groups/constructor", "d/x/bebas", "d/x/kisah", "d/x/khutbah/lagi", "d", "login"]) {
      expect(await pictureText("id", path), path).toBeNull();
    }
    row.current = null;
    expect(await pictureText("id", "d/2020-01-01-tidak-ada")).toBeNull();
  });
});
