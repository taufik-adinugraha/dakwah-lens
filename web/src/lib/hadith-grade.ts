/**
 * What our own text of Bulugh al-Maram says about the strength of a hadith.
 *
 * The passages we hold carry the editor's footnotes in Arabic after the hadith:
 * "… رواه إسحاق, والبزار بإسناد ضعيف 1 .1 - ضعيف. وهو في كشف الأستار …". The
 * first words of such a note are its verdict. A reader without Arabic saw a
 * hadith the text itself calls weak and nothing that said so.
 *
 * Only that verdict is read, never a word further on in the note (those speak
 * of one narrator or one chain), and nothing is judged here. In doubt the
 * answer is null and the page stays silent:
 *   - another note on the same passage opens with "sahih" or "hasan";
 *   - the first source the note names is al-Bukhari or Muslim;
 *   - the verdict is a narrower term (شاذ, مرسل), or only Ibn Hajar's own
 *     sentence speaks of weakness.
 */
export type HadithGrade =
  | "weak"
  | "very_weak"
  /** weak as words of the Prophet; the note holds it to be a Companion's or later */
  | "weak_marfu"
  /** weak in this wording */
  | "weak_wording"
  | "munkar"
  | "fabricated";

const HARAKAT = /[\u064B-\u065F\u0670\u0640\u200B-\u200F\u06D6-\u06ED\uFEFF]/g;
const NOTE = /(?:^|[\s.])\d{1,2}\s*-\s*(?=[^\d\s(])/g;
const SOUND = /^["“«]?\s*(?:حديث |وهو |اسناده |رواه |روي )?(?:صحيح|حسن|مسلم|البخاري|متفق)/;
const VERDICT = /^["“«]?\s*(ضعيف|منكر|موضوع|شاذ)([^،؛:(]{0,40})/;

function verdict(note: string): HadithGrade | "doubtful" | null {
  if (SOUND.test(note)) return "doubtful";
  const m = VERDICT.exec(note);
  if (!m) return null;
  const [, word, rest] = m;
  if (word === "شاذ") return "doubtful";
  const source = /رواه (\S+)/.exec(note)?.[1];
  if (source === "مسلم" || source === "البخاري") return "doubtful";
  const wording = /^[\s.]*بهذا اللفظ/.test(rest);
  if (word === "موضوع") return "fabricated";
  if (word === "منكر") return wording ? "doubtful" : "munkar";
  if (wording) return "weak_wording";
  if (/^\s*مرفوعا(?!\s*وموقوفا)/.test(rest)) return "weak_marfu";
  return /^\s*جدا/.test(rest) ? "very_weak" : "weak";
}

/** `corpus` as the search ("bulugh") or a briefing's daleel ("bulugh_al_maram") names it. */
export function hadithGrade(corpus: string, arabic: string): HadithGrade | null {
  if (!corpus.startsWith("bulugh")) return null;
  const text = arabic
    .replace(HARAKAT, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ");
  const starts = [...text.matchAll(NOTE)].map((m) => m.index + m[0].length);
  const found = starts
    .map((from, i) => verdict(text.slice(from, starts[i + 1])))
    .filter((v) => v !== null);
  if (found.length === 0 || found.includes("doubtful")) return null;
  // Two notes that differ in degree: the milder word.
  return found.every((v) => v === found[0]) ? (found[0] as HadithGrade) : "weak";
}
