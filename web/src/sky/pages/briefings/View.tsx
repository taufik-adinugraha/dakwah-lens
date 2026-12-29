import type { CSSProperties } from "react";
import { useLocale, useTranslations } from "next-intl";

import type { HubPart } from "@/lib/briefing-hub";
import { ArabicText } from "@/sky/ArabicText";
import { Close } from "@/sky/chrome/Toast";
import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture, ThemePicture } from "@/sky/SkyPicture";
import { Title } from "@/sky/Title";

import { BriefingsScript } from "./BriefingsScript";
import type { MaterialsProps, MaterialTheme, MaterialTrack } from "./data";

import "./briefings.css";

/** The nine kinds of material in the order of the line, with their drawing (engine/ikon.js); the drawing's
 *  name also stands in the address: `/briefings?tema=teknologi-ai&untuk=kultum`. */
const KINDS: readonly [part: HubPart, drawing: string][] = [
  ["khutbah", "khutbah"],
  ["kultum", "kultum"],
  ["kajian", "kajian"],
  ["kisah", "kisah"],
  ["content", "video"],
  ["home", "rumah"],
  ["genz", "kampus"],
  ["action", "aksi"],
  ["flyer", "flyer"],
];

/** The chapters of a briefing, as its own page numbers them. */
const CHAPTERS = ["ringkasan", "angka", "tema", "poin", "dalil"] as const;

/** Five of our flyers, fanned out: a picture of what waits behind the button, not this week's. */
const FAN = [-2, -1, 0, 1, 2];

const variables = (values: Record<string, string | number>) => values as CSSProperties;

/** "Baca khutbahnya", "Buka idenya": how the button names each kind. */
const OPEN = (part: HubPart) => `hub_open_${part}` as const;

export function BriefingsView(props: MaterialsProps) {
  const { published, thisWeek, listedDays, themes, start, occasions, others, fiqh, tafsir, week } = props;
  const t = useTranslations("Briefing");
  const tScripts = useTranslations("KhutbahKultum");
  const tHome = useTranslations("Home");
  const tDeploy = useTranslations("Deploy");
  const locale = useLocale();
  const number = (n: number) => n.toLocaleString(locale === "en" ? "en-GB" : "id-ID");
  const [first] = themes;
  const opening = first && first.pieces.find((p) => p.opening);
  const title = t(thisWeek || !published ? "page_title" : "hub_title_newest");

  return (
    <>
      {first ? (
        <section id="awal" aria-labelledby="judul">
          <h1 id="judul" className="sr">
            {title}
          </h1>
          <Stage themes={themes} start={start} number={number} />
          <div className="papar" data-tombol={t("hub_briefing_open")}>
            <h2 className="gelar" id="nama" aria-live="polite" lang="id">
              <Title>{first.pieces[0]?.title ?? first.group}</Title>
            </h2>
            <p>
              <SkyLink className="tombol" id="buka" href={first.pieces[0]?.href ?? first.href}>
                {t(first.pieces[0] ? OPEN(first.pieces[0].part) : "hub_briefing_open")}
              </SkyLink>
            </p>
          </div>
        </section>
      ) : (
        <section id="awal" className="kosong tepi" aria-labelledby="judul">
          <h1 id="judul" className="gelar">
            {t("page_title")}
          </h1>
          <p className="benang">{t("hub_edition_empty", { days: listedDays })}</p>
        </section>
      )}
      <div className="celah tipis" aria-hidden="true" />

      {occasions.map((o) => (
        <section className="tepi khusus" key={o.href} data-zone="themes" aria-label={o.name}>
          <h2 className="gelar" lang="id">
            <Title>{o.name}</Title>
          </h2>
          <p className="benang">{o.date ? `${t("hub_special")}, ${o.date}` : t("hub_special")}</p>
          <p>
            <SkyLink className="tombol" href={o.href}>
              {t("hub_briefing_open")}
            </SkyLink>
          </p>
        </section>
      ))}

      <section className="tepi dua-langit" id="briefing" aria-label={t("hub_overview")}>
        {first && <Briefing theme={first} published={published} number={number} />}
        <div>
          {week && (
            <SkyLink className="batang-r" href="/radar" aria-hidden="true" tabIndex={-1} data-v={week.topics.join(",")}>
              <b>{number(week.total)}</b>
              <canvas />
            </SkyLink>
          )}
          <h2 className="gelar">{tHome("busy")}</h2>
          <p className="benang">
            {week ? t("hub_busy", { count: number(week.total), topic: week.top }) : t("hub_how")}
          </p>
          <p>
            <SkyLink className="tombol" href="/radar">
              {t("hub_busy_open")}
            </SkyLink>
          </p>
        </div>
      </section>

      {opening && (
        <>
          <div className="celah" aria-hidden="true" />
          <section className="tepi" id="pembuka" aria-label={t("hub_opening")}>
            <SkyLink className="gulung tutup" id="lembar" href={opening.href} lang="id">
              <SkyPicture className="rol" name="rol" width={955} height={149} alt="" />
              <span className="lembar">
                <span>
                  <q id="kutip">{opening.opening}</q>
                </span>
              </span>
              <SkyPicture className="rol" name="rol" width={955} height={149} alt="" />
            </SkyLink>
          </section>
        </>
      )}

      {(fiqh || tafsir) && (
        <>
          <div className="celah" aria-hidden="true" />
          <section
            className={fiqh && tafsir ? "tepi dua-buku" : "tepi dua-buku satu"}
            aria-label={t("hub_books")}
            data-zone="themes"
          >
            {fiqh && <LightBook kind="fiqh" track={fiqh} />}
            {tafsir && <LightBook kind="tafsir" track={tafsir} />}
          </section>
        </>
      )}

      {others.length > 0 && (
        <>
          <div className="celah" aria-hidden="true" />
          <section className="tepi lain" aria-labelledby="h-lain" data-zone="themes">
            <h2 className="gelar" id="h-lain">
              {t("hub_other_themes_title")}
            </h2>
            <ul>
              {others.map((o) => (
                <li key={o.slug}>
                  <SkyLink href={o.href} title={o.group} lang="id">
                    <ThemePicture slug={o.slug} width={640} height={640} alt="" />
                    <b>{o.name}</b>{" "}
                    {o.date && <small>{o.date}</small>}
                  </SkyLink>
                </li>
              ))}
            </ul>
            <p className="kecil">{t("hub_other_themes_body")}</p>
          </section>
        </>
      )}

      <div className="celah" aria-hidden="true" />
      <section className="tepi lebih" aria-label={t("hub_everything")} data-zone="picks">
        <div className="dua-lebih">
          <div>
            <SkyLink className="rak" href="/khutbah-kultum" aria-hidden="true" tabIndex={-1}>
              {[0, 1, 2, 3, 4].map((k) => (
                <SkyPicture key={k} name="rol" width={955} height={149} alt="" style={variables({ "--k": k })} />
              ))}
            </SkyLink>
            <h2 className="gelar">{t("hub_all_scripts")}</h2>
            <p>
              <SkyLink className="tombol" href="/khutbah-kultum" aria-label={t("hub_all_scripts")}>
                {t("hub_all_scripts_open")}
              </SkyLink>
            </p>
          </div>
          <div>
            <SkyLink className="kipas" href="/flyers/public" aria-hidden="true" tabIndex={-1}>
              {FAN.map((k) => (
                <img
                  key={k}
                  src={`/langit/flyer-${k + 3}.webp`}
                  width={420}
                  height={420}
                  alt=""
                  loading="lazy"
                  style={variables({ "--k": k })}
                />
              ))}
            </SkyLink>
            <h2 className="gelar">{t("hub_all_flyers")}</h2>
            <p>
              <SkyLink className="tombol" href="/flyers/public" aria-label={t("hub_all_flyers")}>
                {t("hub_all_flyers_open")}
              </SkyLink>
            </p>
          </div>
        </div>
        <p className="kecil jaga">
          {week && <>{t("hub_how")} </>}
          {tScripts("disclaimer")}
        </p>
      </section>
      <div className="celah darat-lagi" aria-hidden="true" />

      {/* Somebody who wrote in a campus room, and it has gone on since: the script asks and shows it. */}
      <div className="kabar-kaca hangat" role="status" hidden>
        <p>
          <b>{t("hub_nudge")}</b>
          <span data-kata={t.raw("hub_nudge_count")} />
        </p>
        <SkyLink href="/discussions">{t("hub_open")}</SkyLink>
        <button type="button" aria-label={tDeploy("close")}>
          <Close />
        </button>
      </div>
      <BriefingsScript />
    </>
  );
}

/** The themes as objects on a line of light, with nine drawings on it: a click on an object brings it to the
 *  middle, a click on a drawing opens that material. Under each object stands the plain list of its materials: all
 *  there is without scripts, and where the script reads titles, addresses and first words from. */
function Stage({
  themes,
  start,
  number,
}: Pick<MaterialsProps, "themes" | "start"> & { number: (n: number) => string }) {
  const t = useTranslations("Briefing");
  const [first] = themes;
  const chosen = first.pieces[0]?.part;
  return (
    <div
      className="tata"
      data-zone="themes"
      data-mulai={`khutbah:${start.khutbah},kultum:${start.kultum},kisah:${start.kisah}`}
    >
      <svg className="lintas belakang" aria-hidden="true">
        <path className="garis" />
      </svg>
      <ul className="tema" aria-label={t("hub_objects")}>
        {themes.map((theme, i) => (
          <li key={theme.slug}>
            <SkyLink
              className="benda"
              href={theme.href}
              aria-current={i === 0 ? "true" : undefined}
              data-s={theme.slug}
              data-n={theme.posts ?? undefined}
              data-nada={theme.tone?.join(",")}
              data-benang={theme.threads ?? undefined}
              data-nama={theme.name}
              data-lengkap={theme.group}
            >
              <span
                className="apung"
                style={variables({ "--ma": `${6.2 + ((i * 7) % 10) / 5}s`, "--mu": `${-((i * 11) % 27) / 5}s` })}
              >
                <ThemePicture slug={theme.slug} width={640} height={640} alt="" loading="eager" />
              </span>
              <b lang="id">
                {theme.name}
                {theme.posts !== null && <span className="sr">, {t("hub_count", { count: number(theme.posts) })}</span>}
              </b>
            </SkyLink>
            <ul className="isi-tema" lang="id">
              {theme.pieces.map((p) => (
                <li key={p.part}>
                  <SkyLink
                    href={p.href}
                    data-u={KINDS.find(([part]) => part === p.part)![1]}
                    data-buka={p.opening ?? undefined}
                  >
                    <b>{t(`hub_kind_${p.part}`)}</b> <span>{p.title && <Title>{p.title}</Title>}</span>
                  </SkyLink>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <svg className="lintas depan" aria-hidden="true">
        <path className="garis" />
        <g className="ikon" />
        <path className="lari" pathLength={1000} />
      </svg>
      {first.pieces.length > 0 && (
        <ul className="jenis" aria-label={t("hub_pieces")}>
          {KINDS.map(([part, drawing]) => (
            <li key={part}>
              <SkyLink
                href={first.pieces.find((p) => p.part === part)?.href ?? first.href}
                data-u={drawing}
                data-tombol={t(OPEN(part))}
                aria-current={part === chosen ? "true" : undefined}
              >
                <span>{t(`hub_kind_${part}`)}</span>
              </SkyLink>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The way into the whole briefing of the theme in the middle: its tone, what its news have in common, its chapters. */
function Briefing({
  theme,
  published,
  number,
}: {
  theme: MaterialTheme;
  published: string | null;
  number: (n: number) => string;
}) {
  const t = useTranslations("Briefing");
  const tones = [t("numbers_positive"), t("numbers_neutral"), t("numbers_negative")];
  const most = theme.tone ? theme.tone.indexOf(Math.max(...theme.tone)) : 0;
  return (
    <div className="brif" data-zone="themes">
      <SkyLink className="nada-r" href={theme.href} aria-hidden="true" tabIndex={-1} hidden={!theme.tone}>
        <canvas />
        <span className="tengah">
          <b>{theme.tone && `${number(theme.tone[most])}%`}</b>
          <i>{tones[most]}</i>
        </span>
        {tones.map((tone, i) => (
          <em key={tone} className={i === most ? "kini" : undefined}>
            {tone}
          </em>
        ))}
      </SkyLink>
      <h2 className="gelar" id="h-brif" aria-live="polite" data-kata={t.raw("hub_briefing")}>
        {t("hub_briefing", { theme: theme.name })}
      </h2>
      <p className="benang" id="benang" lang="id" hidden={!theme.threads}>
        {theme.threads}
      </p>
      {theme.tone && (
        <p className="nada-t">{theme.tone.map((share, i) => `${tones[i]} ${number(share)}%`).join(", ")}</p>
      )}
      <p>
        <SkyLink className="tombol" id="ke-pekan" href={theme.href}>
          {t("hub_briefing_read")}
        </SkyLink>
      </p>
      <ul className="isi-b" aria-label={t("hub_inside")}>
        {CHAPTERS.map((id) => (
          <li key={id}>
            <SkyLink data-b={id} href={`${theme.href}#${id}`}>
              {t(`hub_chapter_${id}`)}
            </SkyLink>
          </li>
        ))}
      </ul>
      {published && <p className="kecil">{t("hub_published", { date: published })}</p>}
    </div>
  );
}

/** One open book, and one article at a time in its light: a reader's question, and what a kitab or a mufassir says. */
function LightBook({ kind, track }: { kind: "fiqh" | "tafsir"; track: MaterialTrack }) {
  const t = useTranslations("Briefing");
  const { articles } = track;
  const nameOf = (i: number) => articles[i].name ?? t("hub_article_n", { n: i + 1 });
  const buttonOf = (i: number) =>
    t(kind === "tafsir" ? "hub_read_tafsir" : articles[i].question ? "hub_read_answer" : "hub_read_article");
  return (
    <div className="ilmu" data-ilmu={kind}>
      <h2 className="gelar">{t(`hub_${kind}`)}</h2>
      <div className="cahaya-buku" aria-hidden="true" />
      <div className="isi" lang="id">
        {articles.map((a, i) => {
          const big = kind === "fiqh" ? (a.question ?? a.title) : a.title;
          const classes = [
            i === 0 && "kini",
            !a.verse && big.length <= 62 && "singkat",
            a.verse && a.verse.arabic.length > 70 && "panjang",
          ].filter(Boolean);
          return (
            <article
              key={a.href}
              id={`${kind}-${i + 1}`}
              className={classes.join(" ") || undefined}
              data-tombol={buttonOf(i)}
              data-b={a.verse ? `${a.cite}. ${a.verse.translation}` : big}
            >
              {a.verse ? (
                <>
                  <ArabicText>{a.verse.arabic}</ArabicText>
                  <h3 className="arti">{a.verse.translation}</h3>
                </>
              ) : (
                <h3 className="tanya">{big}</h3>
              )}
              {a.cite && <p className="dari">{a.cite}</p>}
              {(a.teaser || (kind === "tafsir" && a.question)) && (
                <p className="cuplik">
                  {kind === "tafsir" && a.question && <em>{a.question}</em>}
                  {a.teaser}
                </p>
              )}
              <p className="ke-artikel">
                <SkyLink href={a.href}>{buttonOf(i)}</SkyLink>
              </p>
            </article>
          );
        })}
      </div>
      <div className="aksi">
        <button type="button" className="arah kiri" aria-label={t("pagination_prev")}>
          <Arrow d="M30 9.5 17 24l13 14.5" shine="M29.4 8.8 17 22.6" />
        </button>
        <SkyLink className="tombol" href={articles[0].href}>
          {buttonOf(0)}
        </SkyLink>
        <button type="button" className="arah kanan" aria-label={t("pagination_next")}>
          <Arrow d="M18 9.5 31 24 18 38.5" shine="M18.6 8.8 31 22.6" />
        </button>
      </div>
      <SkyLink className="buku" href={track.href} aria-hidden="true" tabIndex={-1}>
        <SkyPicture name="buku" width={1120} height={402} alt="" />
      </SkyLink>
      <canvas className="daun" aria-hidden="true" />
      <svg className="lintas" aria-hidden="true">
        <path className="garis" />
        <path className="lari" pathLength={1000} />
        <g className="ikon" />
      </svg>
      <ul className="pilih-ilmu" lang="id" aria-label={t(`hub_${kind}_inside`)} data-kata={t.raw("hub_article_of")}>
        {articles.map((a, i) => (
          <li key={a.href}>
            <button type="button" id={`${kind}-t${i + 1}`} aria-controls={`${kind}-${i + 1}`} data-g={a.drawing}>
              <span>{nameOf(i)}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="sr" role="status" />
    </div>
  );
}

const Arrow = ({ d, shine }: { d: string; shine: string }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path className="b" d={d} />
    <path className="m" d={d} />
    <path className="k" d={shine} />
  </svg>
);
