import { useTranslations } from "next-intl";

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
import { DoaTopicScript } from "./DoaTopicScript";

export type DoaTopicProps = {
  topic: Lantern;
  duas: {
    anchor: string;
    /** What it is for (topics.ts). */
    needs: string;
    arabic: string;
    latin?: string;
    meaning: string;
    source: string;
    /** As the kitab page looks it up. */
    citation: string;
  }[];
  /** All topics, in their order. */
  topics: Lantern[];
  url: string;
};

const Lamp = ({ slug, className }: { slug: string; className?: string }) => (
  <img className={className} src={`/langit/lentera-${slug}.webp`} width={258} height={420} alt="" />
);

export function DoaTopicView({ topic, duas, topics, url }: DoaTopicProps) {
  const t = useTranslations("Doa");
  const r = useTranslations("Reading");
  const next = topics[(topics.findIndex(({ slug }) => slug === topic.slug) + 1) % topics.length];
  const others = topics.filter(({ slug }) => slug !== topic.slug && slug !== next.slug);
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
      />
      <Sheet contents={[]} end={<SheetEnd>{t("note")}</SheetEnd>}>
        <ol className="naskah doa-b" id="naskah">
          {duas.map((d, i) => (
            <li key={d.anchor} className="doa-d" id={d.anchor}>
              <h2 className="untuk-d" data-tambahan="">
                {/* the same words twice in a row say nothing about the second du'a: only its number, then */}
                {i + 1}.{" "}
                {d.needs === duas[i - 1]?.needs ? <span className="sr">{d.needs}</span> : d.needs}
              </h2>
              <ArabicText>{d.arabic}</ArabicText>
              {d.latin && <p className="latin">{d.latin}</p>}
              <p className="arti">“{d.meaning}”</p>
              <div className="alat-d">
                <p className="sumber">
                  <SkyLink className="ke-dalil" href={`/kitab?q=${encodeURIComponent(d.citation)}`} rel="nofollow">
                    {d.source}
                  </SkyLink>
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
                <Lamp slug={o.slug} />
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
