import type { CSSProperties, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";
import { ThemePicture } from "@/sky/SkyPicture";

import type { CoverVideo, Region, SourceData } from "./data";
import { RadarSourceScript } from "./RadarSourceScript";
import { Stories } from "./Stories";
import { TONES } from "./tone-lines";

import "@/sky/styles/grafik.css";
import "./radar-source.css";

/** Where each region stands on the map, and its name beside or below it, in hundredths of the map. */
const PLACES: Record<Region | "national", [x: number, y: number, nameX: number, nameY: number]> = {
  sumatera: [14.29, 38.64, 4, 74],
  jabodetabek: [25.43, 72.16, 15.6, 97],
  jawa_barat: [27.6, 76.14, 29.2, 97],
  jawa_tengah_diy: [32.79, 78.12, 43.5, 97],
  jawa_timur: [37.99, 80.4, 57.8, 97],
  kalimantan: [41.77, 39.77, 35.5, 9],
  sulawesi: [56.06, 49.43, 56.5, 9],
  indonesia_timur: [84.42, 60.23, 87, 82],
  national: [78, 14, 78, 14],
};
const sum = (numbers: readonly number[]) => numbers.reduce((a, b) => a + b, 0);
const css = (values: Record<`--${string}`, string | number>) => values as CSSProperties;

export function RadarSourceView(props: SourceData) {
  const { platform, paused, scope, region, empty, total, tone, outlets, topics, days, reach, rising, watched, engaged } = props;
  const t = useTranslations("RadarSource");
  const r = useTranslations("Radar");
  const b = useTranslations("Briefing");
  const locale = useLocale();
  const n = (value: number) => value.toLocaleString(locale);
  const short = (value: number) =>
    value.toLocaleString(locale, { notation: "compact", maximumFractionDigits: 1, minimumFractionDigits: 0 });
  const bold = (words: ReactNode) => <b className="rona">{words}</b>;
  const news = platform === "mainstream";
  const name = r(`name_${platform}`);
  const where = region
    ? t("where_region", { region: b(`loc_${region}`) })
    : scope === "national"
      ? t("where_national")
      : scope === "regional"
        ? t("where_regional")
        : "";
  const tones = [r("positive"), r("neutral"), r("negative")];
  const judged = sum(tone);
  const percent = (part: number, whole: number) =>
    `${((part / Math.max(1, whole)) * 100).toLocaleString(locale, { maximumFractionDigits: 1 })}%`;
  const day = (date: string) =>
    new Date(`${date}T00:00:00Z`).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

  const themes = reach.filter((row) => row.slug);
  const compared = themes
    .filter((row) => row.percent !== null)
    .map((row) => ({ ...row, percent: row.percent!, steps: Math.log2(Math.max(0.01, 1 + row.percent! / 100)) }))
    .sort((x, y) => y.steps - x.steps);
  const fresh = themes.filter((row) => row.percent === null && row.value > 0);
  const outside = reach.find((row) => !row.slug && row.value > 0);
  const amount = (value: number) => t(`unit_${props.reachUnit}`, { count: short(value) });
  const moved = (row: { value: number; percent: number | null }) =>
    row.percent === null
      ? amount(row.value)
      : t(row.percent > 0 ? "reach_up" : row.percent < 0 ? "reach_down" : "reach_same", {
          amount: amount(row.value),
          percent: n(Math.abs(row.percent)),
        });
  const signed = (value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${n(Math.abs(value))}%`;
  const unit = news ? t("word_articles") : platform === "youtube" ? t("word_videos") : r("unit_posts");

  const back = (look: "tombol" | "taut") => (
    <p className="deret">
      <SkyLink className={look} href="/radar">
        {t("to_radar")}
      </SkyLink>
    </p>
  );

  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {empty
            ? t.rich(empty === "region" ? "title_news" : "title_empty", { name, b: bold })
            : t.rich(news ? "title_news" : paused ? "title_paused" : "title", { name, b: bold })}
        </h1>
        <div className="dua-s">
          <nav className="pilihan" aria-label={t("source")}>
            {(["mainstream", "youtube"] as const).map((key) => (
              <SkyLink key={key} href={`/radar/${key}`} aria-current={key === platform ? "page" : undefined}>
                {r(`name_${key}`)}
              </SkyLink>
            ))}
          </nav>
          {news && (
            <nav className="pilihan" aria-label={t("scope")}>
              {(["all", "national", "regional"] as const).map((key) => (
                <SkyLink
                  key={key}
                  href={key === "all" ? "/radar/mainstream" : `/radar/mainstream?scope=${key}`}
                  aria-current={!region && key === scope ? "true" : undefined}
                >
                  {t(`scope_${key}`)}
                </SkyLink>
              ))}
            </nav>
          )}
        </div>
        <p className="dari" id="dari">
          {empty
            ? t(`empty_${empty}`)
            : t(news || platform === "youtube" ? `count_${platform}` : paused ? "count_paused" : "count_other", {
                count: n(total),
                authors: n(props.authors),
                where,
              })}
        </p>
        {paused && (
          <p className="dari" data-platform-paused={platform}>
            {t("paused")}
          </p>
        )}
        {empty && !news && back("tombol")}
        {news && <RegionMap {...props} name={(key) => (key === "national" ? t("region_national") : b(`loc_${key}`))} label={t("choose_region")} tones={tones} n={n} />}
        {(rising.length > 0 || watched.length > 0) && (
          <div className="papan-v">
            <div id="saklar-v" />
            <p className="ket-v hanya-hidup" id="ket-v" aria-live="polite">
              {t("videos_hint")}
            </p>
            {rising.length > 0 && <Covers videos={rising} kind="rising" short={short} />}
            {watched.length > 0 && <Covers videos={watched} kind="watched" short={short} />}
          </div>
        )}
      </section>

      {judged > 0 && (
        <>
          <section className="nadanya" aria-labelledby="h-nada">
            <h2 className="gelar" id="h-nada">
              {t("tone_where", { where: region ? where : "" })}
            </h2>
            <figure id="nada" aria-label={r("tone")}>
              <table className="sr">
                <caption>{r("tone")}</caption>
                <tbody>
                  {tones.map((word, i) => (
                    <tr key={word}>
                      <th scope="row">{word}</th>
                      <td>
                        {n(tone[i])} ({percent(tone[i], judged)})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </figure>
          </section>
          <Gap />
        </>
      )}

      {outlets.length > 0 && (
        <>
          <section className="teratas" aria-labelledby="h-atas">
            <h2 className="gelar" id="h-atas">
              {t.rich(news ? "most_news" : "most", { b: bold })}
            </h2>
            <figure id="atas" aria-labelledby="h-atas">
              <Bars rows={outlets} n={n} />
            </figure>
          </section>
          <Gap />
        </>
      )}

      {topics.length > 0 && (
        <>
          <section className="topiknya" aria-labelledby="h-topik">
            <h2 className="gelar" id="h-topik">
              {days.length > 0
                ? t.rich("topics_days", { count: n(topics.length), b: bold })
                : t.rich(where && !region ? "topics" : where ? "topics_where" : "topics", { count: n(topics.length), where, b: bold })}
            </h2>
            {days.length > 0 ? (
              <figure id="arus" aria-labelledby="h-topik">
                <table className="sr">
                  <caption>{r("stream_title")}</caption>
                  <thead>
                    <tr>
                      <th scope="col">{r("topic")}</th>
                      {days.map((date) => (
                        <th scope="col" key={date}>
                          {day(date)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {topics.map((topic, i) => (
                      <tr key={i}>
                        <th scope="row">{topic.name}</th>
                        {topic.days!.map((posts, d) => (
                          <td key={d}>{n(posts)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </figure>
            ) : (
              <figure id="topik" aria-labelledby="h-topik">
                <Bars rows={topics} n={n} />
              </figure>
            )}
          </section>
          <Gap />
        </>
      )}

      {(compared.length > 0 || fresh.length > 0) && (
        <>
          <section className="naik" aria-labelledby="h-naik">
            <h2 className="gelar" id="h-naik">
              {t.rich("reach_title", { b: bold })}
            </h2>
            {compared.length > 0 && (
              <>
                <p className="nama-n hanya-hidup" id="n-naik" aria-live="polite">
                  <b>{compared[0].name}</b>
                  {moved(compared[0])}
                </p>
                <div className="tangga" style={css({ "--n": compared.length })}>
                  <p className="grs" style={css({ "--g": 1 })}>
                    <span>{t("double")}</span>
                  </p>
                  <p className="grs nol" style={css({ "--g": 0 })}>
                    <span>{t("same")}</span>
                  </p>
                  <p className="grs" style={css({ "--g": -1 })}>
                    <span>{t("half")}</span>
                  </p>
                  <ul>
                    {compared.map((row, i) => (
                      <li
                        key={row.name}
                        className={row.percent < 0 ? "turun" : undefined}
                        style={css({ "--i": i, "--v": Math.max(-2.05, Math.min(2.7, row.steps)).toFixed(3) })}
                      >
                        <button type="button" aria-pressed={i === 0} data-k={moved(row)}>
                          <ThemePicture slug={row.slug!} alt="" width={80} height={80} />
                          <span className="nm-n">{row.name}</span>
                          <i className="btg-n" aria-hidden="true" />
                          <b>{signed(row.percent)}</b>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}
            {fresh.length > 0 && (
              <p className="ket">{t("reach_new", { list: fresh.map((row) => `${row.name} (${amount(row.value)})`).join(", ") })}</p>
            )}
            {outside && <p className="ket">{t("reach_outside", { text: moved(outside) })}</p>}
          </section>
          <Gap />
        </>
      )}

      {engaged.length > 0 && (
        <>
          <section className="bacaan ramai" aria-labelledby="h-ramai">
            <h2 className="gelar" id="h-ramai">
              {t.rich("engaged_title", { b: bold })}
            </h2>
            <div className="koran-l">
              <ul>
                {engaged.map((post, i) => {
                  const inside = (
                    <>
                      <span>{post.title}</span>
                      <small>
                        {[
                          post.author && `@${post.author.replace(/^@/, "")}`,
                          post.views !== null && t("views", { count: short(post.views) }),
                          post.likes !== null && t("likes", { count: short(post.likes) }),
                          post.comments !== null && t("comments", { count: short(post.comments) }),
                          post.date &&
                            new Date(`${post.date}T00:00:00Z`).toLocaleDateString(locale, {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                              timeZone: "UTC",
                            }),
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </small>
                    </>
                  );
                  return (
                    <li key={i}>
                      {post.url ? (
                        <a href={post.url} target="_blank" rel="noopener noreferrer">
                          {inside}
                        </a>
                      ) : (
                        <div>{inside}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
          <Gap />
        </>
      )}

      {props.storyCounts.all > 0 && <Stories {...props} />}
      {(!empty || news) && back("taut")}
      <Gap />

      <RadarSourceScript
        data={{
          platform,
          tone: { positif: tone[0], netral: tone[1], negatif: tone[2] },
          tones: { positif: tones[0], netral: tones[1], negatif: tones[2] },
          outlets,
          topics,
          days,
          words: {
            unit,
            hint: r("stream_hint"),
            sort: t("videos_sort"),
            rising: t("videos_rising"),
            watched: t("videos_watched"),
            videosHint: t("videos_hint"),
            match: t("match", { percent: "#" }),
            toneOf: Object.fromEntries(TONES.map((key) => [key, t("tone_of", { tone: r(key).toLowerCase() })])),
            none: Object.fromEntries(TONES.map((key) => [key, t("stories_none", { tone: r(key).toLowerCase() })])),
          },
        }}
      />
    </>
  );
}

const Gap = () => <div className="jeda" aria-hidden="true" />;

/** Lengths side by side; the script (engine/grafik.js) draws them, and this is what stands there without it. */
function Bars({ rows, n }: { rows: { name: string; count: number }[]; n: (value: number) => string }) {
  const most = Math.max(1, ...rows.map((row) => row.count));
  return (
    <ul className="g-sinar">
      {rows.map((row, i) => (
        <li key={i} data-n={row.name}>
          <div className="isi-s">
            <span className="nm-s">{row.name}</span>
            <span className="rel-s" style={css({ "--p": (row.count / most).toFixed(4) })}>
              <i />
              <b>{n(row.count)}</b>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The map is the way to choose: a ball for each region, as large as its number of articles, with the
 *  tone of its news as three layers inside. */
function RegionMap({
  regions,
  region,
  scope,
  name,
  label,
  tones,
  n,
}: SourceData & {
  name: (key: Region | "national") => string;
  label: string;
  tones: string[];
  n: (value: number) => string;
}) {
  const most = Math.max(1, ...regions.filter((r) => r.key !== "national").map((r) => r.count));
  const size = (count: number) => Math.min(2.4, Math.max(0.24, Math.sqrt(count / most)));
  const layers = ([positive, neutral, negative]: readonly number[]) => {
    const all = Math.max(1, positive + neutral + negative);
    return [negative / all, (negative + neutral) / all];
  };
  const national = regions.find((r) => r.key === "national")!;
  const [low, high] = layers(national.tone);
  const chosen = (key: Region | "national") =>
    region ? region === key : scope === "all" || (scope === "national") === (key === "national");
  return (
    <div className={region || scope !== "all" ? "peta-g sebagian" : "peta-g"}>
      <div className="peta-w" style={css({ "--rn": size(national.count).toFixed(3) })}>
        <img src="/langit/nusantara.webp" width={1400} height={533} alt="" />
        <svg aria-hidden="true" />
        <ul aria-label={label}>
          {regions.map(({ key, count, tone }) => {
            const [x, y, nameX, nameY] = PLACES[key];
            const [g1, g2] = layers(tone);
            const only = region === key || (key === "national" && scope === "national");
            const own = key === "national" ? "scope=national" : `region=${key}`;
            return (
              <li
                key={key}
                data-w={key}
                className={chosen(key) ? "kini" : undefined}
                style={css({
                  "--x": x,
                  "--y": y,
                  "--r": size(count).toFixed(4),
                  "--a": nameX,
                  "--b": nameY,
                  "--g1": `${(g1 * 100).toFixed(1)}%`,
                  "--g2": `${(g2 * 100).toFixed(1)}%`,
                })}
              >
                {/* The chosen one leads back to all of them. */}
                <SkyLink href={only ? "/radar/mainstream" : `/radar/mainstream?${own}`} aria-current={only ? "true" : undefined}>
                  <i aria-hidden="true" />
                  <span>
                    {name(key)}
                    <b>{n(count)}</b>
                  </span>
                </SkyLink>
              </li>
            );
          })}
        </ul>
        <p className="arti" aria-hidden="true">
          <span className="positif" style={css({ "--t": ((1 + high) / 2).toFixed(3) })}>
            {tones[0].toLowerCase()}
          </span>
          <span className="netral" style={css({ "--t": ((low + high) / 2).toFixed(3) })}>
            {tones[1].toLowerCase()}
          </span>
          <span className="negatif" style={css({ "--t": (low / 2).toFixed(3) })}>
            {tones[2].toLowerCase()}
          </span>
        </p>
      </div>
    </div>
  );
}

/** Videos as their own graph: the area of a cover is the number of times it was watched (in the last day, or ever). */
function Covers({ videos, kind, short }: { videos: CoverVideo[]; kind: "rising" | "watched"; short: (value: number) => string }) {
  const t = useTranslations("RadarSource");
  const most = Math.max(1, ...videos.map((v) => v.views));
  return (
    <div className="papan-s" data-v={kind}>
      <h2 className="gelar tanpa-skrip">{t(`videos_${kind}`)}</h2>
      <ul className="sampul">
        {videos.map((v, i) => {
          const detail =
            kind === "rising"
              ? t("video_rising", { channel: v.channel, count: short(v.all ?? 0), share: v.share ?? 0 })
              : t("video_watched", { channel: v.channel, likes: short(v.likes ?? 0), comments: short(v.comments ?? 0) });
          const inside = (
            <>
              <span className="sp">
                <svg viewBox="0 0 48 34" aria-hidden="true">
                  <path d="M9 1h30a8 8 0 0 1 8 8v16a8 8 0 0 1-8 8H9a8 8 0 0 1-8-8V9a8 8 0 0 1 8-8Z" />
                  <path d="M19.5 9.5v15l13-7.5Z" />
                </svg>
                {v.video && (
                  <img
                    src={`https://i.ytimg.com/vi/${v.video}/mqdefault.jpg`}
                    alt=""
                    width={320}
                    height={180}
                    decoding="async"
                    loading={i < 6 ? undefined : "lazy"}
                  />
                )}
              </span>
              <b>
                <span aria-hidden="true">{short(v.views)}</span>
                <span className="sr">{t("views", { count: short(v.views) })}</span>
              </b>
              <span className="jd">{v.title}</span>
              <small>{v.channel}</small>
              <small className="rinci">{detail}</small>
            </>
          );
          return (
            <li key={i} style={css({ "--p": Math.sqrt(v.views / most).toFixed(4), "--i": i })}>
              {v.url ? (
                <a href={v.url} target="_blank" rel="noopener noreferrer">
                  {inside}
                </a>
              ) : (
                <div>{inside}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
