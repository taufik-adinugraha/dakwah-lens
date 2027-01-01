import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture } from "@/sky/SkyPicture";

import "./doa.css";
import { DoaScript } from "./DoaScript";
import type { Lantern } from "./topics";

export type DoaProps = {
  topics: Lantern[];
  /** Every du'a of the library that stands on a topic page, counted once. */
  total: number;
};

/** The one that burns when the page opens. */
const FIRST = "rezeki";

/** A lantern: unlit, with its glass, and the same one burning, which the css brings up. */
function Lamp({ slug }: { slug: string }) {
  const size = { width: 258, height: 420, alt: "", draggable: false };
  return (
    <span className="lt">
      <i className="kaca" />
      <img src="/langit/lentera-padam.webp" {...size} />
      <img className="hidup-l" src={`/langit/lentera-${slug}.webp`} {...size} />
    </span>
  );
}

export function DoaView({ topics, total }: DoaProps) {
  const t = useTranslations("Doa");
  const rich = {
    b: (words: React.ReactNode) => <b className="rona">{words}</b>,
  };
  const first = topics.find((topic) => topic.slug === FIRST) ?? topics[0];
  return (
    <>
      <section id="awal" className="awal-doa" aria-labelledby="judul">
        <h1 id="judul" className="sr">
          {t("title")}
        </h1>
        <div className="gantungan">
          <svg aria-hidden="true">
            <path />
          </svg>
          <ul className="lentera" aria-label={t("needs")}>
            {topics.map((topic, i) => (
              <li
                key={topic.slug}
                style={
                  {
                    "--c": topic.glass,
                    "--ma": `${[5.6, 6.8, 6.1, 7.4, 5.9][i % 5]}s`,
                    "--mu": `-${((i * 1.7) % 6).toFixed(1)}s`,
                  } as CSSProperties
                }
              >
                <SkyLink href={`/doa/${topic.slug}`} draggable={false}>
                  <Lamp slug={topic.slug} />
                  <b>{topic.short}</b>
                  <span className="sr">
                    {topic.name}, {t("count", { n: topic.count })}: {topic.lead}
                  </span>
                </SkyLink>
              </li>
            ))}
          </ul>
        </div>
        <div className="papar-doa">
          <h2
            className="gelar perlu-skrip"
            id="nama-doa"
            aria-live="polite"
            style={{ "--ct": first.ink } as CSSProperties}
          >
            {first.parts[0]}
            <b>{first.parts[1]}</b>
          </h2>
          <p className="baris perlu-skrip">
            <SkyLink className="tombol" id="buka-doa" href={`/doa/${first.slug}`}>
              {t("open", { n: first.count })}
            </SkyLink>
            <a className="taut" id="ke-cari" href="#cari">
              {t("to_search")}
            </a>
          </p>
        </div>
      </section>
      <div className="celah" aria-hidden="true" />
      <section className="cari-doa tepi" id="cari" aria-labelledby="h-cari">
        <h2 className="gelar" id="h-cari">
          {t.rich("for_what", rich)}
        </h2>
        <form className="perlu-skrip" role="search">
          <input
            id="cari-doa"
            type="search"
            name="q"
            data-ketik={t("examples")}
            autoComplete="off"
            enterKeyHint="search"
            maxLength={80}
            aria-label={t("field")}
          />
          <button type="submit" aria-label={t("search")}>
            <svg viewBox="0 0 30 30" aria-hidden="true">
              <path d="M20 20l7 7M22 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0" />
            </svg>
          </button>
        </form>
        <p className="hasil-n" role="status">
          {t("total", { n: total })}
        </p>
        <ul className="hasil" />
        <p className="hasil-lagi" hidden>
          <button type="button" className="taut">
            {t("more")}
          </button>
        </p>
      </section>
      <div className="celah" aria-hidden="true" />
      <section className="ke-kitab tepi">
        <SkyLink href="/kitab">
          <SkyPicture name="kitab-diam" width={869} height={760} alt="" />
          <h2 className="gelar">{t.rich("kitab", rich)}</h2>
        </SkyLink>
      </section>
      <div className="celah darat-lagi" aria-hidden="true" />
      <DoaScript
        data={{
          topics: topics.map(({ slug, parts, ink, count }) => ({
            slug,
            parts,
            ink,
            count,
            open: t("open", { n: count }),
          })),
          words: { found: t.raw("found"), nothing: t("nothing") },
        }}
      />
    </>
  );
}
