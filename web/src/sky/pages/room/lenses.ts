import { blockText } from "@/sky/reading/markdown";
import { LENS_OPENING, type Piece, type Reading } from "@/sky/reading/arrange";

/**
 * The students' article looks at one question through several lenses: "Lensa pertama — ekonomi keseharian. …?" Each
 * gets a name (what the text calls it, shortened), the question its paragraph ends with, and an object on the first
 * screen. Every week brings other lenses, so all of it is found by the way they are written.
 */
export type Lens = {
  id: string;
  name: string;
  question: string;
  /** The object of a theme, or one of the lanterns. */ picture: string;
};

/** "— psikologi capaian. Narasi …" → "Psikologi capaian"; long names end where they go into detail. */
export function lensName(text: string): string {
  const after = text
    .replace(LENS_OPENING, "")
    .replace(/^[\s,:;—–*-]+/, "")
    .replace(/^(?:datang|berangkat|lahir|bertolak|berasal|berbicara)\s+/i, "")
    .replace(/^(?:dari|ialah|adalah|yaitu|yakni|from)\s+/i, "")
    .replace(/^(?:sisi|sudut|segi|kacamata|sudut pandang|the)\s+/i, "");
  let name = after
    .split(/[.:;?!(]|,\s|\s[—–-]\s/)[0]
    .replace(/\*/g, "")
    .trim();
  if (name.length > 24) {
    const cut =
      /^(.{4,24}?)\s+(?:tentang|sebagai|dalam|dan|atas|yang|untuk|menurut|pada|di|bagi|antara|versus|serta|of|and|in|as)\s/i.exec(
        name,
      );
    if (cut) name = cut[1];
  }
  if (name.length > 30) name = name.split(/\s+/).slice(0, 2).join(" ");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The question the paragraph ends with; without one, its last sentence. */
export function lensQuestion(text: string): string {
  const sentences = text
    .replace(/\s+/g, " ")
    .trim()
    .match(/[^.?!]+(?:[.?!](?=\d)[^.?!]*)*[.?!]+["”)]*\s*/g) ?? [text];
  const asked = sentences.findLastIndex((s) => /\?["”)]*\s*$/.test(s));
  let i = asked >= 0 ? asked : sentences.length - 1;
  let words = sentences[i].trim();
  // Too short to be understood alone ("Atau justru sebaliknya?"): with the sentence before it.
  while (words.length < 34 && i > 0 && words.length + sentences[i - 1].length < 190)
    words = `${sentences[--i].trim()} ${words}`;
  words = words.replace(/^(?:Pertanyaan[^:?.]{0,60}:|(?:Lalu|Jadi|Maka|Kalau begitu|Nah),?)\s+/, "");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** What a lens is about → its object. The first that fits and isn't taken yet; lanterns are the reserve. */
const OBJECTS: readonly [RegExp, string][] = [
  [/teolog|tafsir|qur|iman|akidah|aqidah|tauhid/i, "tafsir"],
  [/fiqh|fiqih|fikih|amanah|maqashid|tazkiy|islam|syari|khazanah|adab|akhlak|niat/i, "fiqh"],
  [/hukum|prosedur|adl|keadilan|regulasi|pidana|hak\b/i, "hukum-keadilan"],
  [/ekonomi|insentif|anggaran|pasar|niaga|bisnis|biaya|harga|modal|uang/i, "ekonomi-bisnis"],
  [/psikolog|kejujuran|emosi|batin|jiwa/i, "lentera-kuning"],
  [
    /politik|kebijakan|lembaga|kelembagaan|tata kelola|birokrasi|administrasi|kekuasaan|negara|struktur|arsitektur/i,
    "pemerintahan-kebijakan",
  ],
  [/ekolog|lingkungan|alam\b|bencana|iklim|geograf/i, "lingkungan-bencana"],
  [/kesehatan|medis|epidemi|keselamatan|klinis|biologi/i, "kesehatan-kehidupan"],
  [/statisti|metodologi|algoritma|teknologi|mesin|data\b|rekayasa/i, "teknologi-ai"],
  [/digital|media|platform|gengsi|gawai/i, "patologi-sosial-digital"],
  [/pendidikan|pedagog|ilmu|epistemo|filsafat|filosof|keahlian|akademi|logika/i, "pendidikan-sdm"],
  [/kerja|tani|disiplin|buruh|pangan|agraria/i, "pekerja-pertanian"],
  [/sosiolog|sosial|keluarga|komunitas|masyarakat|gender|tetangga|budaya|antropolog/i, "sosial-keluarga"],
  [
    /bahasa|naras|cerita|kisah|literasi|representasi|komunikasi|retorika|pengalaman|nasihat|semiotik/i,
    "inspirasi-kisah",
  ],
  [/sejarah|waktu|histor|memori/i, "lentera-biru"],
  [/etika|moral|nilai/i, "fiqh"],
  [/agama|toleransi|muamalah/i, "toleransi-lintas-iman"],
];
const RESERVE = ["lentera-kuning", "lentera-biru", "inspirasi-kisah", "lentera-hijau", "lentera-mawar", "lentera-ungu"];

function objects(names: string[]): string[] {
  const taken = new Set<string>();
  // Those that say clearly what they are about choose first.
  const found = names.map((name) => {
    const own = OBJECTS.find(([about, object]) => about.test(name) && !taken.has(object))?.[1];
    if (own) taken.add(own);
    return own;
  });
  return found.map((own) => {
    const object = own ?? RESERVE.find((o) => !taken.has(o)) ?? RESERVE[0];
    taken.add(object);
    return object;
  });
}

/** Finds the lenses in an article that `arrange` has read, and gives their paragraphs an id to go to. */
export function lensesOf(reading: Reading): Lens[] {
  type Words = Extract<Piece, { is: "words" }>;
  const pieces: Piece[] = reading.sermons.flatMap((s) => s.parts.flatMap((p) => p.pieces));
  const found = pieces.filter((p): p is Words => p.is === "words" && LENS_OPENING.test(blockText(p)));
  for (const piece of found) piece.lead = "lens";
  const texts = found.map((p) => blockText(p));
  const names = texts.map(lensName);
  const pictures = objects(names);
  return found.map((piece, i) => {
    piece.id = `lensa${i + 1}`;
    return { id: piece.id, name: names[i], question: lensQuestion(texts[i]), picture: pictures[i] };
  });
}
