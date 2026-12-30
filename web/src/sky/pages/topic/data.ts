/* What /groups/<theme> shows, worked out from the few rows its page reads. Plain data: all of it travels to the reader. */
import { topicName, type Tone, type ToneName } from "../radar/data";
import { TONES } from "../radar-source/tone-lines";

export type DayRow = { day: string; platform: string; tone: string | null; posts: number };
export type TopicRow = { topic: string | null; day: string; posts: number };

export type Post = {
  id: string;
  title: string;
  author: string | null;
  url: string | null;
  platform: string;
  /** "28 Desember" */
  day: string | null;
  tone: ToneName | null;
};

export type Topic = {
  id: string;
  name: string;
  posts: number;
  keywords: string[];
  /** The one topic of each theme that gathers whatever uses its words ("Magnet …" in the clustering); the others are events. */
  byWords: boolean;
};

export type TopicData = {
  slug: string;
  theme: string;
  /** The most talked about first; each counted over its own seven days, as on the page of that topic. */
  topics: Topic[];
  /** Only this topic is shown; null: the whole theme. */
  chosen: Topic | null;
  /** "2026-12-22" …, seven, the last being the last with posts. Everything on the page is of these days. */
  days: string[];
  /** How many of the last days can still grow: news arrives late. */
  growing: number;
  /** From below to above: the news, the videos, whatever else there is; per day. */
  layers: { platform: string; days: number[] }[];
  /** Posts nobody has judged yet are not in it. */
  tone: Tone;
  /** `date` only when it isn't this week's. */
  briefing: { href: string; date: string | null } | null;
};

const DAYS = 7;
const ORDER = ["mainstream", "youtube"];
const place = (platform: string) => (ORDER.includes(platform) ? ORDER.indexOf(platform) : ORDER.length);
const sum = (rows: readonly { posts: number }[]) => rows.reduce((all, row) => all + row.posts, 0);
const before = (day: string, days: number) =>
  new Date(Date.parse(day) - days * 86_400_000).toISOString().slice(0, 10);

/** The seven days up to the last with posts. Posts get their theme in the night after they came, and their topic once or
 *  twice a week, so the days since then stay out instead of falling to zero. A date in the future is a mistake. */
function weekOf(rows: readonly { day: string }[], today: string): string[] {
  const last = rows.map((row) => row.day).filter((day) => day <= today).sort().at(-1);
  return last ? Array.from({ length: DAYS }, (_, i) => before(last, DAYS - 1 - i)) : [];
}

export function topicData({
  slug,
  theme,
  topics,
  topicRows,
  chosen,
  rows,
  today,
  briefing,
}: {
  slug: string;
  theme: string;
  topics: readonly { id: string; label: string; keywords: string[] | null }[];
  topicRows: readonly TopicRow[];
  chosen: string | null;
  rows: readonly DayRow[];
  /** "2026-12-29", in Jakarta */
  today: string;
  briefing: TopicData["briefing"];
}): TopicData {
  const all = topics
    .map(({ id, label, keywords }): Topic => {
      const mine = topicRows.filter((row) => row.topic === id);
      const week = weekOf(mine, today);
      return {
        id,
        name: topicName(label),
        posts: sum(mine.filter((row) => week.includes(row.day))),
        keywords: (keywords ?? []).slice(0, 5),
        byWords: label.startsWith("Magnet "),
      };
    })
    .sort((a, b) => b.posts - a.posts);
  const days = weekOf(rows, today);
  const last = days.at(-1);
  const here = rows.filter((row) => days.includes(row.day));
  return {
    slug,
    theme,
    topics: all,
    chosen: all.find((topic) => topic.id === chosen) ?? null,
    days,
    growing: last && last >= before(today, 1) ? 2 : 0,
    layers: [...new Set(here.map((row) => row.platform))]
      .sort((a, b) => place(a) - place(b) || a.localeCompare(b))
      .map((platform) => ({
        platform,
        days: days.map((day) => sum(here.filter((row) => row.platform === platform && row.day === day))),
      })),
    tone: TONES.map((tone) => sum(here.filter((row) => row.tone === tone))) as Tone,
    briefing,
  };
}
