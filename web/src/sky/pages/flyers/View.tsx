import { useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";
import { ThemePicture } from "@/sky/SkyPicture";

import { shortName } from "../briefings/names";
import type { Flyer } from "./data";
import { FlyersScript } from "./FlyersScript";

import "@/sky/styles/alat.css";
import "@/sky/styles/grafik.css";
import "./flyers.css";

const Arrow = ({ d }: { d: string }) => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path className="b" d={d} />
    <path className="m" d={d} />
    <path className="k" d={d} />
  </svg>
);
const LEFT = "M29 11 16 24 29 37";
const RIGHT = "M19 11 32 24 19 37";

/**
 * The flyers hang on a rope: one row to pull, and below it all of them. Each sheet carries its message as text until its
 * picture has arrived: the first time a flyer is asked for, the server draws it (lib/flyer/keep.ts).
 */
export function FlyersView({
  flyers,
  month,
  months,
}: {
  flyers: Flyer[];
  /** "2026-12"; null: the newest edition. */
  month: string | null;
  months: { key: string; name: string }[];
}) {
  const t = useTranslations("Flyers");
  const topics = [...new Map(flyers.map((flyer) => [flyer.topic, flyer.theme]))];
  const title = (
    <h1 className="gelar" id="judul">
      {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
    </h1>
  );
  const chooseMonth = months.length > 0 && (
    <form className="ket pilih-bulan" method="get">
      <label>
        <span className="sr">{t("filter_month")}</span>
        <select id="bulan" name="month" defaultValue={month ?? ""} autoComplete="off">
          <option value="">{t("pager_latest_week")}</option>
          {months.map(({ key, name }) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <button className="tanpa-skrip">{t("show")}</button>
    </form>
  );
  if (flyers.length === 0)
    return (
      <>
        <section id="awal" aria-labelledby="judul">
          {title}
          <div className="hampa">
            <p>
              {t("empty_public_title")} {t("empty_public_body")}
            </p>
            {month && chooseMonth}
            <SkyLink className="tombol" href="/briefings">
              {t("to_briefings")}
            </SkyLink>
          </div>
        </section>
        <div className="jeda" aria-hidden="true" />
        <FlyersScript />
      </>
    );

  return (
    <>
      <section id="awal" aria-labelledby="judul">
        {title}
        <p className="ket">{t("subtitle_public")}</p>
        <div className="pilih-jenis" id="jenis" />
        <div className="jemuran" id="jemuran" role="group" aria-label={t("rope")}>
          <svg className="tali" aria-hidden="true">
            <path className="ty" />
            <path className="tb" />
            <path className="tp" />
          </svg>
          <ul id="gantung">
            {flyers.map((flyer) => (
              <li key={flyer.full}>
                <a
                  href={flyer.full}
                  aria-label={`${flyer.name}. ${flyer.kind}, ${flyer.topic}`}
                  draggable={false}
                >
                  <span className="kertas" aria-hidden="true">
                    {flyer.name}
                  </span>
                  <img alt="" width={540} height={540} decoding="async" draggable={false} />
                  <noscript>
                    <img src={flyer.small} alt="" width={540} height={540} loading="lazy" />
                  </noscript>
                  <span className="jp" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
          <button type="button" className="arah kiri" aria-label={t("previous")}>
            <Arrow d={LEFT} />
          </button>
          <button type="button" className="arah kanan" aria-label={t("next")}>
            <Arrow d={RIGHT} />
          </button>
          <p className="kosong" id="kosong" hidden>
            {t("filter_empty")}
          </p>
        </div>
        <p className="nama-t" id="nama-t" aria-live="polite" />
        <ul className="tema-b" id="tema" aria-label={t("pick_topic")}>
          {topics.map(([topic, theme]) => (
            <li key={topic}>
              <button type="button" data-t={topic} aria-pressed="false" aria-label={topic}>
                <ThemePicture slug={theme} alt="" width={80} height={80} />
                <b>{shortName(topic)}</b>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="semua" aria-labelledby="h-semua">
        <h2 className="gelar" id="h-semua">
          {t.rich("count", { n: flyers.length, count: (number) => <span id="berapa">{number}</span> })}
        </h2>
        {chooseMonth}
        <div id="baris" />
        <p className="deret">
          <button type="button" className="tombol" id="lagi" hidden>
            {t("more")}
          </button>
        </p>
        <p className="kecil">{t("ai_note")}</p>
      </section>
      <div className="jeda" aria-hidden="true" />

      <dialog className="lihat" id="lihat" aria-labelledby="l-judul">
        <div className="l-isi">
          <div className="l-gb">
            <img id="l-gb" width={1080} height={1080} alt="" />
          </div>
          <div className="l-ket">
            <img className="l-benda" id="l-benda" alt="" width={120} height={120} />
            <h2 className="gelar" id="l-judul">
              {flyers[0].name}
            </h2>
            <p id="l-asal" />
            <p className="deret">
              <a className="tombol" id="l-unduh" href={flyers[0].full} download={flyers[0].file}>
                {t("result_download")}
              </a>
              <button type="button" className="tombol putih bagi-d" id="l-bagi">
                {t("share")}
              </button>
            </p>
            <p className="l-kabar" id="l-kabar" role="status" />
          </div>
        </div>
        <button type="button" className="arah kiri" aria-label={t("previous")}>
          <Arrow d={LEFT} />
        </button>
        <button type="button" className="arah kanan" aria-label={t("next")}>
          <Arrow d={RIGHT} />
        </button>
        <button type="button" className="tutup-l" aria-label={t("result_close")}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 5 19 19M19 5 5 19" />
          </svg>
        </button>
      </dialog>

      <FlyersScript
        data={{
          flyers,
          words: { all: t("filter_all"), kind: t("filter_type"), pick: t("pick_topic"), copied: t("copied") },
        }}
      />
    </>
  );
}
