import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  ArrowUpRight,
  Flame,
  Info,
  Newspaper,
  Radio,
  TrendingUp,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { I18nText } from "@/components/I18nText";
import { PlatformStoriesFilter } from "./PlatformStoriesFilter";
import {
  DRILLDOWN_CONFIGS,
  PLATFORM_SLUGS,
  type DrilldownConfig,
  type PlatformKey,
} from "@/data/drilldowns";
import { routing } from "@/i18n/routing";
import { isPausedPlatform } from "@/lib/ingest-status";
import { shared } from "@/lib/share";
import {
  type InsightsFilters,
  type PlatformInsights,
  type ScopeFilter,
  type TopEngagedPost,
} from "@/lib/briefing-data";
import {
  type RisingVideo,
  type ThemeGroupReach,
} from "@/lib/dashboard-metrics";
import {
  getCachedPlatformExtras,
  getCachedPlatformInsights,
} from "@/lib/radar-data";

export function generateStaticParams() {
  // Pre-render every (locale, platform) combination.
  return routing.locales.flatMap((locale) =>
    PLATFORM_SLUGS.map((platform) => ({ locale, platform })),
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/radar/[platform]">): Promise<Metadata> {
  const { locale, platform } = await params;
  const config = DRILLDOWN_CONFIGS[platform as PlatformKey];
  if (!config) return {};
  const t = await getTranslations({ locale });
  const platformName = t(`${config.namespace}.page_title`);
  return {
    title: platformName,
    description: t("Share.radar_platform_line", { platform: platformName }),
    openGraph: shared({ locale, picture: "/radar" }),
    // Same reasoning as /radar: keep the drill-down out of the index but
    // crawlable, so the `noindex` is actually visible to Google.
    robots: { index: false, follow: true },
  };
}

// Region picker presets — mirror the onboarding `loc_*` codes so we use the
// same vocabulary across the app. Only relevant for the `mainstream` platform.
const REGIONS = [
  "jabodetabek",
  "jawa_barat",
  "jawa_tengah_diy",
  "jawa_timur",
  "sumatera",
  "kalimantan",
  "sulawesi",
  "indonesia_timur",
] as const;

export default async function PlatformDrilldownPage({
  params,
  searchParams,
}: PageProps<"/[locale]/radar/[platform]">) {
  const { locale, platform } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const config = DRILLDOWN_CONFIGS[platform as PlatformKey];
  if (!config) notFound();

  const t = await getTranslations(config.namespace);
  const tInsights = await getTranslations({ locale, namespace: "Briefing" });

  // Scope-aware filters — only meaningful on `mainstream`. Defaults to
  // "all" so we don't surprise existing users. Region wins when both are
  // set in the query string.
  const rawScope = typeof sp.scope === "string" ? sp.scope : undefined;
  const rawRegion = typeof sp.region === "string" ? sp.region : undefined;
  const scope: ScopeFilter =
    rawScope === "national" || rawScope === "regional" || rawScope === "all"
      ? rawScope
      : "all";
  const region =
    rawRegion && (REGIONS as readonly string[]).includes(rawRegion)
      ? rawRegion
      : null;
  const filters: InsightsFilters = {
    scope: region ? "regional" : scope,
    region,
  };

  // What was fetched for this platform (or region); null when there is nothing,
  // and then the page says so and stops there.
  //
  // Per-platform secondary signals fetched in parallel:
  //   - YouTube: BOTH — rising videos (24h Δ, the only platform we
  //     snapshot today) AND top-engaged posts (absolute view count).
  //     Rising = "what's surging right now"; top-engaged = "what's
  //     dominating this week overall". Both signals are useful and
  //     complement each other.
  //   - X / Instagram: top-engaged posts only (no time series).
  //   - Mainstream / TT / FB: skip — no useful engagement signal.
  //
  // Which panels each platform gets is decided in lib/radar-data.ts, and the
  // figures are kept there (15 min, rebuilt behind a visit, loaded at boot).
  const [live, { risingVideos, topEngaged, themeGroupReach }] =
    await Promise.all([
      getCachedPlatformInsights(platform, filters),
      getCachedPlatformExtras(platform),
    ]);

  const paused = isPausedPlatform(platform);
  // One honest sentence instead of figures when there are no posts.
  const nothing = live
    ? null
    : tInsights(paused ? "platform_empty_paused" : region ? "platform_empty_region" : "platform_empty_week");

  return (
    <>
      <Hero t={t} live={live} nothing={nothing} locale={locale} />
      {/* A platform whose ingest is switched off says so under its hero
          (operator 2026-10-13: X, Instagram, TikTok, Facebook are not
          fetched; lib/ingest-status.ts). Its figures below are the last
          data fetched, not a live feed. */}
      {paused && (
        <section className="pb-4 sm:pb-6" data-platform-paused={platform}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex items-start gap-3 rounded-xl border border-hairline bg-paper-deep/60 px-4 py-3 text-sm text-ink-muted sm:px-5 sm:py-4">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" />
              <p className="leading-relaxed">
                <span className="font-semibold text-ink">
                  {tInsights("platform_paused_title")}
                </span>{" "}
                {tInsights(live ? "platform_paused_body" : "platform_paused_body_empty")}
              </p>
            </div>
          </div>
        </section>
      )}
      {platform === "mainstream" && (
        <ScopePicker
          locale={locale}
          activeScope={scope}
          activeRegion={region}
          tInsights={tInsights}
        />
      )}
      {themeGroupReach.length > 0 && (
        <ThemeGroupReachPanel rows={themeGroupReach} tInsights={tInsights} />
      )}
      {live && <LiveStream live={live} locale={locale} tInsights={tInsights} />}
      {live && <TopicChart live={live} locale={locale} tInsights={tInsights} />}
      {live && <TopOutlets t={t} live={live} locale={locale} />}
      {risingVideos.length > 0 && (
        <RisingVideosPanel videos={risingVideos} tInsights={tInsights} />
      )}
      {topEngaged.length > 0 && (
        <TopEngagedPanel
          posts={topEngaged}
          platform={platform}
          tInsights={tInsights}
          locale={locale}
        />
      )}
      {live && <TopStories config={config} t={t} live={live} tInsights={tInsights} />}
    </>
  );
}

/**
 * Scope/region picker — only rendered on `/radar/mainstream`. Each
 * pill is a plain Link with the appropriate `?scope=` or `?region=` query
 * so the page stays 100% server-rendered.
 */
function ScopePicker({
  locale,
  activeScope,
  activeRegion,
  tInsights,
}: {
  locale: string;
  activeScope: ScopeFilter;
  activeRegion: string | null;
  tInsights: Awaited<ReturnType<typeof getTranslations>>;
}) {
  const _ = locale; // accepted for symmetry with other section components
  const pill = (selected: boolean) =>
    selected
      ? "border-forest bg-forest text-paper"
      : "border-hairline bg-white text-ink-muted hover:border-hairline";

  return (
    <section className="border-b border-hairline bg-paper-deep/50 py-6">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-ink-faint">
            {tInsights("scope_picker_label")}
          </span>
          <Link
            href="/radar/mainstream"
            className={`inline-flex h-7 items-center rounded-full border px-3 text-xs font-semibold transition ${pill(activeScope === "all" && !activeRegion)}`}
          >
            {tInsights("scope_all")}
          </Link>
          <Link
            href="/radar/mainstream?scope=national"
            className={`inline-flex h-7 items-center rounded-full border px-3 text-xs font-semibold transition ${pill(activeScope === "national" && !activeRegion)}`}
          >
            {tInsights("scope_national")}
          </Link>
          <Link
            href="/radar/mainstream?scope=regional"
            className={`inline-flex h-7 items-center rounded-full border px-3 text-xs font-semibold transition ${pill(activeScope === "regional" && !activeRegion)}`}
          >
            {tInsights("scope_regional_all")}
          </Link>
          <span className="mx-1 hidden h-4 w-px bg-hairline sm:inline-block" />
          {REGIONS.map((r) => (
            <Link
              key={r}
              href={`/radar/mainstream?region=${r}`}
              className={`inline-flex h-7 items-center rounded-full border px-3 text-xs font-medium transition ${pill(activeRegion === r)}`}
            >
              {tInsights(`loc_${r}` as Parameters<typeof tInsights>[0])}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The topics found in these posts, one bar each, scaled to the largest. */
function TopicChart({
  live,
  locale,
  tInsights,
}: {
  live: PlatformInsights;
  locale: string;
  tInsights: Awaited<ReturnType<typeof getTranslations>>;
}) {
  const topics = live.discoveredTopics; // the largest first, from the data layer
  if (topics.length === 0) return null;
  const topTotal = topics.reduce((s, t) => s + t.postCount, 0);
  const topMax = Math.max(1, ...topics.map((t) => t.postCount));
  const BARS = ["bg-brand-500", "bg-emerald-500", "bg-amber-500", "bg-violet-500", "bg-rose-500", "bg-cyan-500"];

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="rounded-2xl border border-hairline bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold tracking-tight text-ink sm:text-xl">
              {tInsights("section_topics_discovered_title")}
            </h2>
            <span className="inline-flex items-center rounded-full bg-forest-tint px-2 py-0.5 text-[10px] font-semibold text-forest">
              {tInsights("section_topics_discovered_badge")}
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-ink-muted">
            {tInsights("section_topics_discovered_subtitle")}
          </p>

          <div className="mt-5 space-y-1">
            {topics.map((topic, idx) => {
              const sharePct = decimal(topTotal ? (topic.postCount / topTotal) * 100 : 0, locale);
              // Read-only chart rows — clicking through to the
              // theme-group page surprised users (per-platform
              // numbers didn't match the cross-platform group view).
              // Render as plain divs.
              return (
                <div key={topic.id} className="block rounded-lg px-2 py-1.5">
                  <div className="flex min-w-0 items-baseline justify-between gap-3">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">
                      {topic.label}
                    </span>
                    <span className="shrink-0 text-xs tabular-nums text-ink-faint">
                      {topic.postCount.toLocaleString(locale)}
                      <span className="text-ink-faint"> · {sharePct}%</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-paper-deep">
                    <div
                      className={`h-full rounded-full ${BARS[idx % BARS.length]}`}
                      style={{ width: `${(topic.postCount / topMax) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

type T = Awaited<ReturnType<typeof getTranslations>>;

function Hero({
  t,
  live,
  nothing,
  locale,
}: {
  t: T;
  live: PlatformInsights | null;
  /** What the page says when there are no posts to count. */
  nothing: string | null;
  locale: string;
}) {
  return (
    <section className="relative isolate overflow-hidden pt-12 pb-10 sm:pt-16 sm:pb-12">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(90rem 42rem at 50% -12rem, rgba(14, 90, 60, 0.42), transparent 68%)," +
              "radial-gradient(64rem 36rem at 88% 108%, rgba(14, 90, 60, 0.26), transparent 68%)",
          }}
        />
      </div>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1 text-xs font-medium text-ink-muted shadow-sm">
                <Newspaper className="h-3.5 w-3.5" />
                {t("badge")}
              </span>
            </div>
            <h1 className="mt-4 text-balance text-3xl font-bold leading-[1.1] tracking-tight text-ink sm:text-4xl">
              {live ? t("title") : t("page_title")}
            </h1>
            <p className="mt-3 text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
              {live
                ? t("subtitle", {
                    count: live.totalPosts.toLocaleString(locale),
                    outlets: live.uniqueAuthors.toLocaleString(locale),
                  })
                : nothing}
            </p>
          </div>

          {live && (
            <div className="grid grid-cols-2 gap-2 sm:gap-3">
              <Stat label={t("stat_articles")} value={live.totalPosts.toLocaleString(locale)} />
              <Stat label={t("stat_outlets")} value={live.uniqueAuthors.toLocaleString(locale)} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-hairline bg-white px-3 py-2.5 text-center shadow-sm">
      <p className="text-xl font-bold tabular-nums text-ink sm:text-2xl">
        {value}
      </p>
      <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-ink-faint">
        {label}
      </p>
    </div>
  );
}

function TopOutlets({ t, live, locale }: { t: T; live: PlatformInsights; locale: string }) {
  const outlets = live.topOutlets;
  if (outlets.length === 0) return null;
  const max = Math.max(...outlets.map((o) => o.articles), 1);

  return (
    <section className="py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t("section_outlets_title")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
            {t("section_outlets_subtitle")}
          </p>
        </div>

        <div className="mt-8 rounded-2xl border border-hairline bg-white p-5 shadow-sm">
          <div className="space-y-1">
            {outlets.map((o) => {
              const pct = (o.articles / max) * 100;
              const rowInner = (
                <>
                  <span className="truncate text-sm font-medium text-ink">
                    {o.name}
                  </span>
                  <div className="h-2 overflow-hidden rounded-full bg-paper-deep">
                    <div
                      className="h-full rounded-full bg-forest"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs tabular-nums text-ink-faint">
                    {o.articles.toLocaleString(locale)}
                  </span>
                </>
              );
              const gridClasses =
                "grid grid-cols-[140px_1fr_auto] items-center gap-3 rounded-lg px-2 py-2 sm:grid-cols-[200px_1fr_auto]";
              return (
                <div key={o.name} className={gridClasses}>
                  {rowInner}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Real-time live-stream section, only rendered when there ARE ingested posts.
 * Shows top posts by da'wah relevance with sentiment badges and the dominant
 * category — the user can verify the ingestion pipeline is actually surfacing
 * the right kind of content.
 */
function LiveStream({
  live,
  locale,
  tInsights,
}: {
  live: PlatformInsights;
  locale: string;
  tInsights: Awaited<ReturnType<typeof getTranslations>>;
}) {
  const totalSentiment = Math.max(
    1,
    live.sentimentMix.positive + live.sentimentMix.neutral + live.sentimentMix.negative,
  );
  const posPct = Math.round((live.sentimentMix.positive / totalSentiment) * 100);
  const neuPct = Math.round((live.sentimentMix.neutral / totalSentiment) * 100);
  const negPct = 100 - posPct - neuPct;

  return (
    <section className="border-t border-hairline bg-paper-deep/40 py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-forest-tint px-3 py-1 text-xs font-semibold text-forest">
              <Radio className="h-3 w-3" />
              {tInsights("live_sentiment_concerned_badge")}
            </span>
            <h2 className="mt-3 text-balance text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {tInsights("live_section_title")}
            </h2>
            <I18nText
              text={tInsights("live_section_subtitle", {
                count: live.totalPosts.toLocaleString(locale),
              })}
              className="mt-1.5 block text-pretty text-sm text-ink-muted"
            />
            {/* The list is the top TOP_STORIES_LIMIT posts (lib/briefing-data.ts: an
                unbounded list took the site down on 2026-10-13), while the chart and the
                total count every post — so say so wherever the list is shorter than the
                total, or the chip counts and the chart look like they disagree. */}
            {live.totalPosts > live.topStories.length && (
              <p className="mt-1 block text-pretty text-xs text-ink-faint" data-top-stories-note="">
                {tInsights("live_top_stories_note", {
                  shown: live.topStories.length.toLocaleString(locale),
                  total: live.totalPosts.toLocaleString(locale),
                })}
              </p>
            )}
          </div>

          {/* Sentiment mix mini-chart */}
          <div className="w-full max-w-sm rounded-2xl border border-hairline bg-white p-4 shadow-sm">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">
              {tInsights("live_sentiment_mix")}
            </p>
            <div className="mt-2 flex h-2 overflow-hidden rounded-full">
              <span className="bg-emerald-500" style={{ width: `${posPct}%` }} />
              <span className="bg-slate-300" style={{ width: `${neuPct}%` }} />
              <span className="bg-rose-500" style={{ width: `${negPct}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs tabular-nums text-ink-muted">
              <span>
                <span className="font-semibold text-forest">{posPct}%</span>{" "}
                {tInsights("live_sentiment_positive")}
              </span>
              <span>
                <span className="font-semibold text-ink-muted">{neuPct}%</span>{" "}
                {tInsights("live_sentiment_neutral")}
              </span>
              <span>
                <span className="font-semibold text-rose-600">{negPct}%</span>{" "}
                {tInsights("live_sentiment_concerned")}
              </span>
            </div>
          </div>
        </div>

        <PlatformStoriesFilter
          stories={live.topStories}
          filterLabels={{
            all: tInsights("filter_all"),
            positive: tInsights("live_sentiment_positive"),
            neutral: tInsights("live_sentiment_neutral"),
            negative: tInsights("live_sentiment_concerned"),
          }}
          showMoreLabel={tInsights("show_more")}
          openOriginalLabel={tInsights("posts_open_source")}
          emptyMessage={tInsights("how_coverage_posts_empty")}
          expandLabel={tInsights("livestream_show_posts")}
          collapseLabel={tInsights("livestream_hide_posts")}
        />
      </div>
    </section>
  );
}

function TopStories({
  config,
  t,
  live,
  tInsights,
}: {
  config: DrilldownConfig;
  t: T;
  live: PlatformInsights;
  tInsights: Awaited<ReturnType<typeof getTranslations>>;
}) {
  const stories = live.topStories.slice(0, config.storyCount);

  return (
    <section className="bg-paper-deep/60 py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {t("section_stories_title")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
            {t("section_stories_subtitle")}
          </p>
        </div>

        <div className="mt-8 space-y-2.5">
          {stories.map((post) => {
            // First non-empty line of the post body — what most outlets
            // put their headline as. Trim and cap so a long article body
            // doesn't visually overflow.
            const title =
              (post.text ?? "").split("\n").find((s) => s.trim()) ?? "";
            const inner = (
              <>
                <Newspaper className="h-5 w-5 shrink-0 text-ink-faint" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {title.slice(0, 130) || "(no headline)"}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-faint">
                    {post.author && (
                      <>
                        <span className="font-medium text-ink-muted">
                          {post.author}
                        </span>
                        {post.themeGroup && <span>·</span>}
                      </>
                    )}
                    {post.themeGroup && (
                      <span>{post.themeGroup}</span>
                    )}
                    {typeof post.dawahOpportunity === "number" && (
                      <>
                        <span>·</span>
                        <span className="tabular-nums">
                          {tInsights("live_relevance_label")} {(post.dawahOpportunity * 100).toFixed(0)}%
                        </span>
                      </>
                    )}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-faint/60" />
              </>
            );
            return post.url ? (
              <a
                key={post.id}
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-xl border border-hairline bg-white p-4 shadow-sm transition hover:border-hairline hover:shadow-md"
              >
                {inner}
              </a>
            ) : (
              <div
                key={post.id}
                className="flex items-center gap-3 rounded-xl border border-hairline bg-white p-4 shadow-sm"
              >
                {inner}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────────
 * RisingVideosPanel — YouTube only.
 *
 * Mirrors the dashboard's "Video sedang viral pekan ini" but rendered
 * as a /radar/youtube section. The badge percentage is "% of total
 * views that came from the past 24h" (bounded 0-100) — see
 * dashboard-metrics.ts:getRisingVideos for the metric rationale.
 * ─────────────────────────────────────────────────────────────────── */
function RisingVideosPanel({
  videos,
  tInsights,
}: {
  videos: RisingVideo[];
  tInsights: Awaited<ReturnType<typeof getTranslations>>;
}) {
  return (
    <section className="bg-rose-50/30 py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
            <Flame className="h-3 w-3" />
            {tInsights("section_rising_videos_badge")}
          </span>
          <h2 className="mt-3 text-balance text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {tInsights("section_rising_videos_title")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
            {tInsights("section_rising_videos_subtitle_platform")}
          </p>
        </div>

        <ul className="mt-8 divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-white shadow-sm">
          {videos.map((v) => (
            <li key={v.postId} className="flex items-start gap-3 p-4 sm:p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-xs font-bold text-rose-700 tabular-nums">
                {Math.round(v.deltaPct)}%
              </div>
              <div className="min-w-0 flex-1">
                {v.url ? (
                  <a
                    href={v.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate text-sm font-semibold text-ink hover:text-rose-700"
                  >
                    {v.title}
                  </a>
                ) : (
                  <p className="truncate text-sm font-semibold text-ink">
                    {v.title}
                  </p>
                )}
                <p className="mt-0.5 text-xs text-ink-faint">
                  <span className="font-medium text-ink-muted">
                    {v.channel}
                  </span>
                  {" · "}
                  {formatCompactInt(v.viewsNow)} views ·{" "}
                  <span className="text-forest">
                    +{formatCompactInt(v.delta)}
                  </span>{" "}
                  {tInsights("rising_videos_vs_24h_ago")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────────────────────────────────────────────────
 * TopEngagedPanel — X / Instagram.
 *
 * No time-series available for these platforms, so we surface posts
 * ranked by absolute engagement_score (log10 composite of
 * views + comments + likes). Distinct from LiveStream which sorts
 * by relevance + recency + engagement composite — this is a pure
 * "what's been engaged with most" feed, useful for spotting viral
 * moments the relevance sort might bury.
 * ─────────────────────────────────────────────────────────────────── */
function TopEngagedPanel({
  posts,
  platform,
  tInsights,
  locale,
}: {
  posts: TopEngagedPost[];
  platform: string;
  tInsights: Awaited<ReturnType<typeof getTranslations>>;
  locale: string;
}) {
  return (
    <section className="bg-amber-50/30 py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
            <TrendingUp className="h-3 w-3" />
            {tInsights("section_top_engaged_badge")}
          </span>
          <h2 className="mt-3 text-balance text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {tInsights("section_top_engaged_title", { platform })}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
            {tInsights("section_top_engaged_subtitle")}
          </p>
        </div>

        <ul className="mt-8 space-y-3">
          {posts.map((p, idx) => {
            const title =
              (p.text ?? "").split("\n").find((s) => s.trim())?.slice(0, 200) ??
              "";
            const inner = (
              <>
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper-deep text-xs font-bold text-ink-muted tabular-nums">
                  {idx + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink group-hover:text-amber-700">
                    {title || "(no title)"}
                  </p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-faint">
                    {p.author && (
                      <span className="font-medium text-ink-muted">
                        @{p.author}
                      </span>
                    )}
                    {p.views !== null && (
                      <span className="tabular-nums">
                        {formatCompactInt(p.views)}{" "}
                        {tInsights("top_engaged_views")}
                      </span>
                    )}
                    {p.likes !== null && (
                      <span className="tabular-nums">
                        {formatCompactInt(p.likes)}{" "}
                        {tInsights("top_engaged_likes")}
                      </span>
                    )}
                    {p.comments !== null && (
                      <span className="tabular-nums">
                        {formatCompactInt(p.comments)}{" "}
                        {tInsights("top_engaged_comments")}
                      </span>
                    )}
                    {p.postedAt && (
                      <span className="text-ink-faint">
                        {new Date(p.postedAt).toLocaleDateString(locale, {
                          timeZone: "Asia/Jakarta",
                        })}
                      </span>
                    )}
                  </p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-faint/60" />
              </>
            );
            return (
              <li key={p.id}>
                {p.url ? (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-center gap-3 rounded-xl border border-hairline bg-white p-4 shadow-sm transition hover:border-amber-300 hover:shadow-md"
                  >
                    {inner}
                  </a>
                ) : (
                  <div className="group flex items-center gap-3 rounded-xl border border-hairline bg-white p-4 shadow-sm">
                    {inner}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** 12,3 in Indonesian: a point there would read as thousands. */
function decimal(n: number, locale: string): string {
  return n.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function formatCompactInt(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

/* ───────────────────────────────────────────────────────────────────
 * ThemeGroupReachPanel — week-over-week reach by THEME GROUP.
 *
 * Bucket = post's `theme_group` column (one of the 14 THEME_GROUPS or
 * Lainnya, Gemini-judged at ingest since 2026-06-04). Replaced the
 * 9-PRD da'wah-category buckets on 2026-06-05 — those scores stay as
 * an internal sub-signal but are no longer surfaced to readers.
 * Metric = SUM(engagement_views) on platforms with engagement
 * (YT/X/IG), or COUNT(*) on mainstream where RSS has no per-article
 * views. Labels are Indonesian by default (group names like "Hukum &
 * Keadilan") so no i18n lookup is needed.
 * ─────────────────────────────────────────────────────────────────── */
function ThemeGroupReachPanel({
  rows,
  tInsights,
}: {
  rows: ThemeGroupReach[];
  tInsights: Awaited<ReturnType<typeof getTranslations>>;
}) {
  return (
    <section className="border-y border-hairline bg-paper-deep/40 py-10 sm:py-12">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="text-base font-semibold tracking-tight text-ink sm:text-lg">
          {tInsights("section_bucket_reach_title")}
        </h2>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {rows.map((r) => {
            const dir =
              r.deltaPct === null
                ? "—"
                : r.deltaPct > 0
                  ? "up"
                  : r.deltaPct < 0
                    ? "down"
                    : "flat";
            const deltaClass =
              dir === "up"
                ? "text-forest"
                : dir === "down"
                  ? "text-rose-700"
                  : "text-ink-faint";
            const unitLabel =
              r.unit === "articles"
                ? tInsights("bucket_reach_unit_articles")
                : r.unit === "posts"
                  ? tInsights("bucket_reach_unit_posts")
                  : tInsights("bucket_reach_unit_views");
            return (
              <div
                key={r.group}
                className="rounded-xl border border-hairline bg-white p-3 shadow-sm"
              >
                <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">
                  {r.group}
                </div>
                <div className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
                  {formatCompactInt(r.valueThisWeek)} {unitLabel}
                </div>
                <div className={`text-[11px] tabular-nums ${deltaClass}`}>
                  {r.deltaPct === null
                    ? tInsights("bucket_reach_no_baseline")
                    : tInsights("bucket_reach_delta", {
                        sign: r.deltaPct >= 0 ? "+" : "",
                        pct: r.deltaPct.toFixed(0),
                      })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
