/**
 * The search of the whole site (/cari). It costs nothing: no language model and no paid service, only an index of words
 * in the server's memory. The published briefings are read from the database once; every ten minutes one light query
 * asks whether there is a new or changed one, behind the visit that notices it. The passages of the 19 kitab aren't in
 * here: that search needs a paid call for each question, so the page only offers it (`/kitab?q=`).
 */
import { parseReference } from "@/lib/kitab-reference";
import { Library } from "@/lib/library";
import { cached } from "@/lib/stale-while-revalidate";

import { beginning, Index, marked, type Pieces, type Read, readEntry, reason, type Result, Words } from "./engine";
import { passageEntry, staticEntries } from "./static";
import { entriesOf, type Briefing } from "./texts";
import { type Group, GROUPS, type Kind, type SiteEntry, type Thing } from "./things";
import { heard, sound } from "./words";

export type { Pieces } from "./engine";
export { type Group, GROUPS, type Kind } from "./things";

/** As much as anybody types into a field; a longer text is cut. */
export const MAX_QUERY = 120;

export type Line = Pick<Thing, "kind" | "object" | "cover"> & {
  href: string;
  title: Pieces;
  detail: string | null;
  arabic: string | null;
  /** The place where the words stand, when it isn't the title. */
  why: Pieces | null;
};
export type FoundGroup = { group: Group; total: number; lines: Line[] };
export type Answer = {
  /** `some`: nothing has all the words, these have some. `unsaid`: no word to look for. */
  state: "found" | "some" | "nothing" | "unsaid";
  groups: FoundGroup[];
  /** The words as they were understood, when one of them stands nowhere as it was typed. */
  meant: string | null;
  /** The kind that was asked for, when there is none about it. */
  missing: Kind | null;
  /** The kitab were asked for ("hadits tentang …"): the way to them comes first. */
  kitabFirst: boolean;
  /** The briefings could not be read, so nothing may be said about them. */
  partial: boolean;
};

/** Words that say what somebody wants, not what it is about. */
const WISHES = new Map<string, Kind[]>(
  (
    [
      ["khutbah", ["khutbah"]],
      ["kultum", ["kultum"]],
      ["tausiyah tausiah", ["kultum", "khutbah", "kajian"]],
      ["ceramah", ["kultum", "khutbah", "kajian"]],
      ["kajian pengajian", ["kajian"]],
      ["kisah cerita", ["kisah", "story", "video"]],
      ["video", ["video"]],
      ["doa dzikir wirid", ["doa_topic", "doa"]],
      ["fiqh fikih fiqih", ["fiqh"]],
      ["tafsir", ["tafsir"]],
      ["briefing", ["briefing"]],
      ["flyer poster", ["flyer"]],
      ["kosakata", ["word"]],
      ["hadits dalil ayat", []],
    ] as [string, Kind[]][]
  ).flatMap(([words, kinds]) => words.split(" ").map((w) => [sound(w), kinds] as const)),
);

export class SiteSearch {
  private readonly index: Index<Thing>;
  constructor(
    entries: readonly Read<Thing>[],
    words: Words,
    private readonly partial = false,
    /** The library of all materials, from the same texts; none when they could not be read. */
    readonly library: Library | null = null,
  ) {
    this.index = new Index(entries, words);
  }

  /** `only`: one kind of results, more of them. `unfinished`: somebody is still typing the last word. */
  answer(query: string, { only, unfinished = false, each = 4 }: { only?: Group; unfinished?: boolean; each?: number } = {}): Answer {
    const text = query.slice(0, MAX_QUERY);
    const said = heard(text);
    const none = { groups: [], meant: null, missing: null, kitabFirst: false, partial: this.partial };
    if (!said.some(({ word }) => word.length > 1 || /\d/.test(word))) return { ...none, state: "unsaid" };

    const passage = parseReference(text);
    if (passage) {
      const { title, thing } = passageEntry(passage);
      const { kind, href, detail = null } = thing;
      const line: Line = { kind, href, title: [[title, false]], detail, arabic: null, why: null };
      return { ...none, state: "found", kitabFirst: true, groups: [{ group: "kitab", total: 1, lines: [line] }] };
    }

    // "khutbah jujur": a khutbah is wanted, and it is about "jujur". "khutbah" alone is what is looked for.
    const wished = said.filter(({ word }) => WISHES.has(word));
    const about = said.filter(({ word }) => !WISHES.has(word));
    const kinds = new Set(wished.flatMap(({ word }) => WISHES.get(word)!));
    let found = this.index.search(about.map(({ from, to }) => text.slice(from, to)).join(" "), { unfinished });
    const alone = !found.words.length;
    if (alone) found = this.index.search(text, { unfinished });
    const wish = alone ? new Set<Kind>() : kinds;

    // What was asked for by its name comes before anything else.
    const scored = found.hits.map((hit) => ({ ...hit, score: hit.score + (wish.has(hit.entry.thing.kind) ? 1000 : 0) }));
    const groups = GROUPS.map((group) => ({ group, hits: scored.filter(({ entry }) => entry.thing.group === group) }))
      .filter(({ group, hits }) => hits.length && (!only || group === only))
      .map(({ group, hits }) => ({ group, hits: hits.sort((a, b) => b.score - a.score) }))
      .sort((a, b) => b.hits[0].score - a.hits[0].score)
      .map(({ group, hits }) => ({ group, total: hits.length, lines: hits.slice(0, each).map(({ entry }) => lineOf(entry, found)) }));

    const has = scored.some(({ entry }) => wish.has(entry.thing.kind));
    return {
      state: !scored.length ? "nothing" : found.some ? "some" : "found",
      groups,
      meant: found.corrected.length ? found.corrected.reduce((t, { typed, meant }) => t.replace(typed, meant), text) : null,
      missing: wish.size && !has && !this.partial ? [...wish][0] : null,
      kitabFirst: wished.some(({ word }) => !WISHES.get(word)!.length),
      partial: this.partial,
    };
  }
}

function lineOf(entry: Read<Thing>, { marks }: Result<Thing>): Line {
  const { kind, href, detail, arabic, object, cover, quote, named } = entry.thing;
  const from = quote ?? entry.text ?? "";
  const why = from ? reason(from, marks) : null;
  // A du'a has no name: the part of its meaning is what one reads first.
  const title = named === false ? (why ?? beginning(from)) : marked(entry.title, marks);
  return { kind, object, cover, href, title, detail: detail ?? null, arabic: arabic ?? null, why: named === false ? null : why };
}

/** What stays in memory between two looks at the database: the words, and the briefings already read. */
type Memory = { words: Words; site: Read<Thing>[]; briefings: Map<string, { hash: string; entries: Read<Thing>[] }> };
const SLOT = Symbol.for("dakwah-lens.site-search");

function memory(): Memory {
  // On globalThis, as the cache itself: the boot hook that fills it is bundled apart from the pages.
  const slots = globalThis as unknown as Record<symbol, Memory | undefined>;
  if (slots[SLOT]) return slots[SLOT];
  const words = new Words();
  return (slots[SLOT] = { words, site: staticEntries().map((e) => readEntry(e, words)), briefings: new Map() });
}

export type Listed = Omit<Briefing, "summaryMd"> & {
  id: string;
  hash: string;
  eventDate?: string | null;
  /** The whole site lists it; without that only the library does. */
  listed: boolean;
};
export type Source = {
  listed(): Promise<Listed[]>;
  texts(ids: string[]): Promise<Map<string, string>>;
  videos(): Promise<SiteEntry[]>;
};

/** Reads what is new, forgets what is no longer listed, and puts the index together. */
export async function buildSearch(source: Source, kept: Memory = memory()): Promise<SiteSearch> {
  const listed = await source.listed();
  const fresh = listed.filter(({ id, hash }) => kept.briefings.get(id)?.hash !== hash);
  for (let i = 0; i < fresh.length; i += 4) {
    const some = fresh.slice(i, i + 4);
    const texts = await source.texts(some.map(({ id }) => id));
    for (const b of some) {
      const summaryMd = texts.get(b.id);
      if (summaryMd === undefined) continue;
      kept.briefings.set(b.id, { hash: b.hash, entries: entriesOf({ ...b, summaryMd }).map((e) => readEntry(e, kept.words)) });
      // One processor core serves everybody: let the visits that wait go first.
      await new Promise((go) => setImmediate(go));
    }
  }
  const ids = new Set(listed.map(({ id }) => id));
  for (const id of kept.briefings.keys()) if (!ids.has(id)) kept.briefings.delete(id);
  // Of two found equally well the newer comes first.
  const newest = [...listed].sort((a, b) => b.generatedAt.getTime() - a.generatedAt.getTime());
  const read = newest.map((edition) => ({ edition, entries: kept.briefings.get(edition.id)?.entries ?? [] }));
  const entries = read.flatMap(({ edition, entries }) => (edition.listed ? entries : []));
  const videos = (await source.videos()).map((e) => readEntry(e, kept.words));
  return new SiteSearch([...entries, ...videos, ...kept.site], kept.words, false, new Library(read, kept.words));
}

const TTL_MS = 10 * 60_000;

/** `now`: something new must be in it; whoever asks waits for it, but the database is asked once a minute at most. */
export async function getSiteSearch({ now = false } = {}): Promise<SiteSearch> {
  const age = now ? { ttlMs: 60_000, maxStaleMs: 60_000 } : { ttlMs: TTL_MS };
  try {
    return await cached("site-search", async () => buildSearch(await import("./source").then((m) => m.database)), age);
  } catch (err) {
    console.warn(`[search] without the briefings: ${err instanceof Error ? err.message : String(err)}`);
    const { site, words } = memory();
    return new SiteSearch(site, words, true);
  }
}

/** The library, with the texts of `week` in it: on the morning a new week comes out nobody waits ten minutes for it. */
export async function getLibrary(week: string | null): Promise<Library | null> {
  const { library } = await getSiteSearch();
  return !library || !week || library.has(week) ? library : (await getSiteSearch({ now: true })).library;
}
