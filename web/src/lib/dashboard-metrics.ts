/**
 * Media figures for /radar, the theme rooms and the admin pages, and the 14 theme groups.
 *
 * Every function returns real rows, or null / an empty array when the corpus doesn't have enough
 * activity yet: the page then shows a "—" or a hint, never a made-up figure. Nothing is cached here;
 * lib/radar-data.ts and lib/briefing-data.ts keep what they show.
 *
 * Named after the old signed-in dashboard, whose own figures went with it on 2026-12-26.
 */

import { sql } from "drizzle-orm";

import { db } from "@/db";

/* ─────────────────────────────────────────────────────────────
 * Top Issues — top N topics by 7-day post volume, with sentiment
 * ───────────────────────────────────────────────────────────── */

export type TopIssue = {
  id: string;
  title: string;
  platform: string;
  keywords: string[];
  volume: number;
  reach: number;
  /** [positive %, neutral %, concerned %] — already 0–100, sums to ≤100. */
  sentiment: [number, number, number];
  /** Raw sentiment counts for the detail modal — Σ may differ from volume
   *  when some posts have no sentiment label. */
  sentimentCounts: { positive: number; neutral: number; negative: number };
  /** Top-N posts in this topic, highest opportunity first. The dashboard
   *  card itself doesn't show these — they populate the detail modal. */
  samplePosts: Array<{
    id: string;
    text: string;
    author: string | null;
    url: string | null;
    sentimentLabel: string | null;
    opportunity: number | null;
    postedAt: Date | null;
  }>;
  /** Top outlets/accounts covering this topic with their post counts. */
  topOutlets: Array<{ name: string; count: number }>;
};

type TopIssueRow = {
  id: string;
  label: string;
  platform: string;
  keywords: string[] | null;
  volume: number;
  reach: number;
  n_pos: number;
  n_neu: number;
  n_neg: number;
};

type TopIssuePostRow = {
  topic_id: string;
  id: string;
  text: string;
  author: string | null;
  url: string | null;
  sentiment_label: string | null;
  opportunity: number | null;
  posted_at: Date | null;
};

type TopIssueOutletRow = {
  topic_id: string;
  name: string;
  count: number;
};

export async function getTopIssues(limit = 3): Promise<TopIssue[]> {
  const rows = (await db.execute(sql`
    SELECT
      t.id::text AS id,
      t.label AS label,
      t.platform AS platform,
      t.keywords AS keywords,
      count(p.id)::int AS volume,
      count(DISTINCT p.author) FILTER (WHERE p.author IS NOT NULL)::int AS reach,
      count(*) FILTER (WHERE p.sentiment_label = 'positive')::int AS n_pos,
      count(*) FILTER (WHERE p.sentiment_label = 'neutral')::int  AS n_neu,
      count(*) FILTER (WHERE p.sentiment_label = 'negative')::int AS n_neg
    FROM topics t
    JOIN social_posts p
      ON p.topic_id = t.id
     AND p.posted_at >= now() - interval '7 days'
    -- Exclude the canonical catch-all bucket "Lainnya — Tidak
    -- Terklasifikasi" and any historical variants (added 2026-06-07).
    -- With ~25% of weekly posts landing in the fallback it would
    -- otherwise dominate the trending list AND the bar-width
    -- normalization in TrendingTopicsList — the filtered universe
    -- here re-normalises the bars to the actually-trending themes.
    WHERE t.label NOT ILIKE 'lainnya%'
    GROUP BY t.id, t.label, t.platform, t.keywords
    HAVING count(p.id) >= 2
    ORDER BY volume DESC
    LIMIT ${limit}
  `)) as unknown as TopIssueRow[];

  if (rows.length === 0) return [];

  const topicIds = rows.map((r) => r.id);

  // Sample posts per topic — pick top-5 by opportunity score so the modal
  // surfaces the strongest da'wah signal in the cluster, not just whatever
  // happened to be ingested most recently. ROW_NUMBER() inside a CTE so
  // we can take N per topic in one query.
  const postRows = (await db.execute(sql`
    SELECT topic_id, id, text, author, url, sentiment_label, opportunity, posted_at
    FROM (
      SELECT
        sp.topic_id::text AS topic_id,
        sp.id::text AS id,
        sp.text AS text,
        sp.author AS author,
        sp.url AS url,
        sp.sentiment_label AS sentiment_label,
        sp.dawah_opportunity AS opportunity,
        sp.posted_at AS posted_at,
        ROW_NUMBER() OVER (
          PARTITION BY sp.topic_id
          ORDER BY COALESCE(sp.dawah_opportunity, 0) DESC,
                   sp.posted_at DESC
        ) AS rn
      FROM social_posts sp
      WHERE sp.topic_id::text = ANY (${sql.raw(`ARRAY[${topicIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(",")}]::text[]`)})
        AND sp.posted_at >= now() - interval '7 days'
    ) ranked
    WHERE rn <= 5
    ORDER BY topic_id, rn
  `)) as unknown as TopIssuePostRow[];

  // Top 3 outlets per topic by post count.
  const outletRows = (await db.execute(sql`
    SELECT topic_id, author AS name, count
    FROM (
      SELECT
        sp.topic_id::text AS topic_id,
        sp.author AS author,
        count(*)::int AS count,
        ROW_NUMBER() OVER (
          PARTITION BY sp.topic_id ORDER BY count(*) DESC
        ) AS rn
      FROM social_posts sp
      WHERE sp.topic_id::text = ANY (${sql.raw(`ARRAY[${topicIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(",")}]::text[]`)})
        AND sp.author IS NOT NULL
        AND sp.posted_at >= now() - interval '7 days'
      GROUP BY sp.topic_id, sp.author
    ) ranked
    WHERE rn <= 3
    ORDER BY topic_id, rn
  `)) as unknown as TopIssueOutletRow[];

  const postsByTopic = new Map<string, TopIssuePostRow[]>();
  for (const p of postRows) {
    const list = postsByTopic.get(p.topic_id) ?? [];
    list.push(p);
    postsByTopic.set(p.topic_id, list);
  }
  const outletsByTopic = new Map<string, TopIssueOutletRow[]>();
  for (const o of outletRows) {
    const list = outletsByTopic.get(o.topic_id) ?? [];
    list.push(o);
    outletsByTopic.set(o.topic_id, list);
  }

  return rows.map((r) => {
    const labelled = r.n_pos + r.n_neu + r.n_neg;
    let sentiment: [number, number, number] = [0, 0, 0];
    if (labelled > 0) {
      sentiment = [
        Math.round((r.n_pos / labelled) * 100),
        Math.round((r.n_neu / labelled) * 100),
        Math.round((r.n_neg / labelled) * 100),
      ];
    } else {
      // No sentiment labels — show a neutral bar rather than a
      // misleading 0/0/0.
      sentiment = [0, 100, 0];
    }
    return {
      id: r.id,
      title: r.label,
      platform: r.platform,
      keywords: r.keywords ?? [],
      volume: Number(r.volume),
      reach: Number(r.reach),
      sentiment,
      sentimentCounts: {
        positive: Number(r.n_pos),
        neutral: Number(r.n_neu),
        negative: Number(r.n_neg),
      },
      samplePosts: (postsByTopic.get(r.id) ?? []).map((p) => ({
        id: p.id,
        text: p.text,
        author: p.author,
        url: p.url,
        sentimentLabel: p.sentiment_label,
        opportunity: p.opportunity != null ? Number(p.opportunity) : null,
        postedAt: p.posted_at,
      })),
      topOutlets: (outletsByTopic.get(r.id) ?? []).map((o) => ({
        name: o.name,
        count: Number(o.count),
      })),
    };
  });
}

/* ─────────────────────────────────────────────────────────────
 * Rising videos — biggest engagement_views delta in the last 24h
 * ───────────────────────────────────────────────────────────── */

export type RisingVideo = {
  postId: string;
  title: string;
  channel: string;
  url: string | null;
  viewsNow: number;
  viewsThen: number;
  delta: number;
  deltaPct: number;
};

/**
 * Find YouTube videos whose view count grew the most in the last `windowHours`.
 *
 * Compares the latest `social_post_metrics` snapshot to the most recent
 * snapshot from BEFORE `now() - windowHours`. Returns the top `limit`
 * by absolute delta. Filters to videos with at least `minBaseline` prior
 * views so a brand-new video going 0 → 5K doesn't dominate the list as
 * a `∞%` outlier — we want "actually viral," not "freshly posted."
 *
 * Returns empty list until the time-series table has 2+ days of data.
 */
export async function getRisingVideos(
  limit = 5,
  windowHours = 24,
  minBaseline = 500,
): Promise<RisingVideo[]> {
  const rows = (await db.execute(sql`
    WITH latest AS (
      SELECT DISTINCT ON (social_post_id)
        social_post_id, engagement_views AS views_now, captured_at
      FROM social_post_metrics
      ORDER BY social_post_id, captured_at DESC
    ),
    baseline AS (
      SELECT DISTINCT ON (social_post_id)
        social_post_id, engagement_views AS views_then
      FROM social_post_metrics
      WHERE captured_at < now() - (${windowHours} || ' hours')::interval
      ORDER BY social_post_id, captured_at DESC
    )
    SELECT
      sp.id::text AS post_id,
      sp.text AS title,
      sp.author AS channel,
      sp.url AS url,
      l.views_now::bigint AS views_now,
      b.views_then::bigint AS views_then
    FROM latest l
    JOIN baseline b ON b.social_post_id = l.social_post_id
    JOIN social_posts sp ON sp.id = l.social_post_id
    WHERE l.views_now > b.views_then
      AND b.views_then >= ${minBaseline}
      AND sp.platform = 'youtube'
    ORDER BY (l.views_now - b.views_then) DESC
    LIMIT ${limit}
  `)) as unknown as Array<{
    post_id: string;
    title: string;
    channel: string;
    url: string | null;
    views_now: number;
    views_then: number;
  }>;

  return rows.map((r) => {
    const viewsNow = Number(r.views_now);
    const viewsThen = Number(r.views_then);
    const delta = viewsNow - viewsThen;
    // `deltaPct` is "share of total views that came from the past 24h"
    // = delta / views_now × 100, bounded 0-100. Previously this was
    // delta / views_then × 100 (growth-rate vs prior baseline), which
    // was mathematically correct but produced eye-watering "+3436%"
    // numbers for breakout videos with tiny pre-baselines. The new
    // metric reads cleanly ("97% of total views are from the past
    // 24h") and stays bounded, while the sort order is unchanged
    // (still ORDER BY absolute delta DESC).
    const deltaPct = viewsNow > 0 ? (delta / viewsNow) * 100 : 0;
    return {
      postId: r.post_id,
      title: (r.title?.split("\n")[0] ?? r.title ?? "").slice(0, 120),
      channel: r.channel ?? "?",
      url: r.url,
      viewsNow,
      viewsThen,
      delta,
      deltaPct,
    };
  });
}

/* ─────────────────────────────────────────────────────────────
 * Per-channel YouTube health — engagement aggregates for the
 * /admin/system/youtube-channels surface
 * ───────────────────────────────────────────────────────────── */

export type ChannelHealth = {
  channelId: string;
  name: string;
  category: string;
  videos7d: number;
  totalViews7d: number;
  avgViews7d: number;
  maxViews7d: number;
  lastUploadAt: string | null;
};

/**
 * For each verified+enabled `youtube_channels` row, compute aggregates
 * over the last 7 days of its uploads (via `social_posts.author` matched
 * to `youtube_channels.name`). Powers the "which channels are actually
 * reaching audiences" view.
 *
 * Channels that haven't been ingested yet (post-2026-05-25 fresh seed,
 * or just-added channels) appear with all zeros + null last_upload.
 * That's the signal: "this channel is in the whitelist but we have no
 * data for it" — operator should kick a manual ingest.
 */
export async function getChannelHealth(): Promise<ChannelHealth[]> {
  const rows = (await db.execute(sql`
    SELECT
      yc.channel_id,
      yc.name,
      yc.category,
      COALESCE(agg.videos_7d, 0)::int AS videos_7d,
      COALESCE(agg.total_views_7d, 0)::bigint AS total_views_7d,
      COALESCE(agg.avg_views_7d, 0)::float AS avg_views_7d,
      COALESCE(agg.max_views_7d, 0)::bigint AS max_views_7d,
      agg.last_upload_at
    FROM youtube_channels yc
    LEFT JOIN LATERAL (
      SELECT
        COUNT(*) AS videos_7d,
        SUM(engagement_views) AS total_views_7d,
        AVG(engagement_views) AS avg_views_7d,
        MAX(engagement_views) AS max_views_7d,
        MAX(posted_at) AS last_upload_at
      FROM social_posts
      WHERE platform = 'youtube'
        AND author = yc.name
        AND posted_at >= now() - interval '7 days'
    ) agg ON TRUE
    WHERE yc.enabled = true AND yc.verified = true
    ORDER BY agg.total_views_7d DESC NULLS LAST, yc.name
  `)) as unknown as Array<{
    channel_id: string;
    name: string;
    category: string;
    videos_7d: number;
    total_views_7d: number;
    avg_views_7d: number;
    max_views_7d: number;
    last_upload_at: string | null;
  }>;

  return rows.map((r) => ({
    channelId: r.channel_id,
    name: r.name,
    category: r.category,
    videos7d: Number(r.videos_7d),
    totalViews7d: Number(r.total_views_7d),
    avgViews7d: Number(r.avg_views_7d),
    maxViews7d: Number(r.max_views_7d),
    lastUploadAt: r.last_upload_at,
  }));
}

/* ─────────────────────────────────────────────────────────────
 * Bucket-level engagement delta — week-over-week summed views
 * per `youtube_channels.category`, for the main dashboard pulse
 * ───────────────────────────────────────────────────────────── */

export type BucketDelta = {
  category: string;
  viewsThisWeek: number;
  viewsLastWeek: number;
  deltaPct: number | null;
};

export async function getBucketEngagementDelta(): Promise<BucketDelta[]> {
  const rows = (await db.execute(sql`
    SELECT
      yc.category,
      COALESCE(SUM(sp.engagement_views) FILTER (
        WHERE sp.posted_at >= now() - interval '7 days'
      ), 0)::bigint AS views_this,
      COALESCE(SUM(sp.engagement_views) FILTER (
        WHERE sp.posted_at >= now() - interval '14 days'
          AND sp.posted_at <  now() - interval '7 days'
      ), 0)::bigint AS views_last
    FROM youtube_channels yc
    LEFT JOIN social_posts sp
      ON sp.platform = 'youtube'
     AND sp.author = yc.name
     AND sp.posted_at >= now() - interval '14 days'
    WHERE yc.enabled = true AND yc.verified = true
    GROUP BY yc.category
    ORDER BY views_this DESC
  `)) as unknown as Array<{
    category: string;
    views_this: number;
    views_last: number;
  }>;

  return rows.map((r) => {
    const viewsThis = Number(r.views_this);
    const viewsLast = Number(r.views_last);
    return {
      category: r.category,
      viewsThisWeek: viewsThis,
      viewsLastWeek: viewsLast,
      deltaPct:
        viewsLast > 0 ? ((viewsThis - viewsLast) / viewsLast) * 100 : null,
    };
  });
}


/* ─────────────────────────────────────────────────────────────
 * THEME-GROUP REACH per platform — WoW.
 *
 * Replaces the 9-PRD dawah-category panel on /briefings/[platform].
 * Same shape (per-bucket value + delta + unit), but buckets are the
 * 14 THEME_GROUPS (+ Lainnya) instead of the 9 internal scoring
 * categories. The 9 categories stay as a sub-signal inside briefings;
 * the public per-platform surface uses theme groups only since
 * 2026-06-05.
 *
 * Filter: rows with `theme_group IS NOT NULL` (Gemini-judged at
 * ingest since 2026-06-04). Older rows without theme_group fall to
 * Lainnya here so the panel always tallies the full platform pool.
 * ───────────────────────────────────────────────────────────── */
export type ThemeGroupReach = {
  group: string;
  valueThisWeek: number;
  valueLastWeek: number;
  deltaPct: number | null;
  unit: "views" | "articles" | "posts";
};

export async function getThemeGroupReachDelta(
  platform: string,
): Promise<ThemeGroupReach[]> {
  const useCount = platform === "mainstream" || platform === "instagram";
  const unit: ThemeGroupReach["unit"] = useCount
    ? platform === "mainstream"
      ? "articles"
      : "posts"
    : "views";

  const windowedMetric = (where: ReturnType<typeof sql>) =>
    useCount
      ? sql`COUNT(*) FILTER (WHERE ${where})`
      : sql`COALESCE(SUM(sp.engagement_views) FILTER (WHERE ${where}), 0)`;

  const rows = (await db.execute(sql`
    SELECT
      COALESCE(sp.theme_group, 'Lainnya') AS theme_group,
      ${windowedMetric(sql`sp.posted_at >= now() - interval '7 days'`)}::bigint AS metric_this,
      ${windowedMetric(sql`sp.posted_at >= now() - interval '14 days' AND sp.posted_at < now() - interval '7 days'`)}::bigint AS metric_last
    FROM social_posts sp
    WHERE sp.platform = ${platform}
      AND sp.posted_at >= now() - interval '14 days'
    GROUP BY COALESCE(sp.theme_group, 'Lainnya')
    ORDER BY metric_this DESC
  `)) as unknown as Array<{
    theme_group: string;
    metric_this: number;
    metric_last: number;
  }>;

  return rows.map((r) => {
    const thisWeek = Number(r.metric_this);
    const lastWeek = Number(r.metric_last);
    const thinBaseline = lastWeek < Math.max(10, thisWeek * 0.05);
    return {
      group: r.theme_group,
      valueThisWeek: thisWeek,
      valueLastWeek: lastWeek,
      deltaPct:
        lastWeek > 0 && !thinBaseline
          ? ((thisWeek - lastWeek) / lastWeek) * 100
          : null,
      unit,
    };
  });
}

/* ─────────────────────────────────────────────────────────────
 * Coverage breakdowns — 7d snapshots that complement the existing
 * sparkline + top-issue cards on the Data tab. Three slices:
 *   - per-platform post counts (where the signal came from)
 *   - sentiment composition (positive / neutral / negative)
 *   - topic distribution (top N labelled clusters)
 *
 * All three pull from `social_posts` and use the same 7d window so
 * the percentages are comparable across cards.
 * ───────────────────────────────────────────────────────────── */

export type PlatformBucket = {
  platform: string;
  count: number;
  pct: number;
};

/**
 * Posts ingested per platform in the last 7 days. Sorted descending
 * by count so the dominant source surfaces first. Empty platforms
 * (paused scrapers) are simply absent from the list, which is the
 * correct empty-state — no row for X / IG / TikTok while they're
 * paused per `project_pipeline_verification_state`.
 */
export async function getPlatformDistribution7d(): Promise<PlatformBucket[]> {
  const rows = (await db.execute(sql`
    SELECT platform, count(*)::int AS count
    FROM social_posts
    WHERE created_at >= now() - interval '7 days'
    GROUP BY platform
    ORDER BY count DESC
  `)) as unknown as Array<{ platform: string; count: number }>;

  const total = rows.reduce((s, r) => s + Number(r.count), 0);
  return rows.map((r) => ({
    platform: r.platform,
    count: Number(r.count),
    pct: total > 0 ? (Number(r.count) / total) * 100 : 0,
  }));
}

export type SentimentBreakdown = {
  positive: { count: number; pct: number };
  neutral: { count: number; pct: number };
  negative: { count: number; pct: number };
  total: number;
  /** Posts ingested but not yet classified (still null). Useful as a
   *  "data freshness" cue — if this is high, sentiment lines on other
   *  cards may be skewed by the unlabelled tail. */
  unlabelled: number;
};

/**
 * Overall sentiment composition for the 7d window. Excludes
 * unlabelled rows from the percentage denominator so percentages
 * always sum to ~100. Reports unlabelled separately so the UI can
 * surface the "classification in progress" signal if it's high.
 */
export async function getSentimentDistribution7d(): Promise<SentimentBreakdown> {
  const [row] = (await db.execute(sql`
    SELECT
      count(*) FILTER (WHERE sentiment_label = 'positive')::int AS positive,
      count(*) FILTER (WHERE sentiment_label = 'neutral')::int AS neutral,
      count(*) FILTER (WHERE sentiment_label = 'negative')::int AS negative,
      count(*) FILTER (WHERE sentiment_label IS NULL)::int AS unlabelled
    FROM social_posts
    WHERE created_at >= now() - interval '7 days'
  `)) as unknown as Array<{
    positive: number;
    neutral: number;
    negative: number;
    unlabelled: number;
  }>;

  const pos = Number(row?.positive ?? 0);
  const neu = Number(row?.neutral ?? 0);
  const neg = Number(row?.negative ?? 0);
  const unlabelled = Number(row?.unlabelled ?? 0);
  const total = pos + neu + neg;
  const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);
  return {
    positive: { count: pos, pct: pct(pos) },
    neutral: { count: neu, pct: pct(neu) },
    negative: { count: neg, pct: pct(neg) },
    total,
    unlabelled,
  };
}

export type SentimentByPlatformRow = {
  platform: string;
  positive: { count: number; pct: number };
  neutral: { count: number; pct: number };
  negative: { count: number; pct: number };
  total: number;
  unlabelled: number;
};

/**
 * Per-platform sentiment composition for the 7d window. Returns one
 * row for each of the 5 product-supported platforms in a fixed order
 * (mainstream, x, youtube, tiktok, instagram) — including zero-volume
 * platforms so the "show by platform" dialog can render a stable
 * 5-row grid regardless of ingest state.
 */
export async function getSentimentByPlatform7d(): Promise<
  SentimentByPlatformRow[]
> {
  const rows = (await db.execute(sql`
    SELECT
      platform,
      count(*) FILTER (WHERE sentiment_label = 'positive')::int AS positive,
      count(*) FILTER (WHERE sentiment_label = 'neutral')::int  AS neutral,
      count(*) FILTER (WHERE sentiment_label = 'negative')::int AS negative,
      count(*) FILTER (WHERE sentiment_label IS NULL)::int      AS unlabelled
    FROM social_posts
    WHERE created_at >= now() - interval '7 days'
    GROUP BY platform
  `)) as unknown as Array<{
    platform: string;
    positive: number;
    neutral: number;
    negative: number;
    unlabelled: number;
  }>;

  const byPlatform = new Map(rows.map((r) => [r.platform, r]));
  // Fixed display order — keeps the dialog UI consistent even when a
  // platform has zero rows.
  const ORDER = ["mainstream", "x", "youtube", "tiktok", "instagram"];
  return ORDER.map((platform) => {
    const r = byPlatform.get(platform);
    const pos = Number(r?.positive ?? 0);
    const neu = Number(r?.neutral ?? 0);
    const neg = Number(r?.negative ?? 0);
    const unl = Number(r?.unlabelled ?? 0);
    const total = pos + neu + neg;
    const pct = (n: number) => (total > 0 ? (n / total) * 100 : 0);
    return {
      platform,
      positive: { count: pos, pct: pct(pos) },
      neutral: { count: neu, pct: pct(neu) },
      negative: { count: neg, pct: pct(neg) },
      total,
      unlabelled: unl,
    };
  });
}

export type TopicBucket = {
  id: string;
  label: string;
  platform: string;
  keywords: string[];
  count: number;
  pct: number;
  /** Coarse-grained group (e.g. "Hukum & Keadilan", "Ekonomi & Bisnis").
   *  Derived from the topic label via THEME_GROUPS regex matching.
   *  UI can use this to render a collapsed group-first view that
   *  expands into the fine themes. */
  group: string;
};

/** Maps fine-grained topic labels to coarse-grained groups. Each group
 *  has 0+ regex patterns; the first match wins. Labels that match no
 *  pattern fall into "Lainnya" (catch-all group, NOT the same as the
 *  Tidak Terklasifikasi fallback topic).
 *
 *  Defined in code (not DB) so it can be edited freely without
 *  migrations and applied as a presentation projection. Static themes
 *  always end up in their intended group; dynamic Gemini themes match
 *  by regex on their generated label. */
export const THEME_GROUPS: ReadonlyArray<{ group: string; patterns: RegExp[] }> = [
  {
    group: "Hukum & Keadilan",
    patterns: [
      /korupsi/i,
      /pengkhianatan amanah/i,
      /kriminalitas/i,
      /kejahatan/i,
      /pembunuhan/i,
      /penipuan/i,
    ],
  },
  {
    group: "Sosial & Keluarga",
    patterns: [
      /kekerasan seksual/i,
      /perlindungan anak/i,
      /isu sosial/i,
      /keluarga/i,
      /kdrt/i,
      /\blgbt\b/i,
      /kontroversi sosial/i,
      /pelecehan/i,
    ],
  },
  {
    group: "Ekonomi & Bisnis",
    patterns: [
      /ekonomi/i,
      /kesejahteraan rakyat/i,
      /bisnis/i,
      /wirausaha/i,
      /rupiah/i,
      /crypto/i,
      /trading/i,
      /investasi/i,
      /umkm/i,
    ],
  },
  {
    group: "Aqidah & Ibadah",
    patterns: [
      /ibadah/i,
      /haji/i,
      /kurban/i,
      /idul adha/i,
      /hijrah/i,
      /mualaf/i,
      /inspirasi spiritual/i,
      /fatwa/i,
      /hukum islam/i,
      /polemik aqidah/i,
      /sektarian/i,
    ],
  },
  {
    group: "Kesehatan & Kehidupan",
    patterns: [/kesehatan/i, /penyakit/i, /kesehatan mental/i, /kesejahteraan jiwa/i],
  },
  {
    group: "Pendidikan & SDM",
    patterns: [/pendidikan/i, /sekolah/i, /literasi/i, /sdm/i, /kualitas sdm/i],
  },
  {
    group: "Lingkungan & Bencana",
    patterns: [
      /bencana/i,
      /lingkungan/i,
      /pengelolaan sampah/i,
      /tragedi/i,
      /kecelakaan/i,
      /lalu lintas/i,
    ],
  },
  {
    group: "Pemerintahan & Kebijakan",
    patterns: [
      /pemerintahan/i,
      /otonomi daerah/i,
      /kebijakan publik/i,
      /birokrasi/i,
      /otda/i,
      /program pemerintah/i,
      /makan bergizi/i,
      /\bmbg\b/i,
      /pancasila/i,
      /integritas bangsa/i,
      /nasionalisme/i,
    ],
  },
  {
    group: "Patologi Sosial Digital",
    patterns: [
      /judi online/i,
      /\bjudi\b/i,
      /\bjudol\b/i,
      /pinjol/i,
      /pinjaman online/i,
      /\butang\b/i,
      /\bhutang\b/i,
      /narkoba/i,
      /penyalahgunaan obat/i,
    ],
  },
  {
    group: "Teknologi & AI",
    patterns: [
      /teknologi/i,
      /kecerdasan buatan/i,
      /\bai\b/i,
      /chatgpt/i,
      /gemini/i,
      /artificial intelligence/i,
      /machine learning/i,
    ],
  },
  {
    group: "Pekerja & Pertanian Rakyat",
    patterns: [
      /buruh/i,
      /tenaga kerja/i,
      /pekerja rumah tangga/i,
      /upah minimum/i,
      /bpjs ketenagakerjaan/i,
      /ketahanan pangan/i,
      /pertanian/i,
      /petani/i,
      /pupuk/i,
      /bulog/i,
      /nelayan/i,
    ],
  },
  {
    group: "Konflik & Geopolitik",
    patterns: [
      /palestina/i,
      /solidaritas umat/i,
      /konflik internasional/i,
      /hubungan internasional/i,
      /geopolitik/i,
    ],
  },
  {
    group: "Inspirasi & Kisah Pribadi",
    patterns: [/inspirasi/i, /kisah hidup/i, /pengalaman pribadi/i, /renungan/i, /motivasi/i],
  },
  {
    group: "Toleransi & Lintas-Iman",
    patterns: [/toleransi/i, /keberagaman/i, /lintas[\s-]?iman/i, /moderasi beragama/i, /pluralisme/i],
  },
];

/** Apply THEME_GROUPS to derive the coarse group for a topic label.
 *  First-match wins. Falls back to "Lainnya" when no pattern matches —
 *  this is distinct from the "Tidak Terklasifikasi" fallback topic
 *  (which is a topic that lives in the topics table). "Lainnya" here
 *  means "we have a topic but it doesn't fit any of our groups yet,"
 *  which is a signal to extend THEME_GROUPS rather than a problem. */
export function classifyThemeGroup(label: string): string {
  for (const { group, patterns } of THEME_GROUPS) {
    if (patterns.some((p) => p.test(label))) return group;
  }
  return LAINNYA_GROUP;
}

export const LAINNYA_GROUP = "Lainnya" as const;

/** Stable URL/storage slug for a group name. Mirror of the Python
 *  `slugify_group` in `api/services/theme_groups.py` — keep these
 *  in sync if you tweak either. Examples:
 *    "Hukum & Keadilan"          → "hukum-keadilan"
 *    "Pekerja & Pertanian Rakyat" → "pekerja-pertanian-rakyat"
 *    "Teknologi & AI"            → "teknologi-ai"
 *    "Toleransi & Lintas-Iman"   → "toleransi-lintas-iman"
 */
export function slugifyGroup(group: string): string {
  return group
    .toLowerCase()
    .replace(/\s*&\s*/g, " ")          // drop ampersands without leaving "--"
    .replace(/[^a-z0-9-]+/g, " ")       // anything else (incl. accented) → space
    .trim()
    .replace(/\s+/g, "-");              // collapse spaces → hyphens
}

/** Precomputed slug → label map for fast inverse lookup. */
export const GROUP_BY_SLUG: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(THEME_GROUPS.map((tg) => [slugifyGroup(tg.group), tg.group])),
);

/** All 14 group labels in canonical reading order (matches THEME_GROUPS). */
export const ALL_GROUP_LABELS: readonly string[] = THEME_GROUPS.map((tg) => tg.group);

/**
 * Top N topics by post count in the last 7 days. Distinguishes from
 * `getTopIssues` (which returns 3 with full sentiment+sample details
 * for the hero cards) — this returns a leaner list of ~10 for the
 * "everything else" distribution card. No sentiment / sample posts;
 * just `(label, platform, count, pct)`.
 *
 * `pct` is share of TOTAL 7d posts (not topic-only), so reading
 * "X% of all this week's posts cluster here" is correct.
 */
export async function getTopicDistribution7d(
  limit = 10,
): Promise<TopicBucket[]> {
  // One round-trip — JOIN topics → counted posts, scalar subquery for
  // the per-topic-classified total. The Lainnya catch-all is excluded
  // from BOTH the result set AND the denominator since 2026-06-04:
  // including it visually drowned out signal-bearing topics + inflated
  // the denominator so every real topic's pct looked smaller than its
  // share-of-conversation actually was. Posts with NULL topic_id are
  // also excluded (they're effectively uncategorized).
  const rows = (await db.execute(sql`
    WITH classified AS (
      SELECT sp.id, sp.topic_id
      FROM social_posts sp
      JOIN topics t ON sp.topic_id = t.id
      WHERE sp.created_at >= now() - interval '7 days'
        AND t.label != 'Lainnya — Tidak Terklasifikasi'
    ),
    total AS (SELECT count(*)::int AS n FROM classified)
    SELECT
      t.id::text AS id,
      t.label,
      t.platform,
      t.keywords AS keywords,
      count(c.id)::int AS post_count,
      (SELECT n FROM total) AS corpus_total
    FROM topics t
    LEFT JOIN classified c ON c.topic_id = t.id
    WHERE t.label != 'Lainnya — Tidak Terklasifikasi'
    GROUP BY t.id, t.label, t.platform, t.keywords
    HAVING count(c.id) > 0
    ORDER BY post_count DESC
    LIMIT ${limit}
  `)) as unknown as Array<{
    id: string;
    label: string;
    platform: string;
    keywords: unknown;
    post_count: number;
    corpus_total: number;
  }>;

  return rows.map((r) => {
    const kw = Array.isArray(r.keywords)
      ? (r.keywords as string[])
      : typeof r.keywords === "string"
        ? (JSON.parse(r.keywords) as string[])
        : [];
    const total = Number(r.corpus_total ?? 0);
    const count = Number(r.post_count);
    return {
      id: r.id,
      label: r.label,
      platform: r.platform,
      keywords: kw.slice(0, 5),
      count,
      pct: total > 0 ? (count / total) * 100 : 0,
      group: classifyThemeGroup(r.label),
    };
  });
}

export type TopicByPlatformGroup = {
  platform: string;
  topics: Array<{
    id: string;
    label: string;
    count: number;
    pct: number;
    /** Coarse-grained group, derived from label via THEME_GROUPS. */
    group: string;
  }>;
};

/**
 * Top N topics per platform for the 7d window. Returns one entry per
 * product-supported platform in fixed order (mainstream, x, youtube,
 * tiktok, instagram) — empty `topics: []` if the platform has no
 * topics yet. `pct` is share of that platform's total topic volume
 * (so percentages sum to ~100 within each platform, not across).
 *
 * Topics are now UNIFIED (cluster_topics clusters all platforms into one
 * set, `topics.platform = "all"`), so the per-platform breakdown is
 * derived from each POST's own `social_posts.platform`: for each
 * platform, the top unified topics that have posts from it in the 7d
 * window. A topic can therefore appear under multiple platforms (e.g. a
 * theme discussed on both mainstream and YouTube).
 *
 * Used by the "topics by platform" dialog on the coverage breakdown.
 */
export async function getTopicsByPlatform7d(
  perPlatform = 5,
): Promise<TopicByPlatformGroup[]> {
  // Lainnya catch-all excluded from both the result set AND the
  // platform_total denominator (since 2026-06-04) so per-topic
  // percentages represent share-of-classified-content, not share-of-
  // all-content (which Lainnya would skew downward).
  const rows = (await db.execute(sql`
    SELECT platform, id, label, post_count, platform_total
    FROM (
      SELECT
        sp.platform AS platform,
        t.id::text AS id,
        t.label AS label,
        count(sp.id) AS post_count,
        SUM(count(sp.id)) OVER (PARTITION BY sp.platform) AS platform_total,
        row_number() OVER (
          PARTITION BY sp.platform ORDER BY count(sp.id) DESC
        ) AS rn
      FROM topics t
      JOIN social_posts sp
        ON sp.topic_id = t.id
       AND sp.posted_at >= now() - interval '7 days'
      WHERE t.label != 'Lainnya — Tidak Terklasifikasi'
      GROUP BY sp.platform, t.id, t.label
    ) ranked
    WHERE rn <= ${perPlatform}
    ORDER BY platform, post_count DESC
  `)) as unknown as Array<{
    platform: string;
    id: string;
    label: string;
    post_count: number;
    platform_total: number;
  }>;

  const byPlatform = new Map<string, TopicByPlatformGroup["topics"]>();
  for (const r of rows) {
    const total = Number(r.platform_total ?? 0);
    const count = Number(r.post_count);
    const entry = {
      id: r.id,
      label: r.label,
      count,
      pct: total > 0 ? (count / total) * 100 : 0,
      group: classifyThemeGroup(r.label),
    };
    const list = byPlatform.get(r.platform) ?? [];
    list.push(entry);
    byPlatform.set(r.platform, list);
  }

  const ORDER = ["mainstream", "x", "youtube", "tiktok", "instagram"];
  return ORDER.map((platform) => ({
    platform,
    topics: byPlatform.get(platform) ?? [],
  }));
}
