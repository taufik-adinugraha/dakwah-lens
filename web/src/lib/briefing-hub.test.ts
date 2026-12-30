import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {}, schema: {} }));

const { hubOf, threadsOf } = await import("./briefing-hub");
const { FIQH_GROUP, TAFSIR_GROUP } = await import("./briefing-data");
type Row = Parameters<typeof hubOf>[1][number];

const at = (wib: string) => new Date(`${wib}+07:00`);
const AYAT = "أَلَا بِذِكْرِ ٱللَّهِ تَطْمَئِنُّ ٱلْقُلُوبُ";

const text = (name: string, { ayat = AYAT, flyer = true } = {}) => `## Ringkasan Eksekutif

Dua benang merahnya: rumah yang memikul beban, dan **tangan** yang ikut meringankan.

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

**Poster Question:** "Kalau rumahmu ramai, siapa yang kamu ajak bicara?"
${flyer ? `\n## Pesan Flyer\n\n### Pesan Flyer 1 — Adab\n\n**Headline:** "Flyer ${name}"\n\nKalimat pembuka flyer ini cukup panjang.\n` : ""}`;

const row = (themeGroup: string, over: Partial<Row> = {}): Row => ({
  themeGroup,
  generatedAt: at("2026-12-31T09:00:00"),
  summaryMd: text(themeGroup),
  stats: null,
  picks: null,
  ...over,
});
/** One article of the week's Fiqh or Tafsir. */
const article = (kind: string, n: number, title: string, body: string) =>
  `### ${kind} ${n} — "${title}"\n\n${body}\n`;
const special = (themeGroup: string, summaryMd: string) => row(themeGroup, { summaryMd });
const edition = (rows: Row[]) => rows.map(({ themeGroup, generatedAt }) => ({ themeGroup, generatedAt }));

describe("hubOf", () => {
  it("begins with the pick of the week, and quotes only what the section says word for word", () => {
    const rows = [
      row("Aqidah & Ibadah", { picks: { kultum: {} } }),
      row("Ekonomi & Bisnis", { picks: { kisah: { quote: "Kalimat yang tidak pernah ditulis." } } }),
      row("Sosial & Keluarga", { picks: { khutbah: { quote: "Kalimat kedua menjelaskannya." } } }),
    ];
    const hub = hubOf(edition(rows), rows);
    expect(hub.start).toEqual({
      khutbah: "Sosial & Keluarga",
      kultum: "Aqidah & Ibadah",
      kisah: "Ekonomi & Bisnis",
    });
    const piece = (group: string, part: string) =>
      hub.themes.find((t) => t.themeGroup === group)!.parts.find((p) => p.part === part);
    expect(piece("Sosial & Keluarga", "khutbah")).toEqual({
      part: "khutbah",
      href: "/d/2026-12-31-sosial-keluarga/khutbah",
      title: "Khutbah Sosial & Keluarga",
      opening: "Kalimat kedua menjelaskannya.",
    });
    expect(piece("Ekonomi & Bisnis", "kisah")?.opening).toMatch(/^Sore itu seorang tamu/);
  });

  it("without a pick begins with worship and family, not with the week's politics", () => {
    const rows = [row("Pemerintahan & Kebijakan"), row("Sosial & Keluarga")];
    expect(hubOf(edition(rows), rows).start.khutbah).toBe("Sosial & Keluarga");
  });

  it("links every part a briefing has, with its title and first words, and none it lacks", () => {
    const rows = [row("Teknologi & AI"), row("Ekonomi & Bisnis", { summaryMd: text("Ekonomi", { flyer: false }) })];
    const { themes } = hubOf(edition(rows), rows);
    const parts = Object.fromEntries(themes.map((t) => [t.themeGroup, t.parts]));
    expect(parts["Teknologi & AI"].map(({ part, href, title }) => [part, href, title])).toEqual([
      ["khutbah", "/d/2026-12-31-teknologi-ai/khutbah", "Khutbah Teknologi & AI"],
      ["kultum", "/d/2026-12-31-teknologi-ai/kultum", "Kultum Teknologi & AI"],
      ["kisah", "/d/2026-12-31-teknologi-ai/kisah", "Kisah Teknologi & AI"],
      ["home", "/d/2026-12-31-teknologi-ai/home", "Rumah Teknologi & AI"],
      ["genz", "/d/2026-12-31-teknologi-ai/genz", "Diskusi Teknologi & AI"],
      ["flyer", "/flyers/public?topic=Teknologi%20%26%20AI", "Flyer Teknologi & AI"],
    ]);
    const opening = (part: string) => parts["Teknologi & AI"].find((p) => p.part === part)?.opening;
    expect(opening("genz")).toContain("siapa yang kamu ajak bicara?");
    expect(opening("flyer")).toBe("Kalimat pembuka flyer ini cukup panjang.");
    expect(parts["Ekonomi & Bisnis"].map((p) => p.part)).not.toContain("flyer");
  });

  it("opens a script for creators with its first line, under the old label and under the new one", () => {
    const labels = ["**Hook:** ", "**HOOK (5 detik):** ", "**Hook (0-5 detik).**\n", "**HOOK (5 detik)**\n\n", "**Pembuka (5 detik):** "];
    for (const label of labels) {
      const script = `\n### Kreator Konten Digital — "Video"\n\n${label}"Kamu cuma nulis satu komentar?"\n\n**Body:** "Lalu."\n`;
      const rows = [row("Teknologi & AI", { summaryMd: text("Teknologi & AI", { flyer: false }) + script })];
      const piece = hubOf(edition(rows), rows).themes[0].parts.find((p) => p.part === "content");
      expect(piece?.opening, label).toContain("Kamu cuma nulis satu komentar?");
    }
  });

  it("takes the numbers from the stats of the briefing, and none where they are missing", () => {
    const stats = {
      totals: { posts_7d: 175 },
      sentiment: { current_pct_positive: 25.7, current_pct_neutral: 35.4, current_pct_negative: 38.9 },
    };
    const rows = [row("Teknologi & AI", { stats }), row("Hukum & Keadilan")];
    const { themes } = hubOf(edition(rows), rows);
    const of = (group: string) => themes.find((t) => t.themeGroup === group);
    expect(of("Teknologi & AI")).toMatchObject({
      posts: 175,
      sentiment: { positive: 25.7, neutral: 35.4, negative: 38.9 },
    });
    expect(of("Hukum & Keadilan")).toMatchObject({ posts: null, sentiment: null });
  });

  it("asks a reader's question, and lets only a kitab or a mufassir answer on the hub", () => {
    const fiqh = special(
      FIQH_GROUP,
      `## Ringkasan Eksekutif\n\nPekan ini: **minuman**, dan **tetangga**.\n\n` +
        article("Artikel", 1, "Seteguk", "**T:** Kalau cuma seteguk?\n**J:** Bulugh al-Maram 1439 menjawabnya. Lalu penjelasan.") +
        article("Artikel", 2, "Jalan", "**T:** Bolehkah lewat?\n**J:** Boleh saja, menurut kami. Lalu penjelasan."),
    );
    const track = hubOf([], [fiqh]).fiqh!;
    expect(track.href).toBe("/briefings/2026-12-31-fiqh-pekan-ini");
    expect(track.articles).toMatchObject([
      { name: "Minuman", question: "Kalau cuma seteguk?", teaser: "Bulugh al-Maram 1439 menjawabnya." },
      { name: "Tetangga", question: "Bolehkah lewat?", teaser: null },
    ]);
  });

  it("shows the verse of a tafsir article whole or not at all", () => {
    const cite = `(QS. Ar-Ra'd: 28)`;
    const says = `"Ingatlah, hanya dengan mengingati Allah-lah hati menjadi tenteram."`;
    const tafsir = special(
      TAFSIR_GROUP,
      article("Tafsir", 1, "Tenteram", `Isi.\n\n${AYAT}\n\n${says}\n\n${cite}`) +
        article("Tafsir", 2, "Panjang", `Isi.\n\n${`${AYAT} `.repeat(12).trim()}\n\n${says}\n\n${cite}`),
    );
    const [short, long] = hubOf([], [tafsir]).tafsir!.articles;
    expect(short).toMatchObject({
      name: "Ar-Ra'd",
      cite: "QS. Ar-Ra'd: 28",
      verse: { arabic: AYAT, translation: says.slice(1, -1) },
    });
    expect(long).toMatchObject({ name: "Ar-Ra'd", cite: "QS. Ar-Ra'd: 28", verse: null });
  });

  it("keeps every theme and its link when the texts could not be read", () => {
    const hub = hubOf(edition([row("Teknologi & AI"), row("Hukum & Keadilan")]), []);
    expect(hub).toMatchObject({ start: {}, fiqh: null, tafsir: null });
    expect(hub.themes).toHaveLength(2);
    expect(hub.themes.find((t) => t.themeGroup === "Teknologi & AI")).toEqual({
      themeGroup: "Teknologi & AI",
      href: "/briefings/2026-12-31-teknologi-ai",
      parts: [],
      posts: null,
      sentiment: null,
      threads: null,
    });
  });
});

describe("threadsOf", () => {
  const summary = (words: string) => `## Ringkasan Eksekutif\n\n${words}\n\n## Poin Kunci\n\nBenang merah: bukan ini.`;

  it("takes the words after the colon, or the sentences that count them, unchanged", () => {
    expect(threadsOf(summary("Isi. Dua **benang merahnya**: rumah yang memikul beban, dan tangan yang ikut."))).toBe(
      "Rumah yang memikul beban, dan tangan yang ikut.",
    );
    expect(
      threadsOf(summary("Dua benang merah menonjol. Pertama, tempat belajar yang aman. Kedua, anak muda minta didengar.")),
    ).toBe("Tempat belajar yang aman. Anak muda minta didengar.");
  });

  it("says nothing when the summary says it in another way, or at length", () => {
    expect(threadsOf(summary("Isi tanpa benang apa pun."))).toBeNull();
    expect(threadsOf(summary("Benang merahnya terasa di semua kabar pekan ini."))).toBeNull();
    expect(threadsOf(summary(`Benang merahnya: ${"kabar yang panjang sekali ".repeat(12)}.`))).toBeNull();
  });
});
