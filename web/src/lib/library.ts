/**
 * The library of all materials (/khutbah-kultum): every khutbah, kajian, story and article that may be listed, by kind,
 * by theme and by its words. It stands in the server's memory beside the search of the site (lib/site-search), is read
 * from the same texts and costs nothing. How far back it goes is `LIBRARY_LISTED_DAYS` in lib/briefing-listing.ts.
 */
import { BRIEFING_GROUPS, FIQH_GROUP, TAFSIR_GROUP } from "@/lib/briefing-data";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { formatIdDate } from "@/lib/date-id";
import { MATERIAL_KINDS, type MaterialKind } from "@/lib/materials";
import { Index, marked, type Pieces, type Read, reason, type Words } from "@/lib/site-search/engine";
import type { Thing } from "@/lib/site-search/things";
import { occasionWeeks, wibWeekOf } from "@/lib/week-filter";

export type Edition = {
  themeGroup: string | null;
  occasionSlug: string | null;
  /** Its occasion ("Isra Mikraj 1448") or its theme. */
  name: string;
  generatedAt: Date;
  /** The day of the occasion, "2027-01-05". */
  eventDate?: string | null;
};

export type ThemeName = { slug: string; name: string; special: boolean };

/** One text as the list shows it. Its title and its question are those of the text itself. */
export type Row = {
  kind: MaterialKind;
  href: string;
  title: Pieces;
  theme: ThemeName;
  day: string;
  /** The first question an article about fiqh or tafsir answers. */
  question: string | null;
  /** Where the words that were searched for stand in the text. */
  why: Pieces | null;
};
export type Rows = { total: number; rows: Row[] };

export type Asked = {
  kind: MaterialKind;
  /** The week of a plain list; with a theme or a search everything that is listed counts. */
  week: string | null;
  theme: string | null;
  query: string;
};
export type Shelf = {
  /** Those of the kind that was asked for. */
  mine: Rows;
  /** With a theme or a search also the other kinds, so nobody has to try them one by one. */
  rest: Rows;
  /** The words as they were understood, when one of them stands nowhere as it was typed. */
  meant: string | null;
};

const MOST = { mine: 60, rest: 20 };

type Place = { piece: Read<Thing>; theme: ThemeName; order: number; day: string; at: number; weeks: readonly string[] };
const isTrack = (group: string | null) => group === FIQH_GROUP || group === TAFSIR_GROUP;
const isPiece = ({ thing }: Read<Thing>) => (MATERIAL_KINDS as readonly string[]).includes(thing.kind);

export class Library {
  private readonly places: Place[];
  private readonly at = new Map<Read<Thing>, Place>();
  private words: Index<Thing> | null = null;

  constructor(
    editions: readonly { edition: Edition; entries: readonly Read<Thing>[] }[],
    private readonly known: Words,
    now = new Date(),
  ) {
    const thisWeek = wibWeekOf(now);
    const seen = new Set<string>();
    this.places = [...editions]
      .sort((a, b) => b.edition.generatedAt.getTime() - a.edition.generatedAt.getTime())
      .flatMap(({ edition: e, entries }) => {
        // A theme that was saved again in the same week, or an occasion on another day, stands there once: the newest.
        const once = `${e.themeGroup} ${e.occasionSlug ?? wibWeekOf(e.generatedAt)}`;
        if (seen.has(once)) return [];
        seen.add(once);
        const group = e.themeGroup ?? "";
        const special = !isTrack(group) && !BRIEFING_GROUPS.includes(group);
        const place = {
          theme: { slug: e.occasionSlug ?? slugifyGroup(group), name: e.name, special },
          order: BRIEFING_GROUPS.indexOf(group),
          day: formatIdDate(e.generatedAt, { timeZone: "Asia/Jakarta", day: "numeric", month: "long" }),
          at: e.generatedAt.getTime(),
          weeks: e.occasionSlug
            ? occasionWeeks(e.generatedAt, e.eventDate, thisWeek)
            : [wibWeekOf(e.generatedAt)],
        };
        return entries.filter(isPiece).map((piece): Place => ({ piece, ...place }));
      });
    for (const place of this.places) this.at.set(place.piece, place);
  }

  has(week: string): boolean {
    return this.places.some(({ weeks }) => weeks.includes(week));
  }

  /** The themes one can choose: those with a text, the occasions first. */
  themes(): ThemeName[] {
    const found = new Map<string, Place>();
    for (const place of this.places)
      if (!["fiqh", "tafsir"].includes(kindOf(place)) && !found.has(place.theme.slug)) found.set(place.theme.slug, place);
    return [...found.values()].sort(inOrder).map(({ theme }) => theme);
  }

  shelf({ kind, week, theme, query, unfinished = false }: Asked & { unfinished?: boolean }): Shelf {
    const within = (p: Place) => !theme || p.theme.slug === theme;
    const shown = (ps: Place[], marks?: ReadonlySet<string>) => ({
      mine: first(ps.filter((p) => kindOf(p) === kind), MOST.mine, marks),
      rest: first(ps.filter((p) => kindOf(p) !== kind), MOST.rest, marks),
    });
    if (!query) {
      // One theme: the newest first, and of one day the kinds in their usual order. One kind: as on the rack.
      const found = theme
        ? this.places.filter(within).sort(byDay)
        : this.places.filter((p) => kindOf(p) === kind && (!week || p.weeks.includes(week))).sort(inOrder);
      return { ...shown(found), meant: null };
    }
    this.words ??= new Index(this.places.map(({ piece }) => piece), this.known);
    const { hits, marks, corrected } = this.words.search(query, { unfinished });
    return {
      ...shown(hits.map(({ entry }) => this.at.get(entry)!).filter(within), marks),
      meant: corrected.length ? corrected.reduce((t, { typed, meant }) => t.replace(typed, meant), query) : null,
    };
  }
}

const first = (places: Place[], most: number, marks?: ReadonlySet<string>): Rows => ({
  total: places.length,
  rows: places.slice(0, most).map((p) => rowOf(p, marks)),
});

/** Special editions first, the newest first; then the themes in their usual order. */
const inOrder = (a: Place, b: Place) => a.order - b.order || b.at - a.at;
const byDay = (a: Place, b: Place) =>
  b.at - a.at || MATERIAL_KINDS.indexOf(kindOf(a)) - MATERIAL_KINDS.indexOf(kindOf(b));
const kindOf = ({ piece }: Place) => piece.thing.kind as MaterialKind;

function rowOf({ piece, theme, day }: Place, marks: ReadonlySet<string> = new Set()): Row {
  const { href, question, quote } = piece.thing;
  const text = quote ?? piece.text ?? "";
  return {
    kind: piece.thing.kind as MaterialKind,
    href,
    title: marked(piece.title, marks),
    theme,
    day,
    question: question ?? null,
    // Two or three lines on a phone: here one compares titles.
    why: marks.size && text ? reason(text, marks, 110) : null,
  };
}
