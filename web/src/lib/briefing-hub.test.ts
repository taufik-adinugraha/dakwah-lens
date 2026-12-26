import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));

const { hubOf } = await import("./briefing-hub");
type Row = Parameters<typeof hubOf>[1][number];

const at = (wib: string) => new Date(`${wib}+07:00`);
const AYAT = "أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ";

const text = (name: string, { ayat = AYAT, flyer = true } = {}) => `## Ringkasan Eksekutif

Isi.

### Khutbah Jumat — "Khutbah ${name}"

#### Khutbah Pertama

Pekan ini kita mendengar kabar ${name} yang membuat banyak keluarga berpikir ulang tentang rumahnya. Kalimat **kedua** menjelaskannya.

### Kultum — "Kultum ${name}"

Ada satu kebiasaan kecil yang sering lewat begitu saja setelah salam, dan ia menunggu kita setiap hari.

${ayat}

**QS. Ar-Ra'd: 28** — "Ingatlah, hanya dengan mengingati Allah-lah hati menjadi tenteram."

### Kisah Pendek — "Kisah ${name}"

Sore itu seorang tamu datang ke rumah Ibnu Umar dengan membawa titipan yang tidak ia sangka.

### Pengajaran di Rumah — "Rumah ${name}"

Isi.

### Mahasiswa: Poster Artikel & Diskusi — "Diskusi ${name}"

Isi.
${flyer ? "\n## Pesan Flyer\n\nIsi." : ""}`;

const row = (themeGroup: string, over: Partial<Row> = {}): Row => ({
  themeGroup,
  generatedAt: at("2026-12-31T09:00:00"),
  summaryMd: text(themeGroup),
  picks: null,
  ...over,
});
const edition = (rows: Row[]) => rows.map(({ themeGroup, generatedAt }) => ({ themeGroup, generatedAt }));

describe("hubOf", () => {
  it("shows the picks of the week, with a quote only when the section says it word for word", () => {
    const rows = [
      row("Aqidah & Ibadah", { picks: { kultum: {} } }),
      row("Ekonomi & Bisnis", { picks: { kisah: { quote: "Kalimat yang tidak pernah ditulis." } } }),
      row("Sosial & Keluarga", { picks: { khutbah: { quote: "Kalimat kedua menjelaskannya." } } }),
    ];
    const hub = hubOf(edition(rows), rows);
    expect(hub.khutbah).toMatchObject({
      title: "Khutbah Sosial & Keluarga",
      href: "/d/2026-12-31-sosial-keluarga/khutbah",
      text: "Kalimat kedua menjelaskannya.",
    });
    expect(hub.kultum).toMatchObject({
      title: "Kultum Aqidah & Ibadah",
      passage: {
        cite: "QS. Ar-Ra'd: 28",
        arabic: AYAT,
        translation: "Ingatlah, hanya dengan mengingati Allah-lah hati menjadi tenteram.",
      },
    });
    expect(hub.kisah?.title).toBe("Kisah Ekonomi & Bisnis");
    expect(hub.kisah?.text).toMatch(/^Sore itu seorang tamu/);
  });

  it("without picks takes three different themes, and never cuts a long verse to fit", () => {
    const rows = [
      row("Aqidah & Ibadah", { summaryMd: text("Aqidah", { ayat: `${AYAT} `.repeat(12).trim() }) }),
      row("Hukum & Keadilan"),
      row("Kesehatan & Kehidupan"),
    ];
    const hub = hubOf(edition(rows), rows);
    expect(hub.kultum?.title).toBe("Kultum Kesehatan & Kehidupan");
    expect(hub.kisah?.title).toBe("Kisah Aqidah");
    // A khutbah that names no steps is not picked by itself.
    expect(hub.khutbah).toBeNull();
  });

  it("links every part a briefing has, and none it lacks", () => {
    const rows = [row("Teknologi & AI"), row("Ekonomi & Bisnis", { summaryMd: text("Ekonomi", { flyer: false }) })];
    const { themes } = hubOf(edition(rows), rows);
    const parts = Object.fromEntries(themes.map((t) => [t.themeGroup, t.parts]));
    expect(parts["Teknologi & AI"]).toEqual([
      { part: "khutbah", href: "/d/2026-12-31-teknologi-ai/khutbah" },
      { part: "kultum", href: "/d/2026-12-31-teknologi-ai/kultum" },
      { part: "kisah", href: "/d/2026-12-31-teknologi-ai/kisah" },
      { part: "home", href: "/d/2026-12-31-teknologi-ai/home" },
      { part: "genz", href: "/d/2026-12-31-teknologi-ai/genz" },
      { part: "flyer", href: "/flyers/public?topic=Teknologi%20%26%20AI" },
    ]);
    expect(parts["Ekonomi & Bisnis"].map((p) => p.part)).not.toContain("flyer");
  });

  it("keeps every theme and its link when the texts could not be read", () => {
    const hub = hubOf(edition([row("Teknologi & AI"), row("Hukum & Keadilan")]), []);
    expect(hub).toMatchObject({ khutbah: null, kultum: null, kisah: null, fiqh: null, tafsir: null });
    expect(hub.themes).toHaveLength(2);
    expect(hub.themes.find((t) => t.themeGroup === "Teknologi & AI")).toEqual({
      themeGroup: "Teknologi & AI",
      href: "/briefings/2026-12-31-teknologi-ai",
      title: null,
      parts: [],
    });
  });
});
