/** The colour of each theme: that of its object, light enough to read on the sky in all four lights. */
const HUES: Record<string, string> = {
  "aqidah-ibadah": "#a9ecdf",
  "ekonomi-bisnis": "#ffd0a6",
  "hukum-keadilan": "#cdbfff",
  "inspirasi-kisah-pribadi": "#ffc6da",
  "kesehatan-kehidupan": "#a8f0c8",
  "konflik-geopolitik": "#ffbfac",
  "lingkungan-bencana": "#b4f0a0",
  "patologi-sosial-digital": "#dcc4ff",
  "pekerja-pertanian-rakyat": "#dcea9b",
  "pemerintahan-kebijakan": "#b5d3ff",
  "pendidikan-sdm": "#a6e3ff",
  "sosial-keluarga": "#cfee93",
  "teknologi-ai": "#9beef5",
  "toleransi-lintas-iman": "#f4c6f2",
};

export const hue = (slug: string) => HUES[slug] ?? "var(--bahan)";
