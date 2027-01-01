/* Titles that the public lists of the Radar leave out: the site shows other people's words, but a reader holds it
 * responsible for them. They still count in every number. A rule of words, no model: a title it can't judge stays. */

/** Words that are nothing but abuse, whoever they are meant for. */
const ABUSE =
  "goblo[kg]|tolol|dungu|bego|idiot|bangsat|bajingan|keparat|brengsek|kampret|cebong|kadrun|jancok|bacot|bedebah|bahlul|" +
  "lonte|pelacur|kontol|memek|ngentot\\w*|anjing (?:lu|lo|loe|kau|kalian)|la['’]?natullah|laknatullah|laknatulloh|" +
  "antek(?:[- ]antek|2)? (?:yahudi|zionis\\w*|setan|iblis|dajjal|pki|aseng)";

/** Those a title may speak of: groups, faiths, offices, and names under fire every week. */
const PEOPLE =
  "mui|n\\.?u|pbnu|nahdliy+in|muhammadiyah|ldii|persis|hti|fpi|salafi\\w*|wah+abi\\w*|sunni|syi['’]?ah|ahmadiyah|" +
  "ustad?z|ustad|ust|habib|habaib|kiai|kyai|gus|buya|ulama|santri|" +
  "kristen|nasrani|katolik|yahudi|hindu|bud+ha|konghucu|cina|china|tionghoa|arab|" +
  "presiden|wapres|menteri|gubernur|bupati|wali ?kota|pejabat|pemerintah|rezim|polisi|polri|tni|dpr|" +
  "prabowo|gibran|jokowi|mulyono|megawati|anies|ganjar";

/** Words with a decent use too ("Pengabdi Setan", "orang kafir" in a lesson): abuse only right behind one of PEOPLE. */
const NAMES =
  "setan|syaitan|iblis|dajjal|kafir|murtad|munafik|musyrik|sesat|bodoh|gila|pikun|biadab|bejat|laknat|babi|anjing|monyet|" +
  "penjilat|peng[kh]+ianat";
const BETWEEN = "(?:\\s+(?:itu|ini|adalah|memang|emang|makin|semakin|lebih|dasar|si|semua|semuanya))*";

/** Groups that others call heretics. */
const GROUPS =
  "n\\.?u|pbnu|nahdliy+in|muhammadiyah|ldii|persis|hti|salafi\\w*|wah+abi\\w*|syi['’]?ah|ahmadiyah|sufi|tarekat|" +
  "jamaah tabligh|al[- ]?zaytun";

/** Whole words; "gila-gilaan" isn't "gila". */
const word = (words: string) => `(?<![\\p{L}\\p{N}])(?:${words})(?!-?[\\p{L}\\p{N}])`;
/** At most eight words apart. */
const NEAR = "(?:[^\\p{L}\\p{N}]+[\\p{L}\\p{N}'’-]+){0,8}?[^\\p{L}\\p{N}]+";
/** "bukan aliran sesat", "jangan mudah menyebut sesat": a title that says the opposite. */
const HERETIC = "(?<!(?<![\\p{L}\\p{N}])(?:bukan|jangan|tidak|tak|stop)(?:\\s+[\\p{L}-]+){0,3}\\s+)" + word("sesat|penyesat|zindi[qk]");

const RULES = [
  word(ABUSE),
  word(PEOPLE) + BETWEEN + "\\s+" + word(NAMES),
  word("dasar") + "\\s+" + word(NAMES),
  word("anak") + "\\s+" + word("setan|iblis|dajjal"),
  word(GROUPS) + NEAR + HERETIC,
  HERETIC + NEAR + word(GROUPS),
].map((rule) => new RegExp(rule, "iu"));

/** Does the title itself insult a person or a group, or call one heretical? */
export const isInsulting = (title: string): boolean => RULES.some((rule) => rule.test(title));
