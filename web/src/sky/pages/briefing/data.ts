import {
  BRIEFING_GROUPS,
  briefingName,
  briefingSlug,
  DELIVERABLE_HEADING_PATTERNS,
  extractDeliverableSection,
  FIQH_GROUP,
  TAFSIR_GROUP,
  type BriefingNavigation,
  type BriefingWeek,
  type LatestBriefing,
} from "@/lib/briefing-data";
import { briefingNumbers, type BriefingNumbers } from "@/lib/briefing-numbers";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import type { DaleelRef } from "@/db/schema";
import { hadithGrade, type HadithGrade } from "@/lib/hadith-grade";
import { sectionTitle } from "@/lib/khutbah-kultum";
import { shortName } from "@/sky/pages/briefings/names";
import { flyersOf, type Flyer } from "@/sky/pages/flyers/data";
import { WORK_NOTE } from "@/sky/pages/kitab/data";

import { chaptersOf, type Chapters, type Evidence } from "./text";

type Part = keyof typeof DELIVERABLE_HEADING_PATTERNS;
const PARTS = Object.keys(DELIVERABLE_HEADING_PATTERNS) as Part[];

export type Piece = { part: Part; title: string; href: string };
export type Week = {
  /** "17–24 Des", in two halves: on a phone they stand below each other. */
  label: [string, string];
  posts: number;
  negative: number;
  /** The share of the weeks before, to compare it with. */
  usual: number | null;
};
export type Reference = {
  source: string;
  grade: HadithGrade | null;
  arabic: string;
  /** Its translation, and the one in the other language of the site. */
  translation: string;
  /** The language it is in: some passages have only an English one. */
  language: "id" | "en";
  other: string;
  /** The translations of the classics are written in markdown; those of verses, hadith and tafsir are plain lines. */
  markdown: boolean;
  /** What a passage of the classics is about, as its translation heads it: three from one kitab look alike without it. */
  about: string;
  /** Why the briefing names it. */
  note: string;
};
export type OtherBriefing = { slug: string; name: string; group: string; href: string };

export type BriefingProps = {
  /** `2026-12-24-sosial-keluarga` */
  briefing: string;
  /** Its object (sky/themes.ts). */
  theme: string;
  name: string;
  /** "17–24 Desember 2026" */
  period: string;
  /** The day it was made, and with its time. */
  date: string;
  made: string;
  minutes: number;
  /** Its week has passed. */
  older: boolean;
  url: string;
  /** Read in English while only the Indonesian text exists. */
  onlyIndonesian: boolean;
  chapters: Omit<Chapters, "daleel"> & { daleel: Chapters["daleel"] };
  numbers: BriefingNumbers | null;
  weeks: Week[];
  /** Seven weeks in a row; otherwise a week without a briefing is missing between them. */
  weeksInRow: boolean;
  /** Where the posts themselves can be read. */
  posts: string | null;
  references: Reference[];
  pieces: Piece[];
  flyers: Flyer[];
  /** The poster for a campus notice board: picture and PDF. */
  poster: { picture: string; pdf: string; file: string } | null;
  others: {
    current: OtherBriefing;
    peers: OtherBriefing[];
    previous: { href: string; date: string } | null;
    next: { href: string; date: string } | null;
  };
};
/** A theme that was never chosen yet: no page, but a friendly word and the way on. */
export type WaitingProps = { waiting: { theme: string; group: string } };

const DAY = 24 * 60 * 60 * 1000;

const PLAIN = /^(?:quran|bukhari|muslim|riyad|bulugh|tafsir)/;
const clean = (text: string | null | undefined) => (text ?? "").replace(WORK_NOTE, "").trim();

/** "### <Arabic> — Nau' Kedelapan: Berakhlak Mulia kepada Manusia" → "Berakhlak Mulia kepada Manusia". */
const headOf = (markdown: string) =>
  /^#{1,6}[ \t]+(.+)$/m
    .exec(markdown)?.[1]
    .split(/\s+—\s+/)
    .filter((part) => /\p{Script=Latin}{3}/u.test(part))
    .at(-1)
    ?.replace(/^[^:(]{2,24}:\s+/, "")
    .replace(/[*_]/g, "")
    .trim() ?? "";

const sameSource = (source: string) =>
  source
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[.,;:]+/g, "")
    .trim();

/** The passages the briefing was written from, each once: those of the theme first, then the du'a. */
export function referencesOf(
  pools: readonly (readonly DaleelRef[] | null)[],
  notes: ReadonlyMap<string, string>,
  locale: string,
): Reference[] {
  const found = new Map<string, Reference>();
  for (const ref of pools.flatMap((pool) => pool ?? [])) {
    const key = sameSource(ref.citation);
    if (found.has(key)) continue;
    const [own, other] =
      locale === "en"
        ? (["translation_en", "translation_id"] as const)
        : (["translation_id", "translation_en"] as const);
    const words = clean(ref[own]);
    const second = clean(ref[other]);
    const markdown = !!ref.corpus && !PLAIN.test(ref.corpus);
    found.set(key, {
      source: ref.citation.trim(),
      grade: hadithGrade(ref.corpus ?? "", ref.arabic ?? ""),
      arabic: (ref.arabic ?? "").trim(),
      translation: words || second,
      language: (words ? own : other) === "translation_en" ? "en" : "id",
      other: words && second !== words ? second : "",
      markdown,
      about: markdown ? headOf(words || second) : "",
      note: notes.get(key) ?? "",
    });
  }
  return [...found.values()];
}

/** The Arabic of a verse that the briefing quotes whole, in its translation only: from the passage kept with the briefing.
 *  A part of a verse, or of a hadith, stays as it is: its Arabic would say more than the words beside it. */
export function withVerses(evidence: Evidence[], refs: readonly DaleelRef[]): Evidence[] {
  const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const verses = new Map(
    refs.filter((ref) => /^QS\b/.test(ref.citation)).map((ref) => [sameSource(ref.citation), ref]),
  );
  return evidence.map((e) => {
    const verse = verses.get(sameSource(e.source));
    const whole = verse && [verse.translation_id, verse.translation_en].some((t) => t && words(t) === words(e.quote));
    return whole && !e.arabic ? { ...e, arabic: (verse.arabic ?? "").trim() } : e;
  });
}

/** "17–24 Desember 2026", "28 Desember 2026 – 4 Januari 2027" */
export function periodOf(start: Date, end: Date, locale: string, options: Intl.DateTimeFormatOptions): string {
  const [from, to] = new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    timeZone: "Asia/Jakarta",
    ...options,
  })
    .formatRange(start, end)
    .split(/[\s\u2009\u202f]*[–-][\s\u2009\u202f]*/);
  return to ? from + (/\s/.test(from) ? " – " : "–") + to : from;
}

export function weeksOf(weeks: readonly BriefingWeek[], locale: string): Pick<BriefingProps, "weeks" | "weeksInRow"> {
  const known = weeks
    .flatMap((week) => {
      const numbers = briefingNumbers(week.headlineStats);
      return numbers ? [{ ...week, numbers }] : [];
    })
    .sort((a, b) => a.periodEnd.getTime() - b.periodEnd.getTime());
  // One week is no comparison, two are only a difference.
  if (known.length < 3) return { weeks: [], weeksInRow: false };
  return {
    weeks: known.map(({ periodStart, periodEnd, numbers }) => {
      const label = periodOf(periodStart, periodEnd, locale, { day: "numeric", month: "short" });
      const [from, to] = label.split(/\s*–\s*/);
      return {
        // "17–24" + "Des", "26 Nov" + "– 3 Des".
        label: /\s/.test(from) ? [from, `– ${to}`] : [`${from}–${to.split(" ")[0]}`, to.split(" ").slice(1).join(" ")],
        posts: numbers.posts,
        negative: numbers.sentiment.negative,
        usual: numbers.baselineNegative,
      };
    }),
    weeksInRow: known.every((week, i) => {
      const gap = i === 0 ? 7 : (week.periodEnd.getTime() - known[i - 1].periodEnd.getTime()) / DAY;
      return gap > 4 && gap < 10;
    }),
  };
}

const wordsIn = (chapters: Chapters) => {
  const { summary, numbers, themes, points, daleel, others } = chapters;
  return [
    summary,
    // Beside the graphs the text of the numbers is folded away.
    numbers && null,
    themes?.lead,
    ...(themes?.themes.map((t) => t.text) ?? []),
    ...(points ? ("points" in points ? points.points.map((p) => `${p.problem} ${p.action}`) : [points.list]) : []),
    ...(daleel?.evidence.map((e) => `${e.quote} ${e.note}`) ?? []),
    ...others.map((o) => o.text),
  ]
    .filter(Boolean)
    .join(" ")
    .trim()
    .split(/\s+/).length;
};

export function briefingProps({
  row,
  navigation,
  weeks,
  locale,
  site,
  older,
  day,
}: {
  row: LatestBriefing;
  navigation: BriefingNavigation;
  weeks: readonly BriefingWeek[];
  locale: string;
  site: string;
  older: boolean;
  /** Writes a date in the reader's language. */
  day: (date: Date, options: Intl.DateTimeFormatOptions) => string;
}): BriefingProps {
  const text = locale === "en" && row.summaryMdEn ? row.summaryMdEn : row.summaryMd;
  const briefing = briefingSlug(row.generatedAt, row.themeGroup, row.occasionSlug);
  const group = row.themeGroup ?? "Lainnya";
  const theme = slugifyGroup(group);

  const found = PARTS.flatMap((part) => {
    const section = extractDeliverableSection(text, part);
    return section ? [{ part, heading: section.heading }] : [];
  });
  const headings = new Set(found.map((piece) => piece.heading));
  const chapters = chaptersOf(text, (heading) => headings.has(heading));
  if (chapters.daleel) chapters.daleel.evidence = withVerses(chapters.daleel.evidence, row.daleelRefs ?? []);
  const notes = new Map((chapters.daleel?.evidence ?? []).map((e) => [sameSource(e.source), e.note]));
  const occasion = (row.headlineStats as { gregorian_date?: unknown } | null)?.gregorian_date;
  const holiday =
    row.occasionSlug && typeof occasion === "string" && !Number.isNaN(Date.parse(occasion)) ? new Date(occasion) : null;
  const date = { day: "numeric", month: "long", year: "numeric" } as const;
  const weekday = { weekday: "long", ...date } as const;
  const other = (themeGroup: string, slug: string): OtherBriefing => ({
    slug: slugifyGroup(themeGroup),
    name: themeGroup === FIQH_GROUP || themeGroup === TAFSIR_GROUP ? themeGroup : shortName(themeGroup),
    group: themeGroup,
    href: `/briefings/${slug}`,
  });
  // The occasion before this one isn't an earlier edition of it.
  const edition = (link: BriefingNavigation["next"]) =>
    link && !row.occasionSlug ? { href: `/briefings/${link.slug}`, date: day(link.generatedAt, date) } : null;

  return {
    briefing,
    theme,
    name: briefingName(row),
    period: holiday ? day(holiday, date) : periodOf(row.periodStart, row.periodEnd, locale, date),
    date: day(row.generatedAt, weekday),
    made: day(row.generatedAt, { ...weekday, hour: "2-digit", minute: "2-digit" }),
    minutes: Math.max(1, Math.round(wordsIn(chapters) / 200)),
    older,
    url: `${site}/${locale}/d/${briefing}`,
    onlyIndonesian: locale === "en" && !row.summaryMdEn,
    chapters,
    numbers: chapters.numbers || !row.occasionSlug ? briefingNumbers(row.headlineStats) : null,
    ...weeksOf(row.occasionSlug ? [] : weeks, locale),
    posts: BRIEFING_GROUPS.includes(group) ? `/groups/${theme}` : null,
    references: referencesOf([row.daleelRefs, row.adhkarRefs], notes, locale),
    pieces: found.map(({ part, heading }) => ({
      part,
      title: sectionTitle(heading) ?? heading,
      // The article for students has a page of its own, with its discussion.
      href: part === "genz" ? `/m/${briefing}` : `/d/${briefing}/${part}`,
    })),
    flyers: flyersOf(
      [{ slug: briefing, theme: row.themeGroup, occasion: row.occasionSlug ? briefingName(row) : null, day: "", text }],
      locale,
    ),
    poster:
      headings.size && found.some((piece) => piece.part === "genz")
        ? {
            picture: `/api/briefings/${briefing}/flyer?variant=poster&lang=${locale === "en" ? "en" : "id"}`,
            pdf: `/api/briefings/${briefing}/flyer?variant=poster&format=pdf&lang=${locale === "en" ? "en" : "id"}`,
            file: `dakwah-lens_${briefing}_poster-mahasiswa`,
          }
        : null,
    others: {
      current: other(group, briefing),
      // An occasion's own address isn't known here; its briefing has a place on /briefings.
      peers: [...navigation.peers.values()]
        .filter((p) => p.themeGroup && p.themeGroup !== group)
        .filter((p) => [...BRIEFING_GROUPS, FIQH_GROUP, TAFSIR_GROUP].includes(p.themeGroup!))
        .map((p) => other(p.themeGroup!, p.slug)),
      previous: edition(navigation.previous),
      next: edition(navigation.next),
    },
  };
}
