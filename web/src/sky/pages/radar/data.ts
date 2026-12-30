/* What /radar shows, worked out from what lib/radar-data.ts keeps. Plain data: small numbers and short
 * texts, never whole posts, because all of it travels to the reader. */
import {
  groupsOf,
  LAINNYA_GROUP,
  platformsOf,
  sentimentOf,
  slugifyGroup,
  type TopicDayRow,
} from "@/lib/dashboard-metrics";
import { PLATFORM_SLUGS } from "@/data/drilldowns";
import { isPausedPlatform } from "@/lib/ingest-status";
import { isInsulting } from "@/lib/insulting-title";
import type { RadarOverview } from "@/lib/radar-data";

/** [positive, neutral, negative], in the order of the ring. */
export type Tone = [number, number, number];

export type RadarTopic = {
  /** Without the words behind the colon; for bars and bands. */
  name: string;
  full: string;
  count: number;
  sources: number;
  keywords: string[];
  posts: { title: string; author: string | null; url: string | null; tone: ToneName | null; match: number | null }[];
  outlets: { name: string; count: number }[];
  /** Per platform, in the order of `platforms`: how many, in which tone (as far as it is known), on which of the `days`. */
  counts: number[];
  tone: Tone[];
  days: number[][];
};
export type ToneName = "positive" | "neutral" | "negative";

export type RadarData = {
  /** Only those with posts this week, the largest first. */
  platforms: { key: string; count: number; tone: Tone; topTopic: string | null }[];
  /** Those of which nothing is fetched at the moment. */
  paused: string[];
  total: number;
  /** The first and the last day of the seven whose arrivals are counted, "2026-12-23". */
  from: string;
  to: string;
  unlabelled: number;
  topics: RadarTopic[];
  /** "2026-12-22" …, at most seven; empty when there are too few to show a rise or a fall. */
  days: string[];
  themes: { name: string; slug: string; counts: number[]; briefed: boolean }[];
  /** Posts that belong to none of the 14 themes. */
  outside: number;
};

const TONES: readonly ToneName[] = ["positive", "neutral", "negative"];
const DAYS = 7;
const dayInJakarta = (at: number) => new Date(at + 7 * 3_600_000).toISOString().slice(0, 10);

export function radarData({ week, topics, days: rows, briefed }: RadarOverview, now = new Date()): RadarData {
  const buckets = platformsOf(week);
  const order = buckets.map((p) => p.platform);
  const days = daysOf(rows);
  const byTopic = new Map<string, TopicDayRow[]>();
  for (const row of rows) byTopic.set(row.topic_id, [...(byTopic.get(row.topic_id) ?? []), row]);

  const shown = topics.map((topic): RadarTopic => {
    const mine = byTopic.get(topic.id) ?? [];
    const sum = (match: (row: TopicDayRow) => boolean) =>
      mine.reduce((all, row) => all + (match(row) ? row.posts : 0), 0);
    const full = topicName(topic.title);
    const seen = new Set<string>();
    return {
      name: full.split(":")[0].trim(),
      full,
      count: topic.volume,
      sources: topic.reach,
      keywords: topic.keywords.slice(0, 8).map(abbreviations),
      posts: topic.samplePosts
        .map((post) => ({
          title: headline(post.text),
          author: post.author?.trim() || null,
          url: post.url?.startsWith("http") ? post.url : null,
          tone: TONES.find((tone) => tone === post.sentimentLabel) ?? null,
          match: post.opportunity === null ? null : Math.round(post.opportunity * 100),
        }))
        // The same news of one agency stands on several sites.
        .filter(({ title }) => title && !isInsulting(title) && !seen.has(title) && seen.add(title)),
      outlets: topic.topOutlets,
      counts: order.map((p) => sum((r) => r.platform === p)),
      tone: order.map((p) => TONES.map((s) => sum((r) => r.platform === p && r.sentiment === s)) as Tone),
      days: order.map((p) => days.map((d) => sum((r) => r.platform === p && r.day === d))),
    };
  });

  const groups = groupsOf(week);
  const groupsPer = order.map((p) => groupsOf(week.filter((row) => row.platform === p)));
  return {
    platforms: buckets.map(({ platform, count }, i) => {
      const { positive, neutral, negative } = sentimentOf(week.filter((row) => row.platform === platform));
      const most = Math.max(0, ...shown.map((topic) => topic.counts[i]));
      return {
        key: platform,
        count,
        tone: [positive.count, neutral.count, negative.count],
        topTopic: most > 0 ? shown.find((topic) => topic.counts[i] === most)!.name : null,
      };
    }),
    paused: PLATFORM_SLUGS.filter((p) => isPausedPlatform(p) && !order.includes(p)),
    total: sumOf(buckets.map((p) => p.count)),
    from: dayInJakarta(now.getTime() - DAYS * 86_400_000),
    to: dayInJakarta(now.getTime()),
    unlabelled: sentimentOf(week).unlabelled,
    topics: shown,
    days,
    themes: groups
      .filter(({ group }) => group !== LAINNYA_GROUP)
      .map(({ group }) => ({
        name: group,
        slug: slugifyGroup(group),
        counts: groupsPer.map((per) => per.find((g) => g.group === group)?.posts ?? 0),
        briefed: briefed.includes(group),
      })),
    outside: groups.find(({ group }) => group === LAINNYA_GROUP)?.posts ?? 0,
  };
}

export const sumOf = (numbers: readonly number[]) => numbers.reduce((a, b) => a + b, 0);

/**
 * The days of the stream: the last seven on which a topic had posts. Topics are found once or twice a
 * week, so the days since then have none yet and are left out instead of falling to zero. With fewer
 * than three days left there is no rise and fall to show.
 */
function daysOf(rows: readonly TopicDayRow[]): string[] {
  const perDay = new Map<string, number>();
  for (const { day, posts } of rows) perDay.set(day, (perDay.get(day) ?? 0) + posts);
  // A few videos turn up long after their day; a day with hardly any posts is no day of this week.
  const enough = Math.max(1, Math.max(0, ...perDay.values()) * 0.03);
  const last = [...perDay].filter(([, posts]) => posts >= enough).map(([day]) => day).sort().at(-1);
  if (!last) return [];
  const days = Array.from({ length: DAYS }, (_, i) =>
    new Date(Date.parse(last) - (DAYS - 1 - i) * 86_400_000).toISOString().slice(0, 10),
  );
  const first = days.findIndex((day) => (perDay.get(day) ?? 0) >= enough);
  return days.length - first < 3 ? [] : days.slice(first);
}

/** "Magnet Hukum: …" is the clustering's own name for a topic that collects; nobody outside needs the word. */
export const topicName = (label: string) => label.replace(/^Magnet\s+/, "").trim();

/** The first line of a post, whole words, at most `max` letters. */
export function headline(text: string | null, max = 112): string {
  const line = (text ?? "").split("\n").find((l) => l.trim())?.trim() ?? "";
  return line.length <= max ? line : `${line.slice(0, max - 2).replace(/\s+\S*$/, "")} …`;
}

const ABBREVIATIONS =
  /\b(as|bmkg|bnpb|bpbd|kpk|apbd|apbn|bbm|bts|pn|fc|pss|irgc|dbd|phk|mtq|pdip|uu|umkm|ihsg|mbg|dpr|tni|polri|mui|psi|bgn|who|pbb|asn|pppk|ai|bpjs)\b/g;
/** The keywords come in small letters only. */
const abbreviations = (word: string) => word.replace(ABBREVIATIONS, (letters) => letters.toUpperCase());
