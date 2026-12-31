import { Fragment } from "react";
import { useLocale, useTranslations } from "next-intl";

import { ATLAS_URL } from "@/lib/atlas";
import type { MediaVideo } from "@/lib/media-videos";
import { nextVideos } from "@/lib/next-video";
import { SITE_URL } from "@/lib/seo";
import { uploadDay, videoPath, watchUrl } from "@/lib/video";
import type { VideoText } from "@/lib/video-texts";
import { address } from "@/sky/address";
import { Cover, CoverPicture } from "@/sky/Cover";
import { filmOf } from "@/sky/films";
import { arrange } from "@/sky/reading/arrange";
import {
  ReadingMarks,
  Sheet,
  SheetEnd,
  Sizes,
  useReadingNames,
  useReadingWords,
  type ReadingData,
} from "@/sky/reading/ReadingParts";
import { ReadingText } from "@/sky/reading/ReadingText";
import { SkyLink } from "@/sky/SkyLink";

import "@/sky/reading/baca.css";
import "./video.css";
import { journey, sourceParts } from "./data";
import { VideoScript } from "./VideoScript";

/** The four pictures on the line: the drawing of each (engine/ikon.js). */
const TOOLS = { all: "dinding", about: "kisah", share: "bagi", watched: "centang" } as const;
const NEXT = 3;

/**
 * One video: its cover alone in the sky. Pressed, the lights go out and the cover becomes the screen; nothing but the cover
 * comes from YouTube before that. What it is about stands on the back of the cover. Below, on the quiet sheet of the reading
 * pages, all that is said in it, with the Arabic and the sources; then where on the Earth it happened, and the next ones.
 * Without scripts the page says all of it as text, and the video is a link to YouTube.
 */
export function VideoView({
  video,
  videos,
  text,
}: {
  video: MediaVideo;
  videos: MediaVideo[];
  text: VideoText | null;
}) {
  const t = useTranslations("MediaVideo");
  const locale = useLocale();
  const way = journey(video);
  const wide = video.shape === "wide";
  const nf = new Intl.NumberFormat(locale);
  const names = useReadingNames();
  const readingWords = useReadingWords();
  const series = video.about ?? t(`series_${video.series}`);
  const next = nextVideos(videos, {}, { current: video.youtubeId }).slice(0, NEXT);
  const words = {
    play: t("play"),
    close: t("close"),
    resume: t.raw("resume"),
    watched: t("watched"),
    share: t("share"),
    copied: t("copied"),
    copy_failed: t("copy_failed"),
    go_on: t("continue"),
    next: t("next_title"),
  };
  const reading: ReadingData | null = text && {
    ref: videoPath(video.youtubeId).slice(1),
    url: `${SITE_URL}${address(videoPath(video.youtubeId), locale)}`,
    title: video.title,
    saved: { name: video.title, payload: { section: t("heading"), theme: series, text: video.blurb } },
    words: readingWords,
  };
  return (
    <>
      <link rel="preconnect" href="https://i.ytimg.com" />
      <section id="awal" className={wide ? "lebar" : undefined} aria-labelledby="judul">
        <h1 id="judul" lang="id">
          {video.title}
        </h1>
        <svg className="lintas" aria-hidden="true">
          <path className="garis" />
          <g className="ikon" />
        </svg>
        <ul className="alat-film">
          <li data-g={TOOLS.all}>
            <SkyLink href="/media/video">
              <span>{t("all_videos")}</span>
            </SkyLink>
          </li>
          <li data-g={TOOLS.about}>
            <button type="button" id="isinya" aria-expanded="false" aria-controls="belakang">
              <span>{t("about")}</span>
            </button>
          </li>
          <li data-g={TOOLS.share}>
            <button type="button" id="bagi">
              <span>{t("share")}</span>
            </button>
          </li>
          <li data-g={TOOLS.watched}>
            <button type="button" id="nonton" aria-pressed="false">
              <span>{t("watched_mark")}</span>
            </button>
          </li>
        </ul>
        <div className="gelap" aria-hidden="true" />
        <div className="sampul" id="sampul">
          <div className="badan">
            <button type="button" className="muka" id="muka" aria-label={t("play_this", { title: video.title })}>
              <CoverPicture video={video} sizes="(max-width: 759px) 60vw, 360px" fetchPriority="high" />
            </button>
            <div className="belakang" id="belakang">
              <p className="asal">
                {series} <br />
                {uploadDay(video.published, locale)}
              </p>
              {video.blurb && (
                <p className="uraian" lang="id">
                  {video.blurb}
                </p>
              )}
              {text && (
                <p>
                  <a className="ke-teks" href="#teks">
                    {t("read")}
                  </a>
                </p>
              )}
              {video.place && !way && (
                <p>
                  <a href={`${ATLAS_URL}#${video.place.id}`}>{t("atlas_place", { place: video.place.name })}</a>
                </p>
              )}
              <p className="jaga">{t("ai_note")}</p>
              <a className="yt" href={watchUrl(video)} target="_blank" rel="noopener noreferrer">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#ff0033"
                    d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.87.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81z"
                  />
                  <path fill="#fff" d="M9.6 8.4 15.8 12l-6.2 3.6z" />
                </svg>
                <span>{t("watch_on_youtube")}</span>
              </a>
            </div>
          </div>
          <div className="layar" id="layar" />
          <div className="akhir" id="akhir" tabIndex={-1} hidden>
            <p className="akhir-kata">{t("next_title")}</p>
            <a className="akhir-film" href={address("/media/video", locale)}>
              {next[0] && <CoverPicture video={next[0]} sizes="180px" loading="lazy" />}
              <span lang="id" />
              <b className="tombol">{t("watch")}</b>
            </a>
            <p className="akhir-habis" hidden>
              {t("next_none")}
            </p>
            <button type="button" className="taut" id="ulang">
              {t("replay")}
            </button>
          </div>
        </div>
        <p className="aksi-putar">
          <button className="tombol" type="button" id="putar">
            {t("play")}
          </button>
        </p>
        <p className="sr" id="kabar" role="status" />
      </section>

      {text && (
        <Sheet
          contents={[]}
          end={
            <SheetEnd>
              {t("ai_note")} {video.topics?.includes("tubuh") && t("health_note")}
            </SheetEnd>
          }
        >
          <header className="kepala-t" id="teks" lang="id">
            {/* On paper, where the cover is gone. */}
            <p className="cetak">dakwah-lens.id</p>
            <h2 className="gelar">
              <span className="sr">{t("full_text")}: </span>
              {video.title}
            </h2>
            <Sizes />
          </header>
          <div lang="id">
            <ReadingText reading={arrange(text.text, "kisah", names)} names={names} name={video.title} />
            {text.sources.length > 0 && (
              <section className="naskah pisah pisah-3 sumber-t" aria-label={t("sources")}>
                {text.sources.map(({ name, lines }) => (
                  <Fragment key={name}>
                    <h3>{name}</h3>
                    <ul>
                      {lines.map((line, i) => (
                        <li key={i}>
                          {typeof line === "string" ? (
                            <Sources>{line}</Sources>
                          ) : (
                            <a href={line.url} target="_blank" rel="noopener nofollow">
                              {line.text}
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  </Fragment>
                ))}
              </section>
            )}
          </div>
        </Sheet>
      )}

      {way && (
        <section className="tempat-film" id="di-bumi" aria-labelledby="h-kota">
          <div className="bola" id="bumi" />
          <canvas className="jalur" aria-hidden="true" />
          <div className="kata">
            <h2 className="gelar" id="h-kota">
              {way.told ? t("way", { from: way.from.name, to: way.name }) : way.name}
            </h2>
            <p className="jarak-km" id="jarak">
              <small>{t(way.told === "more_than" ? "more_than" : "about_km")}</small> <b>{nf.format(way.km)} km</b>{" "}
              {!way.told && <span>{t("from_place", { place: way.from.name })}</span>}
            </p>
            <p>
              <a className="tombol" href={`${ATLAS_URL}#${way.id}`} aria-label={t("atlas_place", { place: way.name })}>
                {t("atlas_open")}
              </a>
            </p>
          </div>
        </section>
      )}

      <section className="berikut" aria-labelledby="h-berikut">
        <h2 className="gelar" id="h-berikut">
          {t("next_title")}
        </h2>
        <ol className="tiga" id="daftar">
          {next.map((v) => (
            <li key={v.youtubeId}>
              <Cover video={v} sizes="(max-width: 759px) 110px, 236px" />
            </li>
          ))}
        </ol>
        <p className="habis" id="habis" hidden={next.length > 0}>
          {t("next_none")}
        </p>
      </section>
      <div className="celah darat-lagi" aria-hidden="true" />
      {text && <ReadingMarks />}
      <VideoScript
        data={{
          reading,
          id: video.youtubeId,
          films: videos.map(filmOf),
          paths: address(videoPath(""), locale),
          way: way && {
            ...way,
            says: t("globe", {
              place: way.name,
              far: `${t(way.told === "more_than" ? "more_than" : "about_km")} ${nf.format(way.km)}`,
              from: way.from.name,
            }),
          },
          words,
        }}
      />
    </>
  );
}

/** A line of sources: each verse and hadith our kitab library can open leads there. */
const Sources = ({ children }: { children: string }) =>
  sourceParts(children).map(({ text, kitab }, i) =>
    kitab ? (
      <SkyLink key={i} href={`/kitab?q=${encodeURIComponent(kitab)}`} rel="nofollow">
        {text}
      </SkyLink>
    ) : (
      text
    ),
  );
