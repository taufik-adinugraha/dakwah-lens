/**
 * Recognises a query that names a passage by its number: "Bukhari 1469",
 * "HR. Muslim no. 2564a", "Riyadhus Shalihin 906", "QS 2:282", "Al-Baqarah
 * ayat 282". Such a passage is looked up in our own database
 * (lookupReference in kitab-retrieval.ts); a search by meaning does not know
 * numbers and answered with five other hadith.
 *
 * Only a query that is nothing but a reference counts: "sabar dalam Bukhari"
 * stays a search by meaning.
 */
export type HadithReference = {
  corpus: "bukhari" | "muslim" | "riyad" | "bulugh";
  number: number;
  /** Muslim's narrations of one hadith: 2564a, 2564b. */
  letter?: string;
};
export type QuranReference = { corpus: "quran"; surah: number; from: number; to: number };
export type KitabReference = HadithReference | QuranReference;

/** The longest run of ayat one reference brings. */
export const MAX_AYAT = 10;

const HADITH: Array<[HadithReference["corpus"], RegExp]> = [
  ["bukhari", /^(?:s[aho]+[hi]+h? )?(?:al )?bukh[ao]r[iy]$/],
  ["muslim", /^(?:s[aho]+[hi]+h? )?muslim$/],
  ["riyad", /^riyadh?(?:us|ush|u)?(?: (?:as|ash|us|ush|s))? ?(?:s[ho]?[ao]lihi?n)?$/],
  ["bulugh", /^bulug?h?(?:ul)?(?: al)? ?(?:maram)?$/],
];

/** Every surah as the Kemenag writes it, with the other names in use. */
const SURAHS = `Al-Fatihah|Al-Baqarah|Ali 'Imran|An-Nisa'|Al-Ma'idah|Al-An'am|Al-A'raf|Al-Anfal|At-Taubah|Yunus
Hud|Yusuf|Ar-Ra'd|Ibrahim|Al-Hijr|An-Nahl|Al-Isra'=Bani Israil|Al-Kahf=Al-Kahfi|Maryam|Taha
Al-Anbiya'|Al-Hajj|Al-Mu'minun|An-Nur|Al-Furqan|Asy-Syu'ara'|An-Naml|Al-Qasas|Al-'Ankabut|Ar-Rum
Luqman|As-Sajdah|Al-Ahzab|Saba'|Fatir|Yasin|As-Saffat|Sad|Az-Zumar|Ghafir=Al-Mu'min
Fussilat|Asy-Syura|Az-Zukhruf|Ad-Dukhan|Al-Jasiyah=Al-Jathiyah|Al-Ahqaf|Muhammad|Al-Fath|Al-Hujurat|Qaf
Az-Zariyat=Adh-Dhariyat|At-Tur|An-Najm|Al-Qamar|Ar-Rahman|Al-Waqi'ah|Al-Hadid|Al-Mujadalah=Al-Mujadilah|Al-Hasyr|Al-Mumtahanah
As-Saff|Al-Jumu'ah|Al-Munafiqun|At-Tagabun|At-Talaq|At-Tahrim|Al-Mulk|Al-Qalam|Al-Haqqah|Al-Ma'arij
Nuh|Al-Jinn|Al-Muzzammil|Al-Muddassir=Al-Muddaththir|Al-Qiyamah|Al-Insan=Ad-Dahr|Al-Mursalat|An-Naba'|An-Nazi'at|'Abasa
At-Takwir|Al-Infitar|Al-Mutaffifin|Al-Insyiqaq|Al-Buruj|At-Tariq|Al-A'la|Al-Gasyiyah|Al-Fajr|Al-Balad
Asy-Syams|Al-Lail|Ad-Duha|Asy-Syarh=Al-Insyirah|At-Tin|Al-'Alaq|Al-Qadr|Al-Bayyinah|Az-Zalzalah=Az-Zilzal|Al-'Adiyat
Al-Qari'ah|At-Takasur=At-Takathur|Al-'Asr|Al-Humazah|Al-Fil|Quraisy|Al-Ma'un|Al-Kausar=Al-Kawthar|Al-Kafirun|An-Nasr
Al-Lahab=Al-Masad|Al-Ikhlas|Al-Falaq|An-Nas`.split(/[|\n]/);

const ARTICLE = "asy|ash|ath|ats|adh|adz|al|an|ar|as|at|ad|az";

/** One spelling for the many: Al-Baqarah, Al Baqoroh and Al-Baqara; Asy-Syams and Ash-Shams. */
function fold(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’‘`ʿʾ]/g, "")
    .replace(/[^a-z]+/g, " ")
    .trim()
    .replace(new RegExp(`^(?:${ARTICLE}) `), "")
    .replace(/ /g, "")
    .replace(/oo/g, "u")
    .replace(/ee/g, "i")
    .replace(/s[yh]|ts/g, "s")
    .replace(/dz/g, "z")
    .replace(/([tdgk])h/g, "$1")
    .replace(/o/g, "a")
    .replace(/e/g, "i")
    .replace(/q/g, "k")
    .replace(/w/g, "u")
    .replace(/y/g, "i")
    .replace(/(.)\1+/g, "$1")
    .replace(/h$/, "");
}

const SURAH_BY_NAME = new Map(
  SURAHS.flatMap((names, i) => names.split("=").map((n) => [fold(n), i + 1] as const)),
);

/** "An-Nisa'" for 4: the first of the names above. */
export const surahName = (surah: number): string | undefined => SURAHS[surah - 1]?.split("=")[0];
/** All 114 in their order, each with its other names. */
export const surahNames = (): string[][] => SURAHS.map((names) => names.split("="));

function surahNumber(name: string): number | null {
  // "albaqarah" in one word: once more without the article.
  return SURAH_BY_NAME.get(fold(name)) ?? SURAH_BY_NAME.get(fold(name.replace(new RegExp(`^(?:${ARTICLE})`, "i"), ""))) ?? null;
}

export function parseReference(query: string): KitabReference | null {
  const q = query.trim().replace(/[.,;]+$/, "").replace(/\s+/g, " ");

  const ayat = /^(?:q\.? ?s\.? ?|al-?qur'?an |quran |sura[ht] )?(.+?)(?: ?: ?|,? ?ayat? | )(\d{1,3})(?: ?[-–] ?(\d{1,3}))?$/i.exec(q);
  if (ayat) {
    const [, name, a, b] = ayat;
    const surah = /^\d{1,3}$/.test(name) ? Number(name) : surahNumber(name.replace(/^sura[ht] /i, ""));
    // A bare "2 282" is no reference; "2:282" and "QS 2 282" are.
    const numbered = !/^\d/.test(q) || q.includes(":");
    const from = Number(a);
    if (surah && surah <= 114 && from > 0 && numbered) {
      const to = b ? Number(b) : from;
      return { corpus: "quran", surah, from, to: Math.min(Math.max(from, to), from + MAX_AYAT - 1) };
    }
  }

  const hadith = /^(?:(?:hr|hadi[ts]s?|riwayat)\.? )?(?:imam )?(\D+?)[ .,:]*(?:(?:no|nomor|nomer|hadi[ts]s?|#)[ .:]*)*(\d{1,5}) ?([a-z])?$/i.exec(q);
  if (hadith) {
    const name = hadith[1].toLowerCase().replace(/['’`]/g, "").replace(/[^a-z]+/g, " ").trim();
    const corpus = HADITH.find(([, re]) => re.test(name))?.[0];
    if (corpus) {
      const letter = corpus === "muslim" ? hadith[3]?.toLowerCase() : undefined;
      if (hadith[3] && !letter) return null;
      return { corpus, number: Number(hadith[2]), ...(letter ? { letter } : {}) };
    }
  }
  return null;
}
