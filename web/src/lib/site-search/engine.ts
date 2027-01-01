/**
 * The index behind the search of the site: which word stands where, kept in the server's memory. It knows nothing about
 * khutbah, videos or pages; `index.ts` fills it. Small on purpose: a word is a number, a text is the numbers of its
 * words with one byte of weight each, and a text that hasn't changed isn't read again (`entryOf`).
 */
import { alike, apart, heard, isSmall, roots, spellings } from "./words";

/** One thing that can be found. */
export type Entry<T> = {
  /** What it is called. */
  title: string;
  /** More that names it: its theme, its place, other words people use for it. Not shown as a reason. */
  names?: string;
  /** What is said about it, in the words of the page. From here comes the reason why it was found. */
  text?: string;
  /** How much it counts beside the other entries; 1 without it. */
  boost?: number;
  /** Its words are no guess for a slip of the finger: Arabic in Latin letters stands among them. */
  foreign?: true;
  thing: T;
};

/** An entry with its words counted. */
export type Read<T> = Entry<T> & {
  ids: Uint32Array;
  weights: Uint8Array;
  /** The words of the text one after the other, to see which of them stand together. */
  order: Uint32Array;
};

/** Where a word weighs most. In a text its number counts too, slowly: `text` for once, up to `often`. */
const WEIGHT = { title: 100, names: 60, text: 14, often: 70 };

export class Words {
  readonly list: string[] = [];
  /** Each as it was written where it was met first: "Khusyuk", not as it is heard. */
  readonly written: string[] = [];
  private readonly ids = new Map<string, number>();
  /** From a root to the words that grew from it. */
  private readonly grown = new Map<string, number[]>();

  id(word: string, written = word): number {
    const known = this.ids.get(word);
    if (known !== undefined) return known;
    const id = this.list.push(word) - 1;
    this.written.push(written.toLowerCase());
    this.ids.set(word, id);
    for (const root of roots(word)) {
      const words = this.grown.get(root);
      if (words) words.push(id);
      else this.grown.set(root, [id]);
    }
    return id;
  }

  /** The words of the index that somebody may mean with this one, each with how surely (0..1). */
  meant(word: string, unfinished: boolean): Map<number, number> {
    const found = new Map<number, number>();
    const add = (id: number | undefined, sure: number) => {
      if (id !== undefined && (found.get(id) ?? 0) < sure) found.set(id, sure);
    };
    add(this.ids.get(word), 1);
    for (const id of this.grown.get(word) ?? []) add(id, 0.8);
    for (const root of roots(word)) {
      if (!this.ids.has(root)) continue;
      add(this.ids.get(root), 0.75);
      for (const id of this.grown.get(root) ?? []) add(id, 0.6);
    }
    // The beginning of a word: while somebody still types, or when so much of it is there that it must be this one.
    if (word.length >= (unfinished ? 3 : 5))
      this.list.forEach((w, id) => {
        if (w.length > word.length && w.startsWith(word)) add(id, unfinished ? 0.4 : 0.5);
      });
    return found;
  }

  /** The word somebody most likely meant with one that stands nowhere: "jujru", "viknig". */
  nearest(word: string, common: (id: number) => number): number | null {
    if (word.length < 4 || /\d/.test(word)) return null;
    const most = word.length >= 8 ? 2 : 1;
    let best: number | null = null;
    let score = 0;
    const near = (w: string, id: number | undefined) => {
      if (id === undefined || w[0] !== word[0] || w.length < 4 || !common(id)) return;
      const far = apart(word, w, most);
      const so = far > most ? 0 : 1000 / far + Math.min(common(id), 500);
      if (so > score) [best, score] = [id, so];
    };
    this.list.forEach(near);
    // "hutnag" is far from "utang", as the word is kept here, but not from "hutang".
    for (const [w, first] of spellings()) near(w, this.ids.get(first));
    return best;
  }
}

/** Reads an entry once: its words and what each of them weighs in it. */
export function readEntry<T>(entry: Entry<T>, words: Words): Read<T> {
  const weights = new Map<number, number>();
  const count = (text: string | undefined, weight: number) => {
    for (const { word, from, to } of heard(text ?? "")) {
      const id = words.id(word, text!.slice(from, to));
      weights.set(id, Math.max(weights.get(id) ?? 0, weight));
    }
  };
  count(entry.title, WEIGHT.title);
  count(entry.names, WEIGHT.names);
  const often = new Map<number, number>();
  const order = heard(entry.text ?? "").map(({ word, from, to }) => words.id(word, entry.text!.slice(from, to)));
  for (const id of order) {
    often.set(id, (often.get(id) ?? 0) + 1);
  }
  for (const [id, n] of often) {
    const weight = Math.min(WEIGHT.often, Math.round(WEIGHT.text * (1 + Math.log2(n))));
    weights.set(id, Math.min(255, (weights.get(id) ?? 0) + weight));
  }
  return {
    ...entry,
    ids: Uint32Array.from(weights.keys()),
    weights: Uint8Array.from(weights.values()),
    order: Uint32Array.from(order),
  };
}

export type Hit<T> = { entry: Read<T>; score: number };
export type Result<T> = {
  hits: Hit<T>[];
  /** What was searched for, as it is heard; the word as it stood for those that were put right. */
  words: string[];
  corrected: { typed: string; meant: string }[];
  /** No entry has all the words: these have some of them. */
  some: boolean;
  /** Which words of a text are what was searched for. */
  marks: ReadonlySet<string>;
};

export class Index<T> {
  private readonly places = new Map<number, number[]>();

  constructor(
    private readonly entries: readonly Read<T>[],
    private readonly words: Words,
  ) {
    entries.forEach(({ ids }, entry) => {
      ids.forEach((id, at) => {
        const places = this.places.get(id);
        if (places) places.push(entry, at);
        else this.places.set(id, [entry, at]);
      });
    });
  }

  /** In how many entries a word stands that may be guessed at. */
  private known = (id: number) => {
    const places = this.places.get(id) ?? [];
    let n = 0;
    for (let i = 0; i < places.length; i += 2) if (!this.entries[places[i]].foreign) n++;
    return n;
  };

  /** Every entry with this word or one that means it, with its weight there. */
  private weigh(word: string, unfinished: boolean, marks: Set<string>): Map<number, number> {
    const all = new Map<number, number>();
    const add = (found: ReadonlyMap<number, number>, sure: number) => {
      for (const [entry, weight] of found) all.set(entry, Math.max(all.get(entry) ?? 0, weight * sure));
    };
    add(this.standing(word, unfinished, marks), 1);
    for (const others of alike(word)) {
      const found = others.map((w) => {
        const own = new Set<string>();
        return { places: this.standing(w, false, own), own };
      });
      const parts = this.parts(found.map(({ own }) => own));
      // A thing with two names needs both, side by side: "pinjaman online".
      const whole = [...found[0].places].filter(
        ([entry]) => others.length === 1 || (found.every(({ places }) => places.has(entry)) && together(this.entries[entry].order, parts, others.length) > 1.9),
      );
      if (whole.length) for (const { own } of found) for (const w of own) marks.add(w);
      add(new Map(whole), 0.85);
    }
    return all;
  }

  /** From a word of the index to the words of the search it stands for, one bit each. */
  private parts(marks: readonly ReadonlySet<string>[]): Map<number, number> {
    const parts = new Map<number, number>();
    marks.forEach((of, i) => {
      for (const word of of) {
        const id = this.words.id(word);
        parts.set(id, (parts.get(id) ?? 0) | (1 << i));
      }
    });
    return parts;
  }

  private standing(word: string, unfinished: boolean, marks: Set<string>): Map<number, number> {
    const found = new Map<number, number>();
    for (const [id, sure] of this.words.meant(word, unfinished)) {
      const places = this.places.get(id);
      if (!places) continue;
      marks.add(this.words.list[id]);
      for (let i = 0; i < places.length; i += 2) {
        const weight = this.entries[places[i]].weights[places[i + 1]] * sure;
        if (weight > (found.get(places[i]) ?? 0)) found.set(places[i], weight);
      }
    }
    return found;
  }

  search(text: string, { unfinished = false } = {}): Result<T> {
    const typed = [...text.matchAll(/\S+/g)].flatMap(([piece]) => heard(piece).map(({ word, from, to }) => ({ word, typed: piece.slice(from, to) })));
    const known = typed.filter(({ word }) => word.length > 1 || /\d/.test(word));
    const telling = known.filter(({ word }) => !isSmall(word));
    const asked = [...new Map((telling.length ? telling : known).map((t) => [t.word, t])).values()].slice(0, 8);

    const corrected: Result<T>["corrected"] = [];
    const found = asked.map(({ word, typed: written }, i) => {
      const open = unfinished && i === asked.length - 1;
      const marks = new Set<string>();
      const places = this.weigh(word, open, marks);
      if (places.size) return { word, places, marks };
      const near = this.words.nearest(word, this.known);
      if (near === null) return { word, places, marks };
      corrected.push({ typed: written, meant: this.words.written[near] });
      return { word: this.words.list[near], places: this.weigh(this.words.list[near], false, marks), marks };
    });

    // A rare word says more about what is meant than one that stands everywhere.
    const rare = found.map(({ places }) => 1 + Math.log2(1 + this.entries.length / (1 + places.size)) / 6);
    const all = new Map<number, { score: number; words: number }>();
    found.forEach(({ places }, i) => {
      for (const [entry, weight] of places) {
        const so = all.get(entry) ?? { score: 0, words: 0 };
        all.set(entry, { score: so.score + weight * rare[i], words: so.words + 1 });
      }
    });
    const whole = [...all].filter(([, { words }]) => words === asked.length);
    const some = asked.length > 1 && whole.length === 0;
    const best = Math.max(0, ...[...all.values()].map(({ words }) => words));
    const chosen = some ? [...all].filter(([, { words }]) => words === best) : whole;

    const phrase = asked.map(({ word }) => word).join(" ");
    // With its small words: "cara kerja" is the name of a page.
    const said = typed.map(({ word }) => word).join(" ");
    const written = asked.map((a) => plain(a.typed));
    const marks = found.map((f) => f.marks);
    const parts = this.parts(marks);
    // Heard alike and written otherwise may be another word: "syafaat" and the surah As-Saffat. So a title with the word
    // as it was typed comes first, if there is one.
    const titles = chosen.map(([at]) => heard(this.entries[at].title));
    const spelled = chosen.map(([at], n) =>
      asked.map(({ word }, i) => {
        const here = titles[n].filter((c) => c.word === word);
        return !here.length ? null : here.some(({ from, to }) => plain(this.entries[at].title.slice(from, to)) === written[i]);
      }),
    );
    const exact = asked.map((_, i) => spelled.some((s) => s[i]));
    let hits = chosen.map(([at, { score }], n) => {
      const entry = this.entries[at];
      const title = titles[n].map(({ word }) => word).join(" ");
      const within = (words: string) => ` ${title} `.includes(` ${words} `);
      let same = title === phrase ? 2 : within(phrase) ? 1.3 : 1;
      if (typed.length > asked.length && within(said)) same = 3;
      if (spelled[n].some((so, i) => so === false && exact[i])) same = 0.5;
      return { entry, score: (score / Math.max(1, asked.length)) * same * together(entry.order, parts, asked.length) * (entry.boost ?? 1) };
    });
    // Nothing but small words, "tentang kami": they are the name of something, or they say nothing.
    if (!telling.length) {
      const named = hits.filter(({ entry }) => ` ${sounds(entry.title)} | ${sounds(entry.names)} `.includes(` ${phrase} `));
      if (named.length) hits = named;
    }
    return { hits: hits.sort((a, b) => b.score - a.score), words: asked.map(({ word }) => word), corrected, some, marks: new Set(marks.flatMap((m) => [...m])) };
  }
}

const sounds = (text = "") => heard(text).map(({ word }) => word).join(" ");
const plain = (word: string) => word.toLowerCase().replace(/[^\p{L}\d]/gu, "");

/** Words that belong together stand together: "orang tua" says more than an "orang" here and a "tua" there. */
function together(order: Uint32Array, parts: ReadonlyMap<number, number>, asked: number): number {
  if (asked < 2) return 1;
  const last = new Array<number>(asked).fill(-Infinity);
  let least = Infinity;
  order.forEach((id, at) => {
    const bits = parts.get(id);
    if (!bits) return;
    for (let i = 0; i < asked; i++) if (bits & (1 << i)) last[i] = at;
    least = Math.min(least, at - Math.min(...last));
  });
  return least < asked + 1 ? 2 : least <= asked + 6 ? 1.6 : least <= 30 ? 1.2 : 1;
}

/** The end of a sentence; the point of "QS." or "HR." is none. */
const END = /(?<!\b(?:QS|HR|KH|H|Dr|dr|Prof|No|no|Hlm|hlm))[.!?]["”’)]*\s+(?=\S)/g;

/** A text in pieces; `true` = a word that was searched for. */
export type Pieces = [string, boolean][];

/** A line with the words that were searched for marked in it. */
export function marked(text: string, marks: ReadonlySet<string>): Pieces {
  const pieces: Pieces = [];
  let last = 0;
  for (const { word, from, to } of heard(text)) {
    if (!marks.has(word)) continue;
    const between = text.slice(last, from);
    const before = pieces.at(-1);
    // Two marked words side by side are one mark.
    if (before?.[1] && /^[\s-]*$/.test(between)) before[0] += between + text.slice(from, to);
    else {
      if (between) pieces.push([between, false]);
      pieces.push([text.slice(from, to), true]);
    }
    last = to;
  }
  if (last < text.length || !pieces.length) pieces.push([text.slice(last), false]);
  return pieces;
}

/**
 * The part of a text that says why it was found: about `room` letters around the place where most of the words stand
 * together, cut between words, with "…" where something was left out. Null when none of them stands in it.
 */
export function reason(text: string, marks: ReadonlySet<string>, room = 170): Pieces | null {
  const at = heard(text).filter(({ word }) => marks.has(word));
  if (!at.length) return null;
  let best = { from: at[0].from, different: 0, wide: 0 };
  for (let i = 0; i < at.length; i++) {
    const seen = new Set<string>();
    let to = at[i].to;
    for (const a of at.slice(i, i + 12))
      if (a.to - at[i].from <= room - 50 && !seen.has(a.word)) {
        seen.add(a.word);
        to = a.to;
      }
    const wide = to - at[i].from;
    if (seen.size > best.different || (seen.size === best.different && seen.size > 1 && wide < best.wide))
      best = { from: at[i].from, different: seen.size, wide };
  }
  // From the beginning of the sentence if that is near, else a little before the word.
  const sentence = Math.max(0, ...[...text.slice(0, best.from).matchAll(END)].map((m) => m.index + m[0].length));
  const near = best.from - sentence <= 90;
  const from = near ? sentence : text.indexOf(" ", best.from - 60) + 1;
  return cut(text, from, Math.max(from + room, at.find((a) => a.from === best.from)!.to), marks, near);
}

/** How a text begins, cut as a quote is. */
export const beginning = (text: string, room = 170): Pieces => cut(text, 0, room, new Set(), true);

function cut(text: string, from: number, most: number, marks: ReadonlySet<string>, whole: boolean): Pieces {
  const to = most < text.length ? Math.max(text.lastIndexOf(" ", most), text.indexOf(" ", from)) : text.length;
  const pieces = marked(text.slice(from, to), marks);
  if (!whole) pieces.unshift(["… ", false]);
  if (to < text.length && !/[.!?]["”’)]*$/.test(text.slice(from, to))) pieces.push([" …", false]);
  return pieces;
}
