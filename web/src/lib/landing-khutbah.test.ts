import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));

const { weekKhutbahOf } = await import("./landing-khutbah");

const row = (themeGroup: string, wib: string, heading: string | null) => ({
  themeGroup,
  generatedAt: new Date(`${wib}+07:00`),
  summaryMd: `## Ringkasan Eksekutif\n\nIsi.\n\n${heading ? `### ${heading}\n\nMa'asyiral muslimin ...\n\n` : ""}### Kultum — "Judul Kultum Pekan Ini"\n\nIsi.`,
});

describe("weekKhutbahOf", () => {
  it("lists the khutbah newest first, with their own titles and pages", () => {
    const got = weekKhutbahOf([
      row("Ekonomi & Bisnis", "2026-12-24T05:10:00", 'Khutbah Jumat — "Nafkah Menurut Kemampuan"'),
      row("Sosial & Keluarga", "2026-12-24T06:40:00", 'Khutbah Jumat — "Rumah yang Berat, Dipikul Bersama"'),
    ]);
    expect(got).toEqual([
      {
        themeGroup: "Sosial & Keluarga",
        title: "Rumah yang Berat, Dipikul Bersama",
        href: "/d/2026-12-24-sosial-keluarga/khutbah",
      },
      {
        themeGroup: "Ekonomi & Bisnis",
        title: "Nafkah Menurut Kemampuan",
        href: "/d/2026-12-24-ekonomi-bisnis/khutbah",
      },
    ]);
  });

  it("leaves out a briefing without a khutbah, or whose khutbah has no title", () => {
    expect(
      weekKhutbahOf([
        row("Hukum & Keadilan", "2026-12-24T05:00:00", null),
        row("Teknologi & AI", "2026-12-24T05:00:00", "Khutbah Jumat"),
      ]),
    ).toEqual([]);
  });

  it("stops at five", () => {
    const many = Array.from({ length: 14 }, (_, i) =>
      row("Aqidah & Ibadah", `2026-12-24T05:${10 + i}:00`, `Khutbah Jumat — "Judul Khutbah ${i}"`),
    );
    expect(weekKhutbahOf(many).map((k) => k.title)).toEqual([13, 12, 11, 10, 9].map((i) => `Judul Khutbah ${i}`));
  });
});
