import { useTranslations } from "next-intl";

import type { VideoCard } from "@/lib/video";
import { CoverPicture } from "@/sky/Cover";
import { SkyLink } from "@/sky/SkyLink";

import { MediaScript } from "./MediaScript";

import "./media.css";

/** Galeri Media: the videos and the flyers, each as what it is. The three newest covers and three of our own flyers. */
export function MediaView({ newest, count }: { newest: Pick<VideoCard, "youtubeId" | "shape">[]; count: number }) {
  const t = useTranslations("Media");
  return (
    <>
      <link rel="preconnect" href="https://i.ytimg.com" />
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <ul className="dua">
          <li className="v">
            <SkyLink href="/media/video">
              <span className="kipas" aria-hidden="true">
                {newest.map((v) => (
                  <span key={v.youtubeId}>
                    <CoverPicture video={v} sizes="(max-width: 759px) 90px, 220px" loading="eager" />
                  </span>
                ))}
              </span>
              <h2>{t("video_title")}</h2>
              <small>{count > 0 ? t("video_count", { count }) : t("video_line")}</small>
            </SkyLink>
          </li>
          <li className="f">
            <SkyLink href="/flyers/public">
              <span className="kipas" aria-hidden="true">
                {[2, 1, 5].map((n) => (
                  <span key={n}>
                    <img
                      src={`/langit/flyer-${n}.webp`}
                      width={420}
                      height={420}
                      alt=""
                      draggable={false}
                      decoding="async"
                    />
                  </span>
                ))}
              </span>
              <h2>{t("flyer_title")}</h2>
              <small>{t("flyer_line")}</small>
            </SkyLink>
          </li>
        </ul>
      </section>
      <div className="celah" aria-hidden="true" />
      <MediaScript />
    </>
  );
}
