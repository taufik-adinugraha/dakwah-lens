"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowUpRight, Newspaper, X } from "lucide-react";

import { Overlay } from "./Overlay";
import { SentimentBar } from "./SentimentBar";

export type TopicDetail = {
  id: string;
  title: string;
  platform: string;
  keywords: string[];
  volume: number;
  reach: number;
  sentiment: readonly [number, number, number];
  sentimentCounts: { positive: number; neutral: number; negative: number };
  samplePosts: Array<{
    id: string;
    text: string;
    author: string | null;
    url: string | null;
    sentimentLabel: string | null;
    opportunity: number | null;
    postedAt: Date | string | null;
  }>;
  topOutlets: Array<{ name: string; count: number }>;
};

export function TopicDetailModal({
  topic,
  onClose,
}: {
  topic: TopicDetail;
  onClose: () => void;
}) {
  const t = useTranslations("Briefing");
  const locale = useLocale();
  const n = (x: number) => x.toLocaleString(locale);
  const sentimentLabels = {
    positive: t("coverage_sentiment_positive"),
    neutral: t("coverage_sentiment_neutral"),
    negative: t("coverage_sentiment_negative"),
  };
  const maxOutlet = Math.max(...topic.topOutlets.map((o) => o.count), 1);

  return (
    <Overlay
      labelledBy="topic-detail-title"
      onClose={onClose}
      className="flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Sticky header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur">
          <div className="min-w-0 flex-1">
            <h3
              id="topic-detail-title"
              className="text-balance text-lg font-bold text-slate-900 sm:text-xl"
            >
              {topic.title}
            </h3>
            {topic.keywords.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {topic.keywords.slice(0, 6).map((k) => (
                  <span
                    key={k}
                    className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700"
                  >
                    {k}
                  </span>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            data-close
            aria-label={t("topic_close")}
            className="rounded-full p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 px-6 py-5">
          {/* Volume + Reach with explanatory hints */}
          <section className="grid grid-cols-2 gap-3">
            <Metric
              label={t("topic_posts")}
              value={n(topic.volume)}
              hint={t("topic_posts_hint")}
            />
            <Metric
              label={t("topic_sources")}
              value={topic.reach > 0 ? n(topic.reach) : "—"}
              hint={t("topic_sources_hint")}
            />
          </section>

          {/* Sentiment with raw counts */}
          <section>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              {t("topic_sentiment")}
            </p>
            <SentimentBar
              sentiment={topic.sentiment}
              counts={topic.sentimentCounts}
              size="detailed"
              labels={sentimentLabels}
            />
          </section>

          {/* Top outlets covering the topic */}
          {topic.topOutlets.length > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {t("topic_outlets")}
              </p>
              <ul className="space-y-1.5">
                {topic.topOutlets.map((o) => {
                  const pct = (o.count / maxOutlet) * 100;
                  return (
                    <li
                      key={o.name}
                      className="grid grid-cols-[140px_1fr_auto] items-center gap-3"
                    >
                      <span className="truncate text-xs font-medium text-slate-800">
                        {o.name}
                      </span>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <span
                          className="block h-full bg-brand-400"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs tabular-nums text-slate-600">
                        {o.count}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Sample posts in this topic */}
          {topic.samplePosts.length > 0 && (
            <section>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {t("topic_samples")}
              </p>
              <ul className="space-y-2">
                {topic.samplePosts.map((p) => {
                  const headline =
                    (p.text || "").split("\n", 1)[0].trim() || p.text;
                  const sentToneClass =
                    p.sentimentLabel === "positive"
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-100"
                      : p.sentimentLabel === "negative"
                        ? "bg-amber-50 text-amber-800 ring-amber-100"
                        : "bg-slate-50 text-slate-600 ring-slate-100";
                  return (
                    <li
                      key={p.id}
                      className="rounded-xl border border-slate-200 bg-white p-3"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <Newspaper className="h-3 w-3 shrink-0" />
                        {p.author && (
                          <span className="font-semibold text-slate-700">
                            {p.author}
                          </span>
                        )}
                        {p.sentimentLabel && (
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider ring-1 ${sentToneClass}`}
                          >
                            {sentimentLabels[p.sentimentLabel as keyof typeof sentimentLabels] ?? p.sentimentLabel}
                          </span>
                        )}
                        {typeof p.opportunity === "number" && (
                          <span className="text-[10px] tabular-nums text-slate-400">
                            {t("live_relevance_label")} {(p.opportunity * 100).toFixed(0)}%
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-800">
                        {headline}
                      </p>
                      {p.url && (
                        <a
                          href={p.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline"
                        >
                          {t("posts_open_source")}
                          <ArrowUpRight className="h-3 w-3" />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* Sticky footer */}
        <div className="sticky bottom-0 border-t border-slate-100 bg-white/95 px-6 py-3 backdrop-blur">
          <p className="text-xs text-slate-500">
            {t("topic_samples_note", { shown: n(topic.samplePosts.length), total: n(topic.volume) })}
          </p>
        </div>
      </div>
    </Overlay>
  );
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
        {hint}
      </p>
    </div>
  );
}
