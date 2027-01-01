import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { ArabicText } from "@/sky/ArabicText";
import { Scroll } from "@/sky/Scroll";
import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture } from "@/sky/SkyPicture";

import { TermsScript } from "./TermsScript";

import "@/sky/styles/buku.css";
import "@/sky/styles/bagian.css";
import "./terms.css";

/** The drawing of each point (engine/ikon.js), in the order of the text. */
const WELCOME = { 1: "kisah", 2: "tentang", 3: "video", 4: "bagi" } as const;
const PLEASE_NOT = { 1: "koin", 2: "berdua", 3: "pena", 4: "laptop", 5: "larang" } as const;

const paper = {
  about: (words: ReactNode) => <SkyLink href="/about">{words}</SkyLink>,
  privacy: (words: ReactNode) => <SkyLink href="/privacy">{words}</SkyLink>,
  contact: (words: ReactNode) => <SkyLink href="/contact">{words}</SkyLink>,
};
const numbers = <K extends string>(o: Record<K, string>) => Object.entries(o) as [K, string][];

/** `updated`: the date of lib/terms-version.ts, written in the reader's language. */
export function TermsView({ updated }: { updated: string }) {
  const t = useTranslations("Terms");
  return (
    <>
      <section id="awal" className="sepakat" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <p className="tgl">{t("hero_last_updated", { date: updated })}</p>
        <div className="naskah apung">
          <SkyPicture name="rol" width={955} height={149} alt="" loading="eager" />
          <p>{t("scroll_words")}</p>
          <SkyPicture name="rol" width={955} height={149} alt="" loading="eager" />
        </div>
      </section>
      <Gap />
      <section className="boleh" id="boleh" aria-labelledby="h-boleh">
        <h2 className="gelar" id="h-boleh">
          {t("welcome_title")}
        </h2>
        <Line>
          {numbers(WELCOME).map(([n, drawing]) => (
            <Point key={n} drawing={drawing} text={`boleh-${n}`} first={n === "1"}>
              {t(`welcome_${n}`)}
            </Point>
          ))}
        </Line>
        <p className="terang petunjuk" aria-live="polite">
          {t("s2_item_1")}
        </p>
      </section>
      <Gap />
      <section className="jangan" id="jangan" aria-labelledby="h-jangan">
        <h2 className="gelar" id="h-jangan">
          {t("please_not_title")}
        </h2>
        <Line dashed>
          {numbers(PLEASE_NOT).map(([n, drawing]) => (
            <Point key={n} drawing={drawing} text={`jangan-${n}`} first={n === "1"}>
              {t(`please_not_${n}`)}
            </Point>
          ))}
        </Line>
        <p className="terang petunjuk" aria-live="polite">
          {t("s3_item_1")}
        </p>
      </section>
      <Gap />
      <section className="asisten" aria-labelledby="h-ai">
        <h2 className="gelar" id="h-ai">
          {t("ai_title")}
        </h2>
        <p className="terang">{t("s4_callout")}</p>
        <Scroll id="g-ketentuan" open={t("open_full")}>
          <FullText updated={updated} />
        </Scroll>
        <ArabicText className="ayat-tutup">{t("closing_arabic")}</ArabicText>
        <p className="arti-tutup">{t("closing_translation")}</p>
        <p className="lanjut">
          <SkyLink href="/about">{t("closing_cta_about")}</SkyLink>
        </p>
      </section>
      <Gap />
      <TermsScript />
    </>
  );
}

/** Things on one line; engine/bagian.js draws the line and the things (`garis`). */
function Line({ dashed, children }: { dashed?: boolean; children: ReactNode }) {
  return (
    <div className={dashed ? "enam putus-putus" : "enam"}>
      <svg className="lintas" aria-hidden="true">
        <path className="garis" />
        <g className="ikon" />
      </svg>
      <ul className="pilih-enam">{children}</ul>
    </div>
  );
}

function Point({
  drawing,
  text,
  first,
  children,
}: {
  drawing: string;
  text: string;
  first: boolean;
  children: string;
}) {
  return (
    <li>
      <button type="button" data-g={drawing} data-isi={text} aria-pressed={first}>
        <span>{children}</span>
      </button>
    </li>
  );
}

/** Every word of the terms, on the scroll. The things above show their own point from here. */
function FullText({ updated }: { updated: string }) {
  const t = useTranslations("Terms");
  return (
    <>
      <h3>{t("badge")}</h3>
      <p>{t("hero_subtitle")}</p>
      <p>{t("hero_last_updated", { date: updated })}</p>
      <h3>{t("preamble_lede")}</h3>
      <p>{t("preamble_p1")}</p>
      <p>{t("preamble_p2")}</p>
      <p>{t.rich("preamble_p3", paper)}</p>
      <h3>{t("s1_title")}</h3>
      <p>{t("s1_body")}</p>
      <h3>{t("s2_title")}</h3>
      <ul>
        {numbers(WELCOME).map(([n]) => (
          <li key={n} id={`boleh-${n}`}>
            {t(`s2_item_${n}`)}
          </li>
        ))}
      </ul>
      <h3>{t("s3_title")}</h3>
      <ul>
        {numbers(PLEASE_NOT).map(([n]) => (
          <li key={n} id={`jangan-${n}`}>
            {t(`s3_item_${n}`)}
          </li>
        ))}
      </ul>
      <h3>{t("s4_title")}</h3>
      <p>{t("s4_p1")}</p>
      <p>{t("s4_p2")}</p>
      <p>
        <strong>{t("s4_callout")}</strong>
      </p>
      <h3>{t("s5_title")}</h3>
      <p>{t("s5_p1")}</p>
      <p>{t("s5_p2")}</p>
      <h3>{t("s6_title")}</h3>
      <p>{t("s6_p1")}</p>
      <p>{t.rich("s6_p2", paper)}</p>
      <h3>{t("s7_title")}</h3>
      <p>{t("s7_body")}</p>
      <h3>{t("s8_title")}</h3>
      <p>{t.rich("s8_body", paper)}</p>
      <p>{t("closing_body")}</p>
    </>
  );
}

const Gap = () => <div className="jeda" aria-hidden="true" />;
