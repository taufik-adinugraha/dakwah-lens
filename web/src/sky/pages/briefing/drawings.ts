/**
 * The little line drawing (engine/ikon.js) of a point: what its deed speaks of. It only decorates, its name stands
 * under it.
 */
const ABOUT: readonly [drawing: string, words: RegExp][] = [
  ["penengah", /\b(menengahi|penengah|mediasi|damai|mendamaikan|musyawarah|berselisih)\b/i],
  ["gelas", /\b(minum\w*|khamr|miras|oplosan|alkohol)\b/i],
  ["laptop", /\b(data|password|kata sandi|akun|AI|mesin|komputer)\b/],
  [
    "gadget",
    /\b(gadget|HP|layar|aplikasi|internet|media sosial|medsos|unggah\w*|konten|grup WA|judul|berita|kabar)\b/i,
  ],
  ["tas", /\b(sekolah\w*|siswa|belajar|kuliah|guru|madrasah|buku)\b/i],
  [
    "koin",
    /\b(uang|utang|zakat|riba|harga|upah|gaji|nafkah|bansos|belanja|wakaf|sedekah|infak|harta|kas|pekerjaan|usaha)\b/i,
  ],
  ["kantor", /\b(kantor|kelurahan|kecamatan|layanan|lembaga|dinas|puskesmas|lapor\w*)\b/i],
  ["timbangan", /\b(adil|keadilan|hakim|hukum|pengadilan|aturan)\b/i],
  ["dampingi", /\b(damping\w*|pendamping|anak|remaja|orang tua)\b/i],
  ["duarumah", /\b(tetangga|warga|kampung|lingkungan|RT)\b/i],
  ["rumah", /\b(rumah|keluarga|pasangan)\b/i],
  ["kajian", /\b(masjid|majelis|kajian|jamaah|pengajian|khatib)\b/i],
  ["cerah", /\b(banjir|hujan|cuaca|bencana|gempa|longsor)\b/i],
  ["nikmat", /\b(pohon|tanaman|sampah|bumi|hutan|sungai)\b/i],
  ["tangan", /\b(doa\w*|berdoa|tolong|menolong|bantu\w*|sakit|donor)\b/i],
  ["hati", /\b(maaf\w*|sabar|lembut|kasih|sayang|kebaikan|ibu|syukur\w*)\b/i],
  ["pena", /\b(tulis\w*|catat\w*|jadwal\w*)\b/i],
  ["larang", /\b(hentikan|jangan|tahan|hindari|berhenti)\b/i],
];
const SPARE = ["tahukah", "pena", "tangan", "bagi", "kisah", "label", "hati", "kabar", "kaca", "aksi"];

/** One drawing for each, none twice as long as there are others: the most telling words first. */
export function drawingsOf(points: readonly (readonly string[])[]): string[] {
  const used = new Set<string>();
  return points.map((texts) => {
    const fits = texts.flatMap((text) => ABOUT.filter(([, words]) => words.test(text)).map(([drawing]) => drawing));
    const drawing = [...fits, ...SPARE].find((d) => !used.has(d)) ?? "pena";
    used.add(drawing);
    return drawing;
  });
}
