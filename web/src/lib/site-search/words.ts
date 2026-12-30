/**
 * How the search of the site hears a word. People write as they speak (sholat, hutang, khotbah, bukhori), our texts write
 * it in one of several ways, and Indonesian grows its words at both ends (jujur, kejujuran). Both sides, what is typed and
 * what stands there, go through this file, so they meet. No language model: letters, a list of spellings and the affixes.
 */
import { SPELLINGS } from "@/sky/pages/doa/search";

/** Signs that don't change a word: accents, apostrophes, Arabic vowel signs. */
const SIGNS = /[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed'’‘`´ʼʿʾʻ]/g;

/** Runs of letters and digits, with the signs that stand inside a word. */
const WORD = /[\p{L}\p{N}][\p{L}\p{M}\p{N}'’‘`´ʼʿʾʻ]*/gu;

/** The words of a text as they are heard, each with its place in the text. */
export function heard(text: string): { word: string; from: number; to: number }[] {
  return [...text.matchAll(WORD)].map((m) => ({ word: sound(m[0]), from: m.index, to: m.index + m[0].length }));
}

/** Words that are one word, whichever way they are written; the first stands for all. */
const SAME = [
  ...SPELLINGS,
  "khutbah|khotbah|kutbah|kotbah|hutbah",
  "salat|sholat|shalat|solat|sholah",
  "quran|qur'an|alquran|koran",
  "hadits|hadis|hadist|hadith",
  "ramadan|ramadhan|romadhon|romadon",
  "wudu|wudhu|wudlu",
  "masjid|mesjid",
  "kabah|ka'bah|kakbah",
  "makkah|mekah|mekkah|mecca",
  "madinah|medina",
  "sedekah|shadaqah|sadaqah|sodaqoh|shodaqoh|sodakoh",
  "silaturahmi|silaturahim|silaturrahim|silaturrahmi",
  "khusyuk|khusyu|khusu|khusuk",
  "nasihat|nasehat",
  "saudara|sodara",
  "ustaz|ustadz|ustad",
  "bukhari|bukhori|buchori",
  "gadget|gawai|gajet",
  "hp|handphone|hape|ponsel",
  "napas|nafas",
  "kordoba|cordoba|qurtubah",
  "kairo|cairo",
  "istanbul|istambul",
  "syariah|syariat",
  "amanah|amanat",
  "jumat|jum'at|jumah|jumuah",
  "asyura|ashura",
  "maulid|maulud",
  "isra|isro",
  "mikraj|miraj|mi'raj",
  "yatsrib|yasrib",
  "karena|karna",
  // the kitab of the library, as people write them
  "riyad|riyadh|riyadhus|riyadush|riyadus",
  "salihin|shalihin|sholihin|solihin",
  "bulugh|bulughul|bulug|bulugul",
  "aqidat|aqidah|aqidatul|akidah",
  "bidayat|bidayah|bidayatul",
  "nashaih|nashaihul|nasoihul",
  "fath|fathul",
  "qarib|qorib",
  "adab|adabul",
  "thalathat|tsalatsah|tsalatsatul|salasatul",
  "syamail|shamail|syama'il",
].map((group) => group.split("|").map(spelled));

const FIRST = new Map(SAME.flatMap((group) => group.map((word) => [word, group[0]] as const)));

/** Every known way to write one of these words, and the word that stands for it. */
export const spellings = (): Iterable<readonly [string, string]> => FIRST;

/** Another word for the same thing: found too, after the word itself. A thing with two words needs both of them. */
const LIKE: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    judol: ["judi"],
    pinjol: ["pinjaman online"],
    paylater: ["pinjaman online"],
    medsos: ["media sosial"],
    sosmed: ["media sosial"],
    ortu: ["orang tua"],
    wa: ["whatsapp"],
    kawin: ["nikah"],
    nikah: ["kawin"],
    puasa: ["shaum"],
    shaum: ["puasa"],
    sembahyang: ["salat"],
    bohong: ["dusta"],
    dusta: ["bohong"],
    wafat: ["meninggal"],
    meninggal: ["wafat"],
    yerusalem: ["baitul maqdis"],
    jerusalem: ["baitul maqdis"],
    aqsa: ["baitul maqdis"],
    gibah: ["menggunjing"],
    ghibah: ["menggunjing"],
    konstantinopel: ["istanbul"],
    ottoman: ["utsmani"],
  }).map(([word, others]) => [one(word), others.map((o) => o.split(" ").map(one).join(" "))]),
);

/** Letters that are heard alike are written alike: syukur = sukur, dzuhur = zuhur, aqidah = akidah, Muharram = Muharam. */
function spelled(word: string): string {
  const bare = word.normalize("NFD").replace(SIGNS, "").toLowerCase();
  // Arabic: the ways to write an alif, a ya and a ta marbuta are one.
  if (/[^a-z0-9]/.test(bare)) return bare.replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");
  return bare
    .replace(/kh/g, "h")
    .replace(/sy|sh|ts/g, "s")
    .replace(/dz/g, "z")
    .replace(/th/g, "t")
    .replace(/dh/g, "d")
    .replace(/gh/g, "g")
    .replace(/ph|v/g, "f")
    .replace(/q/g, "k")
    .replace(/([a-z])\1+/g, "$1");
}

function one(word: string): string {
  const w = spelled(word);
  return FIRST.get(w) ?? w;
}
/** One word as it is heard. */
export const sound = one;

/** Other words for this one, each as the words it needs. */
export const alike = (word: string): string[][] => (LIKE[word] ?? []).map((w) => w.split(" "));

/** Words that say nothing about what somebody looks for. */
const SMALL = new Set(
  (
    "yang dan di ke dari itu ini untuk pada dengan atau adalah tentang dalam oleh saya aku kami kita anda kamu mau ingin " +
    "cari carikan mencari soal mengenai bagaimana cara apa siapa ada tidak kenapa mengapa kapan mana agar supaya buat bagi " +
    "nya si sang para sebuah seorang contoh naskah teks bacaan tolong mohon dong ya islam menurut lagi sebelum sesudah setelah ketika saat yg utk dgn tdk al as qs hr"
  )
    .split(" ")
    .map(one),
);
export const isSmall = (word: string): boolean => SMALL.has(word);

const PARTICLE = /(?:lah|kah|pun)$/;
const OWNER = /(?:nya|ku|mu)$/;
const ENDING = /(?:kan|an|i)$/;
/** What stands before a root, and the letter the root lost there: menulis from tulis, menyapu from sapu. */
const BEFORE: [RegExp, string][] = [
  [/^(?:meny|peny)/, "s"],
  [/^(?:meng|peng)/, ""],
  [/^(?:meng|peng)/, "k"],
  // a double letter is heard once: mengganggu
  [/^(?:meng|peng)/, "g"],
  [/^(?:mem|pem)/, ""],
  [/^(?:mem|pem)/, "p"],
  [/^(?:men|pen)/, ""],
  [/^(?:men|pen)/, "t"],
  [/^(?:memper|member|diper|keber|ber|bel|per|pel|ter)/, ""],
  [/^(?:me|pe|di|ke)/, ""],
];
/** Whole words that only look grown: "kepala" has nothing to do with "pala". */
const WHOLE = new Set(
  (
    "kepala kelapa keluarga berita berani beranda terbang terima berkah kemeja perahu perawan percaya pekan pesan perang petir " +
    "perak kemarin kemarau kenapa keras kertas pelajar terang benar besar bekal dinding dingin diri dia dirham dinar mereka " +
    "merah merdeka mesir medan merek perut peran perlu perlak persia pertama persen peristiwa berapa berhala keledai ketika kecil " +
    "sendiri teman tangan bulan makan jangan hujan jalan depan tuhan lisan zaman iman aman ikan bukan akan hewan awan islam " +
    "istri santri negeri nabi hati hari mati kali pasti misi janji bumi bayi pagi laki api tapi nanti menteri materi meninggal"
  )
    .split(" ")
    .map(one),
);

/**
 * The roots a word may have grown from, itself left out: kejujuran → jujur, mencuri → curi. A guess by its form; the
 * index asks whether such a word stands anywhere before it uses it.
 */
export function roots(word: string): string[] {
  if (word.length < 5 || WHOLE.has(word) || /[^a-z]/.test(word)) return [];
  const found = new Set<string>();
  const ends = new Set([word]);
  for (const end of [PARTICLE, OWNER]) for (const w of [...ends]) if (end.test(w)) ends.add(w.replace(end, ""));
  // "ibunya" is sure even with a short root, "ibu"
  const short = [...ends].filter((w) => w.length === 3);
  for (const w of [...ends]) if (ENDING.test(w)) ends.add(w.replace(ENDING, ""));
  for (const w of ends) {
    found.add(w);
    for (const [before, lost] of BEFORE) if (before.test(w)) found.add(w.replace(before, lost));
  }
  found.delete(word);
  // Of a short rest nothing certain can be said: "berat" isn't "rat".
  return [...[...found].filter((w) => w.length >= 4), ...short];
}

/** How many letters two words differ by, or `most + 1` as soon as it is more. */
export function apart(a: string, b: string, most: number): number {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let before = Array.from({ length: b.length + 1 }, (_, i) => i);
  let older: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(before[j] + 1, row[j - 1] + 1, before[j - 1] + Number(a[i - 1] !== b[j - 1]));
      // two letters changed places: "jujru"
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1);
    }
    if (Math.min(...row) > most) return most + 1;
    older = before;
    before = row;
  }
  return before[b.length];
}
