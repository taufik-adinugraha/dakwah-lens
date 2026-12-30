import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));

const { briefingProps, periodOf, referencesOf, weeksOf, withVerses } = await import("./data");

const at = (date: string) => new Date(`${date}T09:00:00+07:00`);
const stats = (posts: number, negative = 30) => ({
  totals: { posts_7d: posts, posts_prev_7d: 100, delta_pct: 0 },
  sentiment: {
    current_pct_negative: negative,
    current_pct_neutral: 40,
    current_pct_positive: 100 - 40 - negative,
    baseline_pct_negative: 35,
    delta_pp_negative: 0,
  },
});
const TEXT = `## Ringkasan Eksekutif

Contoh.

## Numerik & Tren Pekan Ini

Contoh angka.

## Strategi & Aksi Dakwah

### Khutbah Jumat — "Contoh Judul"

Isi.

### Mahasiswa: Poster Artikel & Diskusi — "Contoh Artikel"

Isi.
`;
const row = (more: object = {}) =>
  ({
    generatedAt: at("2026-12-24"),
    periodStart: at("2026-12-17"),
    periodEnd: at("2026-12-24"),
    themeGroup: "Sosial & Keluarga",
    occasionSlug: null,
    headlineStats: stats(175),
    summaryMd: TEXT,
    summaryMdEn: null,
    daleelRefs: null,
    adhkarRefs: null,
    ...more,
  }) as unknown as Parameters<typeof briefingProps>[0]["row"];
const link = (themeGroup: string, slug: string, date = "2026-12-24") => ({ themeGroup, slug, generatedAt: at(date) });
const propsOf = (more: object = {}, locale = "id") =>
  briefingProps({
    row: row(more),
    navigation: {
      peers: new Map([
        ["Sosial & Keluarga", link("Sosial & Keluarga", "2026-12-24-sosial-keluarga")],
        ["Teknologi & AI", link("Teknologi & AI", "2026-12-24-teknologi-ai")],
        ["Fiqh Pekan Ini", link("Fiqh Pekan Ini", "2026-12-24-fiqh-pekan-ini")],
        ["Kalender Islam", link("Kalender Islam", "2026-12-24-kalender-islam")],
      ]),
      previous: link("Sosial & Keluarga", "2026-12-18-sosial-keluarga", "2026-12-18"),
      next: null,
    },
    weeks: [],
    locale,
    site: "https://contoh.id",
    older: false,
    day: (date, options) => date.toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", ...options }),
  });

describe("what the page of a briefing gets", () => {
  it("sets the kept Arabic beside a verse quoted whole, never beside a part of one", () => {
    const ref = { corpus: "quran", citation: "QS. Contoh: 1", arabic: "نص", translation_id: "Kalimat satu, kalimat dua.", translation_en: "" };
    const evidence = (quote: string, source = "QS. Contoh: 1") => [{ source, arabic: "", quote, note: "" }];
    const arabic = (e: ReturnType<typeof evidence>) => withVerses(e, [ref as never])[0].arabic;
    expect(arabic(evidence("Kalimat satu, kalimat dua"))).toBe("نص");
    expect(arabic(evidence("Kalimat satu"))).toBe("");
    expect(arabic(evidence("Kalimat satu, kalimat dua.", "QS. Contoh: 2"))).toBe("");
  });

  it("names each piece with its page: the students' article has a room, the others their text", () => {
    const { pieces, poster, period, url } = propsOf();
    expect(pieces).toEqual([
      { part: "khutbah", title: "Contoh Judul", href: "/d/2026-12-24-sosial-keluarga/khutbah" },
      { part: "genz", title: "Contoh Artikel", href: "/m/2026-12-24-sosial-keluarga" },
    ]);
    expect(poster?.pdf).toContain("/api/briefings/2026-12-24-sosial-keluarga/flyer?variant=poster&format=pdf");
    expect(period).toBe("17–24 Desember 2026");
    expect(url).toBe("https://contoh.id/id/d/2026-12-24-sosial-keluarga");
  });

  it("leads to the others of the week, not to itself or to a holiday whose address isn't known here", () => {
    const { others } = propsOf();
    expect(others.peers.map((p) => p.href)).toEqual([
      "/briefings/2026-12-24-teknologi-ai",
      "/briefings/2026-12-24-fiqh-pekan-ini",
    ]);
    expect(others.previous).toEqual({ href: "/briefings/2026-12-18-sosial-keluarga", date: "18 Desember 2026" });
  });

  it("gives a holiday its own name and day, and no earlier edition", () => {
    const props = propsOf({
      themeGroup: "Kalender Islam",
      occasionSlug: "isra-mikraj-1448",
      headlineStats: { occasion_name: "Isra Mikraj 1448", gregorian_date: "2027-01-05" },
      summaryMd: "## Latar\n\nCerita.",
    });
    expect(props.name).toBe("Isra Mikraj 1448");
    expect(props.period).toBe("5 Januari 2027");
    expect(props.briefing).toBe("2026-12-24-isra-mikraj-1448");
    expect(props.others.previous).toBeNull();
    expect(props).toMatchObject({ numbers: null, weeks: [], posts: null, pieces: [], flyers: [], poster: null });
  });

  it("says when only the Indonesian text exists", () => {
    expect(propsOf({}, "en").onlyIndonesian).toBe(true);
    expect(propsOf({ summaryMdEn: "## Executive Summary\n\nText." }, "en")).toMatchObject({
      onlyIndonesian: false,
      chapters: { summary: "Text." },
    });
  });
});

describe("the weeks before", () => {
  const week = (end: string, posts: number) => ({
    periodStart: new Date(at(end).getTime() - 7 * 86_400_000),
    periodEnd: at(end),
    headlineStats: stats(posts),
  });

  it("stand from the oldest to this one, each with its days", () => {
    const { weeks, weeksInRow } = weeksOf([week("2026-12-10", 3), week("2026-12-03", 2), week("2026-11-26", 1)], "id");
    expect(weeks.map((w) => [w.label.join(" "), w.posts])).toEqual([
      ["19–26 Nov", 1],
      ["26 Nov – 3 Des", 2],
      ["3–10 Des", 3],
    ]);
    expect(weeksInRow).toBe(true);
  });

  it("aren't called weeks in a row with one missing, and don't show with fewer than three", () => {
    expect(weeksOf([week("2026-12-24", 3), week("2026-12-10", 2), week("2026-12-03", 1)], "id").weeksInRow).toBe(false);
    expect(weeksOf([week("2026-12-24", 3), week("2026-12-17", 2)], "id").weeks).toEqual([]);
    expect(weeksOf([{ ...week("2026-12-24", 3), headlineStats: null }], "id").weeks).toEqual([]);
  });

  it("have blanks around the dash only between two whole dates", () => {
    expect(periodOf(at("2026-12-28"), at("2027-01-04"), "id", { day: "numeric", month: "long", year: "numeric" })).toBe(
      "28 Desember 2026 – 4 Januari 2027",
    );
  });
});

describe("the passages", () => {
  const ref = (more: object) => more as unknown as NonNullable<Parameters<typeof referencesOf>[0][number]>[number];

  it("come once each, in the reader's language, or in the one there is", () => {
    const refs = referencesOf(
      [
        [
          ref({
            citation: "Contoh 1",
            corpus: "contoh",
            arabic: "",
            translation_id: "satu [bagian chunk 3]",
            translation_en: "one",
          }),
        ],
        [ref({ citation: "contoh  1.", translation_id: "lagi" }), ref({ citation: "Contoh 2", translation_en: "two" })],
        null,
      ],
      new Map([["contoh 2", "sebabnya"]]),
      "id",
    );
    expect(refs).toEqual([
      {
        source: "Contoh 1",
        grade: null,
        arabic: "",
        translation: "satu",
        language: "id",
        other: "one",
        markdown: true,
        about: "",
        note: "",
      },
      {
        source: "Contoh 2",
        grade: null,
        arabic: "",
        translation: "two",
        language: "en",
        other: "",
        markdown: false,
        about: "",
        note: "sebabnya",
      },
    ]);
  });

  it("of the classics say what they are about, in the words of their translation", () => {
    const about = (translation_id: string) =>
      referencesOf([[ref({ citation: "Contoh 1", corpus: "contoh", translation_id })]], new Map(), "id")[0].about;
    expect(about("### Nau' Kedelapan: Berakhlak Mulia\n\nIsi.")).toBe("Berakhlak Mulia");
    expect(about("## Lanjutan Nau' 5 — Hari **Terbaik**\n\nIsi.")).toBe("Hari Terbaik");
    expect(about("## Bab 50 — Tentang Penghidupan\n\nIsi.")).toBe("Tentang Penghidupan");
    expect(about("Tanpa judul.")).toBe("");
  });
});
