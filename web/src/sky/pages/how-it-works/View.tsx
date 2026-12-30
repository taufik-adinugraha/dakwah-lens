import type { CSSProperties, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { Below } from "@/sky/Below";
import { Scroll } from "@/sky/Scroll";
import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture, ThemePicture } from "@/sky/SkyPicture";

import { HowItWorksScript } from "./HowItWorksScript";
import { GITHUB_MARK, LOGOS } from "./logos";
import { GITHUB_URL, Technical } from "./Technical";
import { TOOLS_IN_USE } from "./tools";

import "@/sky/styles/buku.css";
import "@/sky/styles/bagian.css";
import "@/sky/styles/grafik.css";
import "./how-it-works.css";

/** The drawing of each step (engine/ikon.js), in the order of the week. */
const STEPS = {
  news: "kabar",
  video: "video",
  label: "label",
  topics: "awan",
  kitab: "kisah",
  write: "pena",
  check: "centang",
  ready: "khutbah",
} as const;

/** The week as one river: what was read, what fell outside the themes, and the themes of the edition. */
export type River = {
  news: number;
  youtube: number;
  /** Posts in none of the 14 themes ("Lainnya"). */
  outside: number;
  /** The themes of the newest edition: their address, name and number of posts. */
  edition: { slug: string; name: string; posts: number; href: string }[];
};

/** More end points than this don't fit beside each other on a phone: the river then ends at the themes. */
const MOST_ENDS = 5;
const THEMES = 14;

/** `river` is null when the numbers can't be read: the page goes on without it. */
export function HowItWorksView({ river }: { river: River | null }) {
  const t = useTranslations("HowItWorks");
  const tools = TOOLS_IN_USE.flatMap((group) => group.items).length;
  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <div className="dari-ke" aria-hidden="true">
          <svg>
            <path className="jejak" />
          </svg>
          <span className="koran k1">{t("paper_week")}</span>
          <span className="koran k2">{t("paper_region")}</span>
          <SkyPicture
            className="ke-kitab apung"
            name="kitab"
            width={600}
            height={600}
            alt=""
            loading="eager"
          />
          <span className="gulungan-kecil apung">
            <SkyPicture name="rol" width={955} height={149} alt="" loading="eager" />
            <i />
            <SkyPicture name="rol" width={955} height={149} alt="" loading="eager" />
          </span>
        </div>
        <Below to="langkah" label={t("steps_label")} />
      </section>

      <section className="langkah8" id="langkah" aria-label={t("steps_label")}>
        {/* The line stands beside the list: an <ol> may only hold its steps. */}
        <div className="kelok">
          <svg aria-hidden="true">
            <defs>
              <radialGradient id="pijar-kelok">
                <stop offset="0" stopColor="#fff" />
                <stop offset=".25" stopColor="#e2f1ff" stopOpacity=".75" />
                <stop offset="1" stopColor="#bfe0ff" stopOpacity="0" />
              </radialGradient>
            </defs>
            <path className="dasar" />
            <path className="nyala" />
            <g className="kepala">
              <circle className="pijar" r="26" />
              <circle r="4" />
            </g>
          </svg>
          <ol>
            {Object.entries(STEPS).map(([step, drawing]) => (
              <li key={step} data-g={drawing}>
                <b>{t(`step_${step as keyof typeof STEPS}`)}</b>
                <span>{t(`step_${step as keyof typeof STEPS}_body`)}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {river && <RiverPart river={river} />}

      <Gap />
      <section className="alat-alat" aria-labelledby="h-alat">
        <h2 className="gelar" id="h-alat">
          {t("tools_title", { count: tools })}
        </h2>
        <ul className="lima-rasi">
          {TOOLS_IN_USE.map(({ id, items }) => (
            <li key={id} className="rasi5" data-n={items.length}>
              <h3>{t(`tools_${id}`)}</h3>
              <svg aria-hidden="true">
                <path />
              </svg>
              <ul>
                {items.map(({ name, role, logos }) => (
                  <li key={name}>
                    <button
                      type="button"
                      className={logos.length ? "titik" : "titik polos"}
                      aria-pressed="false"
                      data-u={t(role).replaceAll("`", "")}
                    >
                      {logos.length > 0 && (
                        <span className="dua-bola">
                          {logos.map((logo) => (
                            <Star key={logo} logo={logo} />
                          ))}
                        </span>
                      )}
                      <span className={logos.length ? undefined : "huruf-alat"}>{name}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="guna dekat" aria-live="polite" />
            </li>
          ))}
        </ul>
        <p className="guna" id="guna" aria-live="polite">
          {t("tools_hint")}
        </p>
        <Scroll id="g-teknis" open={t("open_technical")}>
          <Technical />
        </Scroll>
        <p className="dua-aksi">
          <a className="sumber-kode" href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={GITHUB_MARK} />
            </svg>
            {t("hero_cta_github")}
          </a>
        </p>
      </section>
      <Gap />
      <HowItWorksScript
        data={{ share: t("river_share", { n: "{n}", what: "{what}", percent: "{percent}" }) }}
      />
    </>
  );
}

function RiverPart({ river: { news, youtube, outside, edition } }: { river: River }) {
  const t = useTranslations("HowItWorks");
  const locale = useLocale();
  const n = (v: number) => v.toLocaleString(locale === "en" ? "en-US" : "id-ID");
  const all = news + youtube;
  const within = all - outside;
  const ends = edition.length <= MOST_ENDS ? edition : [];
  const chosen = ends.reduce((sum, theme) => sum + theme.posts, 0);
  const data = {
    news,
    youtube,
    all,
    outside,
    within,
    rest: within - chosen,
    ends: ends.map((theme) => theme.posts),
  };
  const stops: [string, number, ReactNode][] = [
    ["news", news, t("river_news")],
    ["youtube", youtube, t("river_youtube")],
    ["all", all, t("river_all")],
    ["outside", outside, t("river_outside")],
    ["within", within, t("river_themes")],
  ];
  if (ends.length)
    stops.push(
      [
        "rest",
        within - chosen,
        <>
          {t("river_rest", { count: THEMES - ends.length })}
          <i className="lebar">{t("river_rest_wait")}</i>
        </>,
      ],
      ["chosen", chosen, t("river_chosen", { count: ends.length })],
    );
  return (
    <>
      <Gap />
      <section className="bagian-sungai" aria-labelledby="h-sungai">
        <h2 className="gelar" id="h-sungai">
          {t("river_title", { total: n(all), count: edition.length })}
        </h2>
        <figure className="sungai" id="sungai" aria-label={t("river_label")} data-isi={JSON.stringify(data)}>
          <div className="s-air">
            <svg aria-hidden="true" />
            {stops.map(([id, value, words]) => (
              <button key={id} type="button" className={`s-n s-${id}`} data-k={id}>
                <b data-v={value}>{n(value)}</b>
                <span>{words}</span>
              </button>
            ))}
            {ends.map(({ slug, name, posts, href }) => (
              <SkyLink key={slug} className="s-b" href={href}>
                <ThemePicture slug={slug} width={600} height={600} alt="" />
                <span>
                  <ThemeName slug={slug} name={name} />
                  <small>{n(posts)}</small>
                </span>
              </SkyLink>
            ))}
          </div>
        </figure>
        <p className="s-jelas" id="s-jelas" aria-live="polite">
          {t("river_note")}
        </p>
      </section>
    </>
  );
}

/** On a phone one half of a theme's name is enough: "Pendidikan", and "Keluarga" for the family theme. */
function ThemeName({ slug, name }: { slug: string; name: string }) {
  const [first, second] = name.split(/ & (.+)/);
  if (!second) return name;
  return slug === "sosial-keluarga" ? (
    <>
      <span className="p">{first} &amp; </span>
      {second}
    </>
  ) : (
    <>
      {first}
      <span className="p"> &amp; {second}</span>
    </>
  );
}

function Star({ logo }: { logo: keyof typeof LOGOS }) {
  const { colour, path } = LOGOS[logo];
  return (
    <span className="bintang-logo">
      <svg
        className="lg-asli"
        viewBox="0 0 24 24"
        aria-hidden="true"
        style={{ fill: colour } as CSSProperties}
      >
        <path d={path} />
      </svg>
    </span>
  );
}

const Gap = () => <div className="jeda" aria-hidden="true" />;
