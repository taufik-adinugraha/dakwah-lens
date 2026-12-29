/* What /groups/<theme> shows, worked out from the few rows its page reads. Plain data: all of it travels to the reader. */
import { topicName, type Tone, type ToneName } from "../radar/data";
import { TONES } from "../radar-source/tone-lines";

export type DayRow = { day: string; platform: string; tone: string | null; posts: number };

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
  /** Of the last seven days, the most talked about first. */
  topics: Topic[];
  /** Only this topic is shown; null: the whole theme. */
  chosen: Topic | null;
  /** "2026-12-21" …, at most eight, the last being the last with posts. */
  days: string[];
  /** How many of the last days can still grow: news arrives late. */
  growing: number;
  /** From below to above: the news, the videos, whatever else there is; per day. */
  layers: { platform: string; days: number[] }[];
  /** Of 14 days; posts nobody has judged yet are not in it. */
  tone: Tone;
  /** `date` only when it isn't this week's. */
  briefing: { href: string; date: string | null } | null;
};

const DAYS = 8;
const ORDER = ["mainstream", "youtube"];
const place = (platform: string) => (ORDER.includes(platform) ? ORDER.indexOf(platform) : ORDER.length);
const sum = (rows: readonly DayRow[]) => rows.reduce((all, row) => all + row.posts, 0);
const before = (day: string, days: number) =>
  new Date(Date.parse(day) - days * 86_400_000).toISOString().slice(0, 10);

export function topicData({
  slug,
  theme,
  topics,
  chosen,
  rows,
  today,
  briefing,
}: {
  slug: string;
  theme: string;
  topics: readonly { id: string; label: string; keywords: string[] | null; posts: number }[];
  chosen: string | null;
  rows: readonly DayRow[];
  /** "2026-12-29", in Jakarta */
  today: string;
  briefing: TopicData["briefing"];
}): TopicData {
  const all = topics
    .map(({ id, label, keywords, posts }): Topic => ({
      id,
      name: topicName(label),
      posts,
      keywords: (keywords ?? []).slice(0, 5),
      byWords: label.startsWith("Magnet "),
    }))
    .sort((a, b) => b.posts - a.posts);
  // The posts of a day get their theme in the night after it, so today is empty until then. A date in the future is a mistake.
  const last = rows.map((row) => row.day).filter((day) => day <= today).sort().at(-1);
  const days = last ? Array.from({ length: DAYS }, (_, i) => before(last, DAYS - 1 - i)) : [];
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
    tone: TONES.map((tone) => sum(rows.filter((row) => row.tone === tone))) as Tone,
    briefing,
  };
}
