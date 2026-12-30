import type { CSSProperties, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import type { BriefingNumbers, Sentiment } from "@/lib/briefing-numbers";
import { SkyLink } from "@/sky/SkyLink";

import type { BriefingProps } from "./data";

const variables = (values: Record<string, string | number>) => values as CSSProperties;
const TONES = ["negative", "neutral", "positive"] as const;
const COLOURS = { negative: "var(--negatif)", neutral: "var(--netral)", positive: "var(--positif)" };
const PLATFORMS: Record<string, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  instagram: "Instagram",
  x: "X",
  facebook: "Facebook",
};

export type NumbersData = {
  /** Posts per tone, and the usual share of the negative ones in percent. */
  tones: number[];
  usual: number | null;
  /** The shares of the two largest sources, one after the other: negative, negative, neutral, neutral … */
  sources: number[];
  topics: number[];
  weeks: { posts: number[]; negative: number[]; usual: (number | null)[]; label: string[] };
};

/** What the graphs are drawn from (script.js). Every number also stands in the page as text. */
export function numbersData({ numbers, weeks }: Pick<BriefingProps, "numbers" | "weeks">): NumbersData | null {
  if (!numbers) return null;
  const two = twoSources(numbers);
  const { topics } = topicsOf(numbers);
  return {
    tones: countsOf(numbers.sentiment, numbers.posts),
    usual: numbers.baselineNegative,
    sources: TONES.flatMap((tone) => two.map((p) => p.sentiment[tone])),
    topics: topics.map((topic) => topic.posts),
    weeks: {
      posts: weeks.map((week) => week.posts),
      negative: weeks.map((week) => week.negative),
      usual: weeks.map((week) => week.usual),
      label: weeks.map((week) => week.label.join(" ")),
    },
  };
}

const countsOf = (shares: Sentiment, all: number) => TONES.map((tone) => Math.round((shares[tone] / 100) * all));

type Source = BriefingNumbers["platforms"][number] & { sentiment: Sentiment };
/** Two stand side by side; without a tone of its own a source has nothing to compare. */
const twoSources = ({ platforms }: BriefingNumbers) =>
  platforms.filter((p): p is Source => !!p.sentiment).slice(0, 2).length === 2
    ? platforms.filter((p): p is Source => !!p.sentiment).slice(0, 2)
    : [];

/** "Lainnya" is what fits no topic, not a topic: it gets no bar beside them, only a line of its own below. */
const topicsOf = ({ topics }: BriefingNumbers) => {
  const all = topics
    .map((topic) => ({
      ...topic,
      rest: /^(?:lainnya|other)/i.test(topic.label),
      // "… Dampingi Anak saat Main Internet | LPP RRI"
      headline: topic.headlines[0]?.replace(/\s+\|\s+[^|]{2,40}$/, ""),
    }))
    .sort((a, b) => Number(a.rest) - Number(b.rest));
  return { topics: all.filter((t) => !t.rest), rest: all.find((t) => t.rest) };
};

/**
 * "Numerik & Tren" from the briefing's own statistics: how many, in which tone, from where, about what, and the weeks before.
 * The graphs are glass that script.js paints behind the names and numbers, which are ordinary text and stay without it.
 */
export function Numbers({
  numbers,
  weeks,
  inRow,
  posts,
  children,
}: {
  numbers: BriefingNumbers;
  weeks: BriefingProps["weeks"];
  inRow: boolean;
  posts: string | null;
  children: ReactNode;
}) {
  const t = useTranslations("Briefing");
  const locale = useLocale();
  const language = locale === "en" ? "en-GB" : "id-ID";
  const whole = (n: number) => n.toLocaleString(language);
  const share = (n: number) => `${n.toLocaleString(language, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  const tone = { negative: t("numbers_negative"), neutral: t("numbers_neutral"), positive: t("numbers_positive") };
  const sourceName = (key: string) => (key === "mainstream" ? t("b_media") : (PLATFORMS[key] ?? key));
  const unit = (key: string) =>
    t(key === "mainstream" ? "b_unit_news" : key === "youtube" ? "b_unit_video" : "b_unit_post");

  const { prevPosts, deltaPct } = numbers;
  const counts = countsOf(numbers.sentiment, numbers.posts);
  const two = twoSources(numbers);
  const { topics, rest } = topicsOf(numbers);
  const change = deltaPct !== null && `${deltaPct > 0 ? "+" : deltaPct < 0 ? "−" : ""}${share(Math.abs(deltaPct))}`;

  return (
    <>
      <p className="besar-n">
        <b>{whole(numbers.posts)}</b> {t("b_posts")}{" "}
        {change && prevPosts !== null && <small>{t("b_from_previous", { change, n: whole(prevPosts) })}</small>}
      </p>
      <div className={two.length ? "dua-nada" : "dua-nada satu"}>
        <div>
          <h3 id="nada">{t("numbers_sentiment_title")}</h3>
          <div className="cincin" id="g-nada" data-dari={t.raw("b_of")} data-semua={whole(numbers.posts)}>
            <canvas aria-hidden="true" />
            <p className="pusat" aria-hidden="true">
              <b />
              <span />
              <small />
            </p>
            {TONES.map((key, i) => (
              <button key={key} type="button" style={variables({ "--w": COLOURS[key] })} data-n={whole(counts[i])}>
                <b>{share(numbers.sentiment[key])}</b> <span>{tone[key]}</span>
              </button>
            ))}
            {numbers.baselineNegative !== null && (
              <p className="biasa-n">
                <i />
                {t("b_usual", { share: share(numbers.baselineNegative) })}
              </p>
            )}
          </div>
        </div>
        {two.length > 0 && (
          <div>
            <h3 id="sumber">{t("b_two_sources", { a: sourceName(two[0].key), b: sourceName(two[1].key) })}</h3>
            <div className="tiga-d" id="g-dua">
              <canvas aria-hidden="true" />
              <ul className="duo">
                {TONES.map((key) => (
                  <li key={key}>
                    {two.map((source) => {
                      const p = share(source.sentiment[key]);
                      const n = `${whole(Math.round((source.sentiment[key] / 100) * source.posts))} ${unit(source.key)}`;
                      return (
                        <button
                          key={source.key}
                          type="button"
                          className="satu"
                          aria-label={`${sourceName(source.key)}, ${tone[key].toLowerCase()}: ${p}, ${n}`}
                        >
                          <span className="btg" data-p={p} data-n={n}>
                            <b>{p}</b>
                          </span>
                        </button>
                      );
                    })}
                    <span className="nm">{tone[key]}</span>
                  </li>
                ))}
              </ul>
            </div>
            <ul className="dari-m">
              {numbers.platforms.map((source) => (
                <li
                  key={source.key}
                  className={two.some((p) => p.key === source.key) ? undefined : "tanpa-w"}
                  style={variables({ "--w": source.key === two[0].key ? "var(--media)" : "var(--youtube)" })}
                >
                  <b>{whole(source.posts)}</b>{" "}
                  {t("b_from_source", { unit: unit(source.key), source: sourceName(source.key) })}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {topics.length > 0 && (
        <>
          <h3 id="topik">{t("b_topics")}</h3>
          <div className="tiga-d" id="g-topik">
            <canvas aria-hidden="true" />
            <ol className="topik6" lang="id">
              {topics.map((topic) => (
                <li key={topic.label}>
                  <p>
                    <b>{topic.label}</b> {topic.headline && <q>{topic.headline}</q>}
                  </p>
                  <span className="btg">
                    <b>{whole(topic.posts)}</b>
                  </span>
                </li>
              ))}
            </ol>
          </div>
          {rest && <p>{t("b_topic_rest", { count: whole(rest.posts) })}</p>}
        </>
      )}
      {posts && (
        <p>
          <SkyLink className="tombol" href={posts}>
            {t("b_read_posts")}
          </SkyLink>
        </p>
      )}

      {weeks.length > 0 && (
        <>
          <h3 id="tujuh">{t(inRow && weeks.length === 7 ? "b_weeks_seven" : "b_weeks")}</h3>
          <div
            id="s-tujuh"
            data-nama={t("b_weeks_figure")}
            data-jumlah={t("b_weeks_count")}
            data-negatif={t("b_weeks_negative")}
          />
          <div className="tiga-d" id="g-tujuh" data-posts={t("b_posts")} data-tone={t.raw("b_weeks_tone")}>
            <canvas aria-hidden="true" />
            <ul className="pekan7" style={variables({ "--n": weeks.length })}>
              {weeks.map((week) => (
                <li key={week.label.join(" ")}>
                  <button type="button">
                    <span className="btg" data-j={whole(week.posts)} data-p={share(week.negative)}>
                      <i className="bs" aria-hidden="true" />
                      <b>{whole(week.posts)}</b>
                    </span>{" "}
                    <span className="nm">
                      <span>{week.label[0]}</span> <span>{week.label[1]}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p
              className="ket-b"
              hidden
              data-biasa={weeks.map((w) => (w.usual === null ? "" : share(w.usual))).join("|")}
            >
              <i />
              {t("b_usual_word")}
            </p>
          </div>
          <p className="catatan">{t("b_weeks_note")}</p>
        </>
      )}
      {children}
    </>
  );
}
