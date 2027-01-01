/* What /radar/<platform> shows, worked out from what lib/radar-data.ts keeps. Plain data, short texts. */
import type { PlatformKey } from "@/data/drilldowns";
import type { PlatformInsights } from "@/lib/briefing-data";
import { LAINNYA_GROUP, slugifyGroup, type RegionWeekRow } from "@/lib/dashboard-metrics";
import { isPausedPlatform } from "@/lib/ingest-status";
import { isInsulting } from "@/lib/insulting-title";
import type { PlatformExtras, RadarOverview } from "@/lib/radar-data";

import { headline, radarData, sumOf, topicName, type Tone, type ToneName } from "../radar/data";
import { TONES } from "./tone-lines";

/** The regions one can choose, the codes of the welcome questions (`loc_*`), from west to east. */
export const REGIONS = [
  "sumatera",
  "jabodetabek",
  "jawa_barat",
  "jawa_tengah_diy",
  "jawa_timur",
  "kalimantan",
  "sulawesi",
  "indonesia_timur",
] as const;
export type Region = (typeof REGIONS)[number];
export type Scope = "all" | "national" | "regional";

/** How many stories stand in the page; the others come when somebody asks for them. */
export const FIRST_STORIES = 13;

export type Story = {
  title: string;
  author: string | null;
  url: string | null;
  tone: ToneName | null;
  theme: string | null;
  /** 0-100: how close to what dakwah needs. */
  match: number | null;
};
export type CoverVideo = {
  title: string;
  channel: string;
  url: string | null;
  /** The video's id on YouTube, for its picture. */
  video: string | null;
  /** What its size shows: the views of the last day, or in the list of the most watched all of them. */
  views: number;
  /** All views, and how much of them the last day brought, in percent; null in the list of the most watched. */
  all: number | null;
  share: number | null;
  likes: number | null;
  comments: number | null;
};
export type EngagedPost = Pick<Story, "title" | "author" | "url"> & {
  views: number | null;
  likes: number | null;
  comments: number | null;
  /** "2026-10-01" */
  date: string | null;
};

export type SourceData = {
  platform: PlatformKey;
  paused: boolean;
  scope: Scope;
  region: Region | null;
  /** Why there is nothing to count; null when there is something. */
  empty: "paused" | "region" | "week" | null;
  total: number;
  authors: number;
  tone: Tone;
  outlets: { name: string; count: number }[];
  topics: { name: string; count: number; days: number[] | null }[];
  /** "2026-12-22" …; empty when the topics have no days here (one region, a paused platform). */
  days: string[];
  /** Only for the news: each region and the national outlets. */
  regions: { key: Region | "national"; count: number; tone: Tone }[];
  reach: { name: string; slug: string | null; value: number; percent: number | null }[];
  reachUnit: "views" | "articles" | "posts";
  rising: CoverVideo[];
  watched: CoverVideo[];
  engaged: EngagedPost[];
  stories: Story[];
  storyCounts: { all: number } & Record<ToneName, number>;
  /** Without a script the address chooses: `?nada=negative`, `?daftar=semua`. */
  toneFilter: ToneName | null;
  allStories: boolean;
};

export type SourceQuery = { scope: Scope; region: Region | null; toneFilter: ToneName | null; allStories: boolean };

/** What stands in the address, with everything unknown left out. A region wins over a scope. */
export function sourceQuery(platform: string, query: Record<string, string | string[] | undefined>): SourceQuery {
  const region = REGIONS.find((r) => r === query.region) ?? null;
  const scope = (["national", "regional"] as const).find((s) => s === query.scope) ?? "all";
  const news = platform === "mainstream";
  return {
    region: news ? region : null,
    scope: news ? (region ? "regional" : scope) : "all",
    toneFilter: TONES.find((t) => t === query.nada) ?? null,
    allStories: query.daftar === "semua",
  };
}

const http = (url: string | null | undefined) => (url?.startsWith("http") ? url : null);

const decent = ({ title }: { title: string }) => !isInsulting(title);

/** The list by closeness to what dakwah needs, as it travels to the reader. */
export const storiesOf = (live: PlatformInsights): Story[] =>
  live.topStories.map((post): Story => ({
    title: headline(post.text, 170),
    author: post.author?.trim() || null,
    url: http(post.url),
    tone: TONES.find((tone) => tone === post.sentimentLabel) ?? null,
    theme: post.themeGroup && post.themeGroup !== LAINNYA_GROUP ? post.themeGroup : null,
    match: post.dawahOpportunity === null ? null : Math.round(post.dawahOpportunity * 100),
  })).filter(decent);

export const videoId = (url: string | null) =>
  /(?:[?&]v=|youtu\.be\/|\/shorts\/)([\w-]{11})(?:[?&#/]|$)/.exec(url ?? "")?.[1] ?? null;

export function sourceData(
  platform: PlatformKey,
  query: SourceQuery,
  live: PlatformInsights | null,
  extras: PlatformExtras,
  overview: RadarOverview | null,
): SourceData {
  const paused = isPausedPlatform(platform);
  const stories = live ? storiesOf(live) : [];
  const count = (tone: ToneName) => stories.filter((s) => s.tone === tone).length;
  const filtered = query.toneFilter ? stories.filter((s) => s.tone === query.toneFilter) : stories;
  const mix = live?.sentimentMix;

  // Day after day only for the platform as a whole: /radar keeps those numbers already.
  const week = overview && !paused && query.scope === "all" ? radarData(overview) : null;
  const at = week?.platforms.findIndex((p) => p.key === platform) ?? -1;
  const days = at >= 0 ? week!.days : [];
  const topics = days.length
    ? week!.topics
        .map((topic) => ({ name: topic.name, count: topic.counts[at], days: topic.days[at] }))
        .filter((topic) => topic.count > 0)
        .sort((a, b) => b.count - a.count)
    : (live?.discoveredTopics ?? []).map((topic) => ({
        name: topicName(topic.label).split(":")[0].trim(),
        count: topic.postCount,
        days: null,
      }));

  const video = (v: { title: string; channel: string; url: string | null; views: number }): CoverVideo => ({
    title: headline(v.title, 140),
    channel: v.channel,
    url: http(v.url),
    video: videoId(v.url),
    views: v.views,
    all: null,
    share: null,
    likes: null,
    comments: null,
  });
  const byViews = (a: CoverVideo, b: CoverVideo) => b.views - a.views;

  return {
    platform,
    paused,
    scope: query.scope,
    region: query.region,
    empty: live ? null : paused ? "paused" : query.region ? "region" : "week",
    total: live?.totalPosts ?? 0,
    authors: live?.uniqueAuthors ?? 0,
    tone: [mix?.positive ?? 0, mix?.neutral ?? 0, mix?.negative ?? 0],
    outlets: (live?.topOutlets ?? []).map((o) => ({ name: o.name, count: o.articles })),
    topics,
    days: topics.length > 1 ? days : [],
    regions: platform === "mainstream" ? regionsOf(extras.regions) : [],
    reach: extras.themeGroupReach.map((row) => ({
      name: row.group,
      slug: row.group === LAINNYA_GROUP ? null : slugifyGroup(row.group),
      value: row.valueThisWeek,
      percent: row.deltaPct === null ? null : Math.round(row.deltaPct),
    })),
    reachUnit: extras.themeGroupReach[0]?.unit ?? "posts",
    rising: extras.risingVideos
      .map((v) => ({ ...video({ ...v, views: v.delta }), all: v.viewsNow, share: Math.round(v.deltaPct) }))
      .filter(decent)
      .sort(byViews),
    watched:
      platform === "youtube"
        ? extras.topEngaged
            .map((p) => ({
              ...video({ title: p.text, channel: p.author ?? "", url: p.url, views: p.views ?? 0 }),
              likes: p.likes,
              comments: p.comments,
            }))
            .filter(decent)
            .sort(byViews)
        : [],
    engaged:
      platform === "youtube"
        ? []
        : extras.topEngaged.map((p) => ({
            title: headline(p.text, 170),
            author: p.author?.trim() || null,
            url: http(p.url),
            views: p.views,
            likes: p.likes,
            comments: p.comments,
            // The day in Jakarta, seven hours ahead.
            date: p.postedAt ? new Date(+new Date(p.postedAt) + 7 * 3_600_000).toISOString().slice(0, 10) : null,
          })).filter(decent),
    stories: query.allStories ? filtered : filtered.slice(0, FIRST_STORIES),
    storyCounts: { all: stories.length, positive: count("positive"), neutral: count("neutral"), negative: count("negative") },
    toneFilter: query.toneFilter,
    allStories: query.allStories || filtered.length <= FIRST_STORIES,
  };
}

function regionsOf(rows: readonly RegionWeekRow[]): SourceData["regions"] {
  const of = (key: Region | "national") => {
    const mine = rows.filter((row) => (key === "national" ? row.region === null : row.region === key));
    const posts = (match: (row: RegionWeekRow) => boolean) => sumOf(mine.filter(match).map((row) => row.posts));
    return {
      key,
      count: posts(() => true),
      tone: TONES.map((tone) => posts((row) => row.sentiment === tone)) as Tone,
    };
  };
  return [...REGIONS, "national" as const].map(of);
}
