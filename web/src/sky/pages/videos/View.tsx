import { useLocale, useTranslations } from "next-intl";

import type { MediaVideo } from "@/lib/media-videos";
import { uploadDay, type VideoCard } from "@/lib/video";
import { Arrow } from "@/sky/chrome/Marks";
import { Cover } from "@/sky/Cover";
import { filmOf } from "@/sky/films";
import { SkyLink } from "@/sky/SkyLink";
import { Title } from "@/sky/Title";

import { examples, ON_THE_LINE, searchText } from "./data";
import { VideosScript } from "./VideosScript";

import "./videos.css";

/** So many covers are there from the start; the others load when they come into view. */
const AT_ONCE = 12;

/**
 * Semua video: one stands inside a curved wall of covers. The covers carry their own titles, so there is only the
 * name of the page above them; each link says title, series and what was watched. The script lays them on the wall and moves it; without it they are
 * a grid with the titles below.
 */
export function VideosView({ videos }: { videos: MediaVideo[] }) {
  const t = useTranslations("MediaVideo");
  const locale = useLocale();
  const small = (v: VideoCard) =>
    v.series === "kabar" ? uploadDay(v.published, locale) : (v.about ?? t(`series_${v.series}`));
  const some = videos.length > 0;
  return (
    <>
      <link rel="preconnect" href="https://i.ytimg.com" />
      <section id="awal" className={some ? undefined : "hampa"} aria-labelledby="judul">
        <h1 id="judul" className={some ? "gelar" : "sr"}>
          {t.rich("wall_title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        {some ? (
          <>
            <div className="dinding" id="dinding">
              <ul aria-label={t("count", { count: videos.length })}>
                {videos.map((v, i) => (
                  <li key={v.youtubeId} data-f={v.youtubeId} data-s={v.series}>
                    <Cover video={v} small={small(v)} sizes="(max-width: 759px) 90px, 190px" first={i < AT_ONCE} />
                  </li>
                ))}
              </ul>
            </div>
            <button type="button" className="arah kiri" id="lalu" aria-label={t("to_left")}>
              <Arrow to="left" />
            </button>
            <button type="button" className="arah kanan" id="maju" aria-label={t("to_right")}>
              <Arrow to="right" />
            </button>
            <div className="bawah-dinding">
              <p className="kosong" id="kosong" role="status" />
              <div className="seri" role="group" aria-label={t("filter")}>
                <svg className="lintas" aria-hidden="true">
                  <path className="garis" />
                  <g className="ikon" />
                </svg>
                {ON_THE_LINE.map((s) => (
                  <button key={s} type="button" data-s={s} aria-pressed="false">
                    <span>
                      <Title>{t(`series_${s}`)}</Title>
                    </span>
                  </button>
                ))}
              </div>
              <form role="search" id="cari">
                <label className="sr" htmlFor="q">
                  {t("search")}
                </label>
                <span className="garis-cari">
                  <input
                    id="q"
                    name="q"
                    type="search"
                    autoComplete="off"
                    enterKeyHint="search"
                    maxLength={60}
                    data-ketik={examples(videos).join("|") || t("heading")}
                  />
                </span>
              </form>
            </div>
          </>
        ) : (
          <p className="kosong">{t("empty")}</p>
        )}
      </section>
      <div className="celah tipis" aria-hidden="true" />
      <div className="tepi jaga">
        <p>{t("daily")}</p>
        <p>
          <SkyLink href="/media" className="taut">
            {t("to_media")}
          </SkyLink>
        </p>
        <p className="kecil">{t("ai_note")}</p>
      </div>
      <div className="celah darat-lagi" aria-hidden="true" />
      <VideosScript
        data={{
          films: videos.map(filmOf),
          text: Object.fromEntries(videos.map((v) => [v.youtubeId, searchText(v)])),
          words: {
            found: t.raw("found"),
            nothing: t.raw("nothing"),
            nothing_series: t("nothing_series"),
            resume: t.raw("resume"),
            next: t("next_title"),
            watched: t("watched"),
          },
        }}
      />
    </>
  );
}
