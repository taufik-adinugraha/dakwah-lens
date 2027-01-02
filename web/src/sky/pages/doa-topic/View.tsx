import { useFormatter, useTranslations } from "next-intl";

import { ArabicText } from "@/sky/ArabicText";
import type { Lantern } from "@/sky/pages/doa/topics";
import {
  ReadingHead,
  ReadingMarks,
  Sheet,
  SheetEnd,
  useReadingWords,
  type ReadingData,
} from "@/sky/reading/ReadingParts";
import { SkyLink } from "@/sky/SkyLink";

import "@/sky/reading/baca.css";
import "@/sky/reading/dengar.css";
import { DoaTopicScript } from "./DoaTopicScript";
import { openings } from "./openings";

export type DoaTopicProps = {
  topic: Lantern;
  duas: {
    /** Its place on the page; after it those it had when each of its books stood there by itself. */
    anchors: string[];
    arabic: string;
    latin?: string;
    meaning: string;
    /** Where its recording lies, if it has one. */
    voice?: string;
    /** Every place it stands in; `citation` as the kitab page looks it up. */
    sources: { name: string; citation: string }[];
  }[];
  /** All topics, in their order. */
  topics: Lantern[];
  url: string;
};

/** `below`: one of the fifteen at the end of the page (276 KB together), fetched only when somebody gets there. */
const Lamp = ({ slug, className, below }: { slug: string; className?: string; below?: boolean }) => (
  <img
    className={className}
    src={`/langit/lentera-${slug}.webp`}
    width={258}
    height={420}
    alt=""
    loading={below ? "lazy" : undefined}
  />
);

export function DoaTopicView({ topic, duas, topics, url }: DoaTopicProps) {
  const t = useTranslations("Doa");
  const r = useTranslations("Reading");
  const format = useFormatter();
  const next = topics[(topics.findIndex(({ slug }) => slug === topic.slug) + 1) % topics.length];
  const others = topics.filter(({ slug }) => slug !== topic.slug && slug !== next.slug);
  const heads = openings(duas.map((d) => d.meaning));
  const heard = duas.filter((d) => d.voice).length;
  const data: { reading: ReadingData } = {
    reading: {
      ref: `doa/${topic.slug}`,
      url,
      title: topic.name,
      saved: { name: topic.name, payload: { section: t("kind"), theme: topic.short, text: duas[0]?.meaning ?? "" } },
      words: useReadingWords(),
    },
  };

  return (
    <>
      <ReadingHead
        picture={<Lamp className="benda-baca" slug={topic.slug} />}
        kind={<SkyLink href="/doa">{t("title")}</SkyLink>}
        date={t("count", { n: duas.length })}
        title={topic.name}
        parts={topic.parts}
        print
        main={
          // one recording that comes from another topic is no "all"
          heard > duas.length / 2 && (
            <button type="button" className="tombol perlu-skrip" id="dengar-semua" data-henti={t("stop")}>
              {t("listen_all")}
            </button>
          )
        }
        notes={heard ? [t("voice_note")] : []}
      />
      <Sheet contents={[]} end={<SheetEnd>{t("note")}</SheetEnd>}>
        <ol className="naskah doa-b" id="naskah">
          {duas.map((d, i) => (
            <li key={d.anchors[0]} className="doa-d" id={d.anchors[0]}>
              {/* an old link to the same prayer from another book comes out here */}
              {d.anchors.slice(1).map((id) => (
                <span key={id} id={id} />
              ))}
              <div className="atas-d" data-tambahan="">
                <h2 className="untuk-d">
                  {i + 1}. {heads[i]}
                </h2>
                {d.voice && (
                  <button type="button" className="taut dengar-d perlu-skrip" data-suara={d.voice} aria-pressed="false">
                    <span>{t("listen")}</span>
                  </button>
                )}
              </div>
              <ArabicText>{d.arabic}</ArabicText>
              {d.latin && <p className="latin">{d.latin}</p>}
              <p className="arti">“{d.meaning}”</p>
              <div className="alat-d">
                <p className="sumber">
                  {format.list(
                    d.sources.map(({ name, citation }) => (
                      <SkyLink
                        key={name}
                        className="ke-dalil"
                        href={`/kitab?q=${encodeURIComponent(citation)}`}
                        rel="nofollow"
                      >
                        {name}
                      </SkyLink>
                    )),
                  )}
                </p>
                <div className="tombol-d perlu-skrip" data-tambahan="">
                  <button
                    type="button"
                    className="taut salin-d"
                    data-tersalin={r("copied")}
                    data-gagal={r("not_copied")}
                  >
                    {r("copy")}
                  </button>
                  <button
                    type="button"
                    className="taut bagi-d"
                    data-tersalin={r("copied")}
                    data-gagal={r("not_copied")}
                  >
                    {r("share")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Sheet>
      <section className="lanjut-b" aria-labelledby="h-lanjut">
        <h2 id="h-lanjut">{t("next")}</h2>
        <SkyLink className="utama-l" href={`/doa/${next.slug}`}>
          {next.name}
        </SkyLink>
        <ul className="lain-l lentera-l" aria-label={t("others")}>
          {others.map((o) => (
            <li key={o.slug}>
              <SkyLink href={`/doa/${o.slug}`}>
                <Lamp slug={o.slug} below />
                {o.short}
              </SkyLink>
            </li>
          ))}
        </ul>
        <p className="semua-l">
          <SkyLink className="tombol" href="/doa#cari">
            {t("to_search")}
          </SkyLink>
        </p>
      </section>
      <ReadingMarks />
      <DoaTopicScript data={data} />
    </>
  );
}
