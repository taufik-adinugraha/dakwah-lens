import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";

import { localeAwareFormat } from "@/lib/date-id";
import { SkyLink } from "@/sky/SkyLink";
import { ThemePicture } from "@/sky/SkyPicture";

import { TONES } from "../radar-source/tone-lines";
import type { Post, Topic, TopicData } from "./data";
import { hue } from "./hue";
import { Posts } from "./Posts";
import { TopicScript } from "./TopicScript";

import "@/sky/styles/grafik.css";
import "./topic.css";

const sumOf = (numbers: readonly number[]) => numbers.reduce((a, b) => a + b, 0);
const css = (values: Record<`--${string}`, string | number>) => values as CSSProperties;
const Gap = () => <div className="jeda" aria-hidden="true" />;

/** The room of one theme: its object stands on the hill of what is written about it, day after day; below that its topics,
 *  the tone, and the posts themselves. With `chosen` all of it is about that one topic. */
export function TopicView(props: TopicData & { posts: Post[]; more: boolean; next: number }) {
  const { slug, theme, topics, chosen, days, growing, layers, tone, briefing, posts, more, next } = props;
  const t = useTranslations("Theme");
  const r = useTranslations("Radar");
  const s = useTranslations("RadarSource");
  const locale = useLocale();
  const n = (value: number) => value.toLocaleString(locale);
  const list = (words: string[]) => new Intl.ListFormat(locale).format([...new Set(words)]);
  const unitOf = (platform: string) =>
    t(platform === "mainstream" || platform === "youtube" ? `unit_${platform}` : "unit_other");
  const unit = list(
    layers.length > 0
      ? layers.map(({ platform }) => unitOf(platform))
      : [t("unit_mainstream"), t("unit_youtube")],
  );
  const nameOf = (platform: string) =>
    r.has(`name_${platform}` as "name_x") ? r(`name_${platform}` as "name_x") : platform;
  const day = (date: string) =>
    localeAwareFormat(new Date(`${date}T00:00:00Z`), locale, {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
  const total = sumOf(layers.map((layer) => sumOf(layer.days)));
  const judged = sumOf(tone);
  const most = Math.max(1, ...topics.map((topic) => topic.posts));
  const toneOf = (words: (tone: string) => string) =>
    Object.fromEntries(TONES.map((key) => [key, words(r(key).toLowerCase())])) as Record<
      (typeof TONES)[number],
      string
    >;
  // The words behind the last "&" stand in the colour of the theme, or else the last word.
  const cut = theme.includes("& ") ? theme.indexOf("& ") + 2 : theme.lastIndexOf(" ") + 1;

  const toTopic = (topic: Topic) => `/groups/${slug}?topic=${topic.id}`;
  const only = topics.length === 1 ? topics[0] : null;
  const topicList = topics.length > (chosen ? 1 : 0) && (
    <>
      <section className="topiknya" aria-labelledby="h-topik">
        <h2 className="gelar" id="h-topik">
          {t.rich(only ? "words_title" : "topics_title", { b: (words) => <b className="rona">{words}</b> })}
        </h2>
        {only ? (
          <>
            <ul className="kata-t">
              {only.keywords.map((word) => (
                <li key={word}>{word}</li>
              ))}
            </ul>
            <p className="deret">
              <SkyLink className="tombol" href={toTopic(only)}>
                {t("words_open")}
              </SkyLink>
            </p>
            <p className="ket">{t("topics_unit", { count: n(only.posts) })}</p>
          </>
        ) : (
          <>
            <p className="ket">{t("topics_note")}</p>
            <ul className="g-sinar" id="topik">
              {topics.map((topic) => (
                <li key={topic.id}>
                  <SkyLink
                    className="isi-s"
                    href={toTopic(topic)}
                    aria-current={topic.id === chosen?.id ? "page" : undefined}
                  >
                    <span className="nm-s">
                      {topic.name}
                      <small>{topic.keywords.join(" · ")}</small>
                    </span>
                    <span className="rel-s" style={css({ "--p": (topic.posts / most).toFixed(4) })}>
                      <i />
                      <b title={t("topics_unit", { count: n(topic.posts) })}>{n(topic.posts)}</b>
                    </span>
                  </SkyLink>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <Gap />
    </>
  );

  return (
    <div className={chosen ? "ruang-tema satu" : "ruang-tema"} style={css({ "--h": hue(slug) })}>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {theme.slice(0, cut)}
          <b className="rona">{theme.slice(cut)}</b>
        </h1>
        {chosen && (
          <p className="satu-topik">
            {chosen.byWords ? chosen.keywords.slice(0, 3).join(" · ") : chosen.name}
          </p>
        )}
        <p className="dari" id="dari" aria-live="polite">
          {total > 0 ? t("count", { count: n(total), unit, days: days.length }) : t("empty")}
        </p>
        <div id="saklar" />
        {total > 0 && (
          <figure id="bukit" aria-label={t("hill", { unit: unit.charAt(0).toUpperCase() + unit.slice(1) })}>
            <table className="sr">
              <thead>
                <tr>
                  <td />
                  {layers.map(({ platform }) => (
                    <th scope="col" key={platform}>
                      {nameOf(platform)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {days.map((date, i) => (
                  <tr key={date}>
                    <th scope="row">{day(date)}</th>
                    {layers.map((layer) => (
                      <td key={layer.platform}>{n(layer.days[i])}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        )}
        <ThemePicture className="benda-t" id="benda" slug={slug} alt="" width={300} height={300} />
        <p className="deret">
          {briefing && (
            <SkyLink className="tombol" href={briefing.href}>
              {briefing.date ? t("briefing_last", { date: briefing.date }) : t("briefing_week")}
            </SkyLink>
          )}
          {chosen && (
            <SkyLink className="tombol" href={`/groups/${slug}`}>
              {t("topics_all")}
            </SkyLink>
          )}
          {total === 0 && !briefing && !chosen && (
            <SkyLink className="tombol" href="/radar#h-tema">
              {t("other_themes")}
            </SkyLink>
          )}
        </p>
      </section>
      <Gap />

      {!chosen && topicList}

      <section className="nadanya" aria-labelledby="h-nada">
        <h2 className="gelar" id="h-nada">
          {r("tone")}
        </h2>
        <p className="ket">
          {judged > 0 ? t("tone_note", { count: n(judged), unit }) : t("tone_none")}{" "}
          {judged > 0 && <span className="hanya-hidup">{t("tone_hint")}</span>}
        </p>
        {judged > 0 && (
          <figure id="nada" aria-label={r("tone")}>
            <table className="sr">
              <tbody>
                {TONES.map((key, i) => (
                  <tr key={key}>
                    <th scope="row">{r(key)}</th>
                    <td>
                      {n(tone[i])} (
                      {((tone[i] / judged) * 100).toLocaleString(locale, { maximumFractionDigits: 1 })}%)
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </figure>
        )}
        <h2 className="sr">{t("posts_title")}</h2>
        <p className="semua-nada hanya-hidup">
          <button type="button" id="semua-nada" hidden>
            {t("tone_all")}
          </button>
        </p>
        <Posts
          slug={slug}
          topic={chosen?.id ?? null}
          since={days[0] ?? ""}
          locale={locale}
          posts={posts}
          more={more}
          next={next}
          words={{
            none: t("empty"),
            noneOf: toneOf((tone) => t("posts_none_tone", { tone })),
            tone: toneOf((tone) => tone),
            toneOf: toneOf((tone) => s("tone_of", { tone })),
            more: t("posts_more"),
            loading: t("posts_loading"),
            end: t("posts_end"),
            failed: t("posts_failed"),
          }}
        />
      </section>
      <Gap />

      {chosen && topicList}

      <TopicScript
        data={{
          days,
          dayNames: days.map(day),
          growing,
          layers: layers.map((layer) => ({
            ...layer,
            name: nameOf(layer.platform),
            unit: unitOf(layer.platform),
          })),
          tone: { positif: tone[0], netral: tone[1], negatif: tone[2] },
          words: {
            count: t("count", { count: "#", unit: "@", days: days.length }),
            soFar: t("so_far", { text: "#" }),
            growing: t("growing"),
            all: r("all"),
            from: t("from"),
            keys: t("hill_keys"),
            unit,
          },
        }}
      />
    </div>
  );
}
