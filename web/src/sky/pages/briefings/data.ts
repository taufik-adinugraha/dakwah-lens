import {
  BRIEFING_GROUPS,
  briefingSlug,
  FIQH_GROUP,
  TAFSIR_GROUP,
  type SpecialBriefing,
  type ThemeBriefing,
} from "@/lib/briefing-data";
import type { BriefingHub, HubArticle, HubPiece, HubTrack } from "@/lib/briefing-hub";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import type { RadarOverview } from "@/lib/radar-data";
import { radarData } from "@/sky/pages/radar/data";

import { shortName } from "./names";
import { drawingsFor } from "./pictures";

export type MaterialTheme = {
  /** "sosial-keluarga": its object, and `?tema=` in the address. */
  slug: string;
  /** "Keluarga"; `group`: "Sosial & Keluarga". */
  name: string;
  group: string;
  href: string;
  posts: number | null;
  /** Positive, neutral, negative, in percent. */
  tone: [number, number, number] | null;
  threads: string | null;
  pieces: HubPiece[];
};
export type MaterialArticle = Omit<HubArticle, "name"> & { name: string | null; drawing: string };
export type MaterialTrack = { href: string; articles: MaterialArticle[] };

export type MaterialsProps = {
  /** The day the edition came out, written out; null when there is none in the last days. */
  published: string | null;
  thisWeek: boolean;
  /** For how many days a briefing counts as the newest edition. */
  listedDays: number;
  /** At most five stand around the page's line; the first to show for each kind of material. */
  themes: MaterialTheme[];
  start: { khutbah: number; kultum: number; kisah: number };
  /** Briefings for a day of the Islamic calendar. */
  occasions: { name: string; date: string | null; href: string }[];
  /** The other themes, with the day of their last briefing. */
  others: { slug: string; name: string; group: string; href: string; date: string | null }[];
  fiqh: MaterialTrack | null;
  tafsir: MaterialTrack | null;
  /** What /radar counts this week: all posts, the largest topics, and the name of the largest. */
  week: { total: number; topics: number[]; top: string } | null;
};

/** So many objects have a place around the line; a larger edition shows the rest among the other themes. */
const AROUND = 5;
const DAY = 24 * 60 * 60 * 1000;

function trackOf(track: HubTrack | null): MaterialTrack | null {
  if (!track?.articles.length) return null;
  const drawings = drawingsFor(
    track.articles.map((a) => (track.href.includes("tafsir") ? [a.title, a.question] : [a.name, a.title, a.question])),
  );
  return { href: track.href, articles: track.articles.map((a, i) => ({ ...a, drawing: drawings[i] })) };
}

export function weekOf(overview: RadarOverview): MaterialsProps["week"] {
  const { total, topics } = radarData(overview);
  return total > 0 && topics.length > 1
    ? { total, topics: topics.slice(0, 7).map((t) => t.count), top: topics[0].name }
    : null;
}

export function materials({
  edition,
  latest,
  special,
  hub,
  overview,
  now,
  listedDays,
  day,
}: {
  edition: ReadonlyMap<string, ThemeBriefing>;
  latest: ReadonlyMap<string, ThemeBriefing>;
  special: readonly SpecialBriefing[];
  hub: BriefingHub;
  overview: RadarOverview | null;
  now: number;
  listedDays: number;
  /** Writes a date in the reader's language. */
  day: (date: Date, options: Intl.DateTimeFormatOptions) => string;
}): MaterialsProps {
  // The day the batch began: it can finish after midnight.
  const published = [...edition.values()].map((b) => b.generatedAt).sort((a, b) => a.getTime() - b.getTime())[0];

  const starts = Object.values(hub.start);
  const around = [...hub.themes]
    .sort((a, b) => Number(starts.includes(b.themeGroup)) - Number(starts.includes(a.themeGroup)))
    .slice(0, AROUND)
    .map((t) => t.themeGroup);
  // First the theme of the week's khutbah, then the rest in their usual order: the page opens with the first.
  const themes = hub.themes
    .filter((t) => around.includes(t.themeGroup))
    .sort((a, b) => Number(b.themeGroup === hub.start.khutbah) - Number(a.themeGroup === hub.start.khutbah));
  const at = (group: string | undefined) =>
    Math.max(
      0,
      themes.findIndex((t) => t.themeGroup === group),
    );

  return {
    published: published ? day(published, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : null,
    // An edition comes out on a Thursday and is this week's until the next one, with a day in hand.
    thisWeek: !!published && now - published.getTime() < 8 * DAY,
    listedDays,
    themes: themes.map((t) => ({
      slug: slugifyGroup(t.themeGroup),
      name: shortName(t.themeGroup),
      group: t.themeGroup,
      href: t.href,
      posts: t.posts,
      tone: t.sentiment && [t.sentiment.positive, t.sentiment.neutral, t.sentiment.negative],
      threads: t.threads,
      pieces: t.parts,
    })),
    start: { khutbah: at(hub.start.khutbah), kultum: at(hub.start.kultum), kisah: at(hub.start.kisah) },
    occasions: special
      .filter((b) => b.themeGroup !== FIQH_GROUP && b.themeGroup !== TAFSIR_GROUP)
      .map((b) => ({
        name: b.name,
        date:
          b.gregorianDate && !Number.isNaN(Date.parse(b.gregorianDate))
            ? day(new Date(b.gregorianDate), { day: "numeric", month: "long", year: "numeric" })
            : null,
        href: `/briefings/${b.slug}`,
      })),
    others: BRIEFING_GROUPS.filter((group) => !around.includes(group)).map((group) => {
      const last = latest.get(group);
      const slug = slugifyGroup(group);
      return {
        slug,
        name: shortName(group),
        group,
        href: last ? `/briefings/${briefingSlug(last.generatedAt, group)}` : `/groups/${slug}`,
        date: last ? day(last.generatedAt, { day: "numeric", month: "short" }) : null,
      };
    }),
    fiqh: trackOf(hub.fiqh),
    tafsir: trackOf(hub.tafsir),
    week: overview && weekOf(overview),
  };
}
