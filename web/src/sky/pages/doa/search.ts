import { duaAnchor, PUBLISHED, sourceLine, TOPICS } from "@/lib/doa";
import { standsUnder } from "@/lib/dzikir";

/** Words without capitals, accents, apostrophes and Arabic vowel signs: what somebody types and what stands there meet. */
export const plain = (text: string): string =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed’'`ʼ]/g, "");

/** Everyday words that people, and our own texts, write in more than one way. The search of the whole site knows them too. */
export const SPELLINGS = [
  "utang|hutang",
  "tobat|taubat",
  "rezeki|rejeki|rizki|rizqi",
  "shalat|sholat|salat|solat",
  "dzikir|zikir",
  "ridha|ridho",
  "surga|syurga",
];
const WAYS = SPELLINGS.map((s) => ({
  one: s.split("|")[0],
  any: new RegExp(
    s
      .split("|")
      .sort((a, b) => b.length - a.length)
      .join("|"),
    "g",
  ),
}));
const oneSpelling = (text: string): string => WAYS.reduce((t, { one, any }) => t.replace(any, one), text);
const pattern = (word: string): string =>
  WAYS.reduce(
    (w, { one, any }) => w.replace(one, `(?:${any.source})`),
    word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );

export type Found = { text: string; topic: string; name: string; source: string; anchor: string };

const TOPIC_WORDS = TOPICS.map((t) => ({ topic: t, words: oneSpelling(plain(`${t.query} ${t.lead}`)) }));
const LIBRARY = PUBLISHED.map((d) => ({
  d,
  // A prayer from two books is found by the words of both, and shown as it stands on its page.
  own: oneSpelling(plain(d.entries.flatMap((e) => [e.translation_id, e.transliteration, e.arabic]).join(" "))),
  topics: TOPIC_WORDS.filter((t) => d.tags.includes(t.topic.slug) && standsUnder(t.topic.slug, duaAnchor(d.entries[0]))),
}));

/** The words of a search; one letter alone finds nothing. */
export const wordsOf = (text: string): string[] =>
  plain(text)
    .split(/\s+/)
    .filter((w) => w.length > 1)
    .map(oneSpelling);

/** Every du'a that has all the words in its meaning, its reading, its Arabic or its topics. Those whose topic is what
 *  somebody asks for come first, under that topic. */
export function find(words: string[]): Found[] {
  if (!words.length) return [];
  const asked = (t: { words: string }) => words.some((w) => t.words.includes(w));
  return LIBRARY.filter(({ own, topics }) =>
    words.every((w) => own.includes(w) || topics.some((t) => t.words.includes(w))),
  )
    .map(({ d, topics }) => ({ d, topic: topics.find(asked), first: topics[0] }))
    .sort((a, b) => Number(!a.topic) - Number(!b.topic))
    .map(({ d, topic, first }) => ({
      text: d.translation_id,
      topic: (topic ?? first).topic.slug,
      name: (topic ?? first).topic.query,
      source: sourceLine(d),
      anchor: duaAnchor(d.entries[0]),
    }));
}

/**
 * The part of a text where the first word stands, in pieces; `true` = a word that was searched for.
 * Accents don't change the length of our Indonesian texts; where they would, nothing is marked.
 */
export function excerpt(text: string, words: string[], room = 190): [string, boolean][] {
  const same = plain(text).length === text.length ? plain(text) : "";
  const marks = words.map(pattern).join("|");
  const at = marks ? same.search(new RegExp(marks)) : 0;
  let from = Math.max(0, at - 70);
  if (from) from = text.indexOf(" ", from) + 1;
  let to = Math.min(text.length, from + room);
  if (to < text.length) to = text.lastIndexOf(" ", to);
  const pieces: [string, boolean][] = from ? [["… ", false]] : [];
  let last = from;
  if (same && marks)
    for (const m of same.slice(from, to).matchAll(new RegExp(marks, "g"))) {
      const start = from + m.index;
      if (start > last) pieces.push([text.slice(last, start), false]);
      pieces.push([text.slice(start, start + m[0].length), true]);
      last = start + m[0].length;
    }
  if (to > last) pieces.push([text.slice(last, to), false]);
  if (to < text.length) pieces.push([" …", false]);
  return pieces;
}
