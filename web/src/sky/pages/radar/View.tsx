import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";

import { SOCIAL_ICON_PATHS } from "@/lib/social-accounts";
import { Arrow } from "@/sky/chrome/Marks";
import { softHyphens } from "@/sky/soft-hyphens";
import { SkyLink } from "@/sky/SkyLink";
import { ThemePicture } from "@/sky/SkyPicture";

import type { RadarData, RadarTopic } from "./data";
import { RadarScript } from "./RadarScript";

import "@/sky/styles/grafik.css";
import "./radar.css";

/** Topics in the first group of bars, and in each of the following. */
const FIRST = 10;
const ROW = 11;

const X_PATH =
  "M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z";
const LOGOS: Record<string, string> = { ...SOCIAL_ICON_PATHS, x: X_PATH };

const sum = (numbers: readonly number[]) => numbers.reduce((a, b) => a + b, 0);
/** A length that css can use: the exact number stands beside it as text. */
const share = (part: number, most: number) => ({ "--p": (part / Math.max(1, most)).toFixed(4) }) as CSSProperties;

export function RadarView(props: RadarData) {
  const { platforms, paused, total, from, to, unlabelled, topics, days, themes, outside } = props;
  const t = useTranslations("Radar");
  const locale = useLocale();
  const n = (value: number) => value.toLocaleString(locale);
  const onlyNews = platforms.every((p) => p.key === "mainstream" || p.key === "youtube");
  const unit = t(onlyNews ? "unit_news" : "unit_posts");
  const name = (key: string) => t(`name_${key}` as "name_x");
  const percent = (part: number, whole: number) =>
    `${((part / Math.max(1, whole)) * 100).toLocaleString(locale, { maximumFractionDigits: 1 })}%`;
  const day = (date: string, style: "short" | "long" = "long") =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, {
      ...(style === "short" ? { weekday: "short", day: "numeric", month: "short" } : { day: "numeric", month: "long" }),
      timeZone: "UTC",
    });

  /** "23–30 Desember", never broken over two lines */
  const week = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" })
    .formatRange(new Date(from), new Date(to))
    .replace(/\s/g, "\u00a0")
    .replace("–", "\u2060–\u2060");

  const tones = [t("positive"), t("neutral"), t("negative")];
  const tone = [0, 1, 2].map((i) => sum(platforms.map((p) => p.tone[i])));
  const judged = sum(tone);
  const first = topics.slice(0, FIRST);
  const rows = Array.from({ length: Math.ceil(Math.max(0, topics.length - FIRST) / ROW) }, (_, i) =>
    topics.slice(FIRST + i * ROW, FIRST + (i + 1) * ROW),
  );
  const themeCount = themes.map((theme) => sum(theme.counts));
  const themeOrder = themes.map((_, i) => i).sort((a, b) => themeCount[b] - themeCount[a]);

  const bars = (list: RadarTopic[], from: number, columns = list.length) => (
    <ul className="topik" style={{ "--n": columns } as CSSProperties}>
      {list.map((topic, i) => (
        <li key={from + i} style={share(topic.count, list[0].count)}>
          <a href={`#topik-${from + i + 1}`} data-i={from + i}>
            <span className="btg">
              <b>{n(topic.count)}</b>
            </span>
            <span className="nm">{softHyphens(topic.name)}</span>
          </a>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar raksasa" id="judul" tabIndex={-1}>
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <p className="dari" id="dari">
          {total > 0
            ? t.rich("total", { count: n(total), unit, days: week, b: (words) => <b>{words}</b> })
            : t("empty")}
        </p>
        {total > 0 && topics.length === 0 && <p className="dari">{t("no_topics")}</p>}
        {first.length > 0 && (
          <div className="langit-topik">
            <div className="tiga-d" id="b-topik">
              <canvas aria-hidden="true" />
              {bars(first, 0)}
            </div>
            <div className="dekat" id="dekat">
              {topics.map((topic, i) => (
                <Topic key={i} topic={topic} i={i} />
              ))}
              <div className="dua-g">
                {days.length > 0 && <figure id="g-hari" aria-label={t("days_label")} />}
                <figure id="g-nada" aria-label={t("tone")} />
              </div>
              <p className="ke-semua">
                <button type="button" className="tombol" id="kembali">
                  {t("all_topics")}
                </button>
              </p>
              <button type="button" className="arah kiri" aria-label={t("previous")} id="p-kiri">
                <Arrow to="left" />
              </button>
              <button type="button" className="arah kanan" aria-label={t("next")} id="p-kanan">
                <Arrow to="right" />
              </button>
            </div>
          </div>
        )}
      </section>

      {days.length > 0 && topics.length > 1 && (
        <>
          <Gap />
          <section className="arus-hari" aria-labelledby="h-arus">
            <h2 className="gelar tepi" id="h-arus">
              {t("stream_title")}
            </h2>
            <div id="s-arus" />
            <figure
              id="arus"
              aria-label={t("stream_label", { count: topics.length, from: day(days[0]), to: day(days.at(-1)!) })}
            >
              {/* The script draws the stream and keeps this table for screen readers. */}
              <table className="sr">
                <caption>{t("stream_title")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t("topic")}</th>
                    {days.map((date) => (
                      <th scope="col" key={date}>
                        {day(date, "short")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {topics.map((topic, i) => (
                    <tr key={i}>
                      <th scope="row">{topic.name}</th>
                      {days.map((date, d) => (
                        <td key={date}>{n(sum(topic.days.map((per) => per[d])))}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </figure>
            <p className="luar tepi hanya-hidup">{t("stream_note")}</p>
            <p className="ke-berita">
              <button type="button" className="tombol" id="b-berita" disabled>
                {t("stream_open")}
              </button>
            </p>
          </section>
        </>
      )}

      {rows.length > 0 && (
        <>
          <Gap />
          <section className="lebih" aria-labelledby="h-lagi">
            <h2 className="gelar tepi" id="h-lagi">
              {t("more_topics", { count: topics.length - FIRST })}
            </h2>
            {rows.map((row, i) => (
              <div className="tiga-d" key={i}>
                <canvas aria-hidden="true" />
                {bars(row, FIRST + i * ROW, i ? ROW : row.length)}
              </div>
            ))}
          </section>
        </>
      )}

      {judged > 0 && (
        <>
          <Gap />
          <section className="nada" aria-labelledby="h-nada">
            <h2 className="gelar tepi" id="h-nada">
              {t("tone")}
            </h2>
            <div id="s-nada" />
            <div className="cincin" id="nada-semua">
              <canvas aria-hidden="true" />
              <p className="pusat" aria-hidden="true">
                <b>{percent(Math.max(...tone), judged)}</b>
                <span>{tones[tone.indexOf(Math.max(...tone))]}</span>
                <small />
              </p>
              {tones.map((word, i) => (
                <button type="button" key={word}>
                  <b>{percent(tone[i], judged)}</b>
                  {word}
                </button>
              ))}
              <table className="sr">
                <caption>{t("tone")}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t("source")}</th>
                    {tones.map((word) => (
                      <th scope="col" key={word}>
                        {word}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[{ key: "all", tone }, ...platforms].map((row) => (
                    <tr key={row.key}>
                      <th scope="row">{row.key === "all" ? t("all") : name(row.key)}</th>
                      {row.tone.map((count, i) => (
                        <td key={i}>
                          {n(count)} ({percent(count, sum(row.tone))})
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="luar tepi">
              {t("tone_note", { count: n(judged), unit })}
              {unlabelled > 0 && ` ${t("tone_waiting", { count: n(unlabelled) })}`}
            </p>
          </section>
        </>
      )}

      {(platforms.length > 0 || paused.length > 0) && (
        <>
          <Gap />
          <section className="sumber" aria-labelledby="h-sumber">
            <h2 className="gelar tepi" id="h-sumber">
              {t("sources_title")}
            </h2>
            {platforms.length > 0 && (
              <div className="dua-s" id="b-sumber">
                <canvas aria-hidden="true" />
                <div className="balok" aria-hidden="true">
                  {platforms.map((p) => (
                    <i key={p.key} data-s={p.key} style={{ flexGrow: p.count }} />
                  ))}
                </div>
                <ul>
                  {platforms.map((p) => (
                    <li key={p.key} data-s={p.key}>
                      <b>{Math.round((p.count / total) * 100)}%</b>
                      {name(p.key)}
                      <small>
                        {t(p.key === "mainstream" || p.key === "youtube" ? `count_${p.key}` : "count_other", {
                          count: n(p.count),
                        })}
                      </small>
                      {p.topTopic && <small className="paling">{t("top_topic", { topic: p.topTopic })}</small>}
                      {/* the news itself, not the map above it */}
                      <SkyLink className="tombol kecil" href={`/radar/${p.key}${p.key === "mainstream" || p.key === "youtube" ? "#daftar" : ""}`}>
                        {t(p.key === "mainstream" || p.key === "youtube" ? `open_${p.key}` : "open_other")}
                      </SkyLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {paused.length > 0 && (
              <div className="diam-dulu">
                <ul>
                  {paused.map((key) => (
                    <li key={key}>
                      <SkyLink href={`/radar/${key}`} aria-label={name(key)}>
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                          <path d={LOGOS[key]} />
                        </svg>
                      </SkyLink>
                    </li>
                  ))}
                </ul>
                <p>{t("paused")}</p>
              </div>
            )}
          </section>
        </>
      )}

      <Gap />
      <section className="tema14" aria-labelledby="h-tema">
        <h2 className="gelar tepi" id="h-tema">
          {t("themes_title")}
        </h2>
        <p className="luar tepi">{t("themes_about")}</p>
        <div id="s-tema" />
        <div className="baris-t" id="b-tema">
          <canvas aria-hidden="true" />
          <ul className="benda14">
            {themeOrder.map((i) => {
              const { name, slug, briefed } = themes[i];
              return (
                <li key={slug} data-t={i} className={briefed ? "ada" : undefined} style={share(themeCount[i], Math.max(...themeCount))}>
                  <SkyLink href={`/groups/${slug}`}>
                    <ThemePicture slug={slug} width={66} height={66} alt="" />
                    <span>
                      {name}
                      {briefed && <em className="sr">, {t("theme_briefed")}</em>}
                    </span>
                    <i>
                      <b>{n(themeCount[i])}</b>
                    </i>
                  </SkyLink>
                </li>
              );
            })}
          </ul>
        </div>
        <p className="luar tepi">
          {t(themes.some((theme) => theme.briefed) ? "themes_note" : "themes_note_plain", { count: n(outside) })}
        </p>
        <p className="tepi">
          <SkyLink className="tombol" href="/briefings">
            {t("to_material")}
          </SkyLink>
        </p>
      </section>
      <Gap />
      <RadarScript
        data={{
          topics: topics.map(({ name, counts, tone, days }) => ({ name, counts, tone, days })),
          days,
          platforms: platforms.map(({ key, tone, count }) => ({ key, name: name(key), tone, count })),
          themes: themes.map((theme) => theme.counts),
          words: {
            unit,
            all: t("all"),
            source: t("source"),
            tones,
            tone: t("tone"),
            amount: t("amount"),
            percent: t("percent"),
            hint: t("stream_hint"),
          },
        }}
      />
    </>
  );
}

const Gap = () => <div className="jeda" aria-hidden="true" />;

/** One topic from near. All of them stand in the page (the first screen's bars lead here without a script
 *  too); the script shows one at a time. */
function Topic({ topic, i }: { topic: RadarTopic; i: number }) {
  const t = useTranslations("Radar");
  const locale = useLocale();
  const n = (value: number) => value.toLocaleString(locale);
  return (
    <article className="satu-t" id={`topik-${i + 1}`} aria-labelledby={`j-${i + 1}`}>
      <header>
        <p className="n-dekat">
          <b>{n(topic.count)}</b>
          {topic.sources > 0 && t("sources", { count: n(topic.sources) })}
        </p>
        <h2 className="gelar" id={`j-${i + 1}`} tabIndex={-1}>
          {topic.full}
        </h2>
        {topic.keywords.length > 0 && (
          <p className="kata" aria-label={t("words")}>
            {topic.keywords.join(", ")}
          </p>
        )}
      </header>
      <ul className="berita-d">
        {topic.posts.map((post) => {
          const small = [
            post.author,
            post.tone && t(post.tone).toLowerCase(),
            post.match !== null && t("match", { percent: post.match }),
          ].filter(Boolean);
          const inside = (
            <>
              <small>{small.join(" · ")}</small>
              <span>{post.title}</span>
            </>
          );
          return (
            <li key={post.url ?? post.title}>
              {post.url ? (
                <a href={post.url} target="_blank" rel="noopener noreferrer">
                  {inside}
                </a>
              ) : (
                inside
              )}
            </li>
          );
        })}
        {topic.outlets.length > 0 && (
          <li className="penulis">
            <small>{t("outlets")}</small>
            <ol>
              {topic.outlets.map((outlet) => (
                <li key={outlet.name} style={share(outlet.count, topic.outlets[0].count)}>
                  {outlet.name} <b>{n(outlet.count)}</b>
                </li>
              ))}
            </ol>
          </li>
        )}
      </ul>
    </article>
  );
}
