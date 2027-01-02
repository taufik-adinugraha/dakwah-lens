import { useFormatter, useTranslations } from "next-intl";

import type { Dzikir } from "@/lib/dzikir";
import { dzikirPath, LAMP, type Time } from "@/lib/dzikir-times";
import { ArabicText } from "@/sky/ArabicText";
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
import "./dzikir.css";
import { DzikirScript } from "./DzikirScript";

export type DzikirProps = { time: Time; list: Dzikir[]; url: string };

const other = (time: Time): Time => (time === "pagi" ? "petang" : "pagi");

const DIGITS = "٠١٢٣٤٥٦٧٨٩";
/** The sign at the end of a verse with its number in it. */
const end = (no: number) => `\u00A0\u06DD${String(no).replace(/\d/g, (d) => DIGITS[Number(d)])}`;

/** The dzikir of one time of the day, in their order. Below them one large bead counts what is read (script.js). */
export function DzikirView({ time, list, url }: DzikirProps) {
  const t = useTranslations("Dzikir");
  const d = useTranslations("Doa");
  const r = useTranslations("Reading");
  const format = useFormatter();
  const name = t(time);
  const then = other(time);
  const data: { reading: ReadingData; time: Time } = {
    time,
    reading: {
      ref: `doa/dzikir-${time}`,
      url,
      title: name,
      saved: { name, payload: { section: d("kind"), theme: name, text: list[0]?.meaning ?? "" } },
      words: useReadingWords(),
    },
  };

  return (
    <>
      <ReadingHead
        picture={<img className="benda-baca" src={`/langit/${LAMP[time]}.webp`} width={258} height={420} alt="" />}
        kind={<SkyLink href="/doa/pagi-petang">{d("title")}</SkyLink>}
        date={t(`${time}_when`)}
        title={name}
        parts={["Dzikir ", name.replace("Dzikir ", "")]}
        print
        main={
          <button type="button" className="tombol perlu-skrip" id="dengar-semua" data-henti={d("stop")}>
            {d("listen_all")}
          </button>
        }
        notes={[t("voice_note")]}
      />
      <Sheet contents={[]} end={<SheetEnd>{t("note")}</SheetEnd>}>
        <ol className="naskah doa-b dzikir" id="naskah">
          {list.map((one, i) => (
            <li key={one.id} className="doa-d" id={one.id} data-kali={one.times}>
              <div className="atas-d">
                <h2 className="untuk-d">
                  {i + 1}. {one.name} <b className="kali">{t("times", { n: one.times })}</b>
                </h2>
                {one.voice.files.length > 0 && (
                  <button
                    type="button"
                    className="taut dengar-d perlu-skrip"
                    data-suara={one.voice.files.join(" ")}
                    data-dari={one.voice.from}
                    data-tambahan=""
                    aria-pressed="false"
                  >
                    <span>{d("listen")}</span>
                  </button>
                )}
              </div>
              {one.when && <p className="kapan">{one.when}</p>}
              {one.verses ? (
                <>
                  {one.verses.opening && <ArabicText className="basmalah">{one.verses.opening}</ArabicText>}
                  <ArabicText className="ayat-d">
                    {one.verses.lines.map(({ no, arabic }) => `${arabic}${no ? end(no) : ""}`).join(" ")}
                  </ArabicText>
                </>
              ) : (
                <>
                  <ArabicText>{one.arabic!}</ArabicText>
                  <p className="latin">{one.latin}</p>
                </>
              )}
              <p className="arti">“{one.meaning}”</p>
              <div className="alat-d">
                <p className="sumber">
                  {one.told}
                  {one.told && one.sources.length > 0 && " "}
                  {one.sources.length > 0 &&
                    format.list(
                      one.sources.map((s) => (
                        <SkyLink
                          key={s.name}
                          className="ke-dalil"
                          href={`/kitab?q=${encodeURIComponent(s.citation)}`}
                          rel="nofollow"
                        >
                          {s.name}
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
        <div className="khatam" id="khatam" hidden>
          <p role="status">{t("done", { time: name.toLowerCase() })}</p>
          <button type="button" className="taut" id="ulang">
            {t("again")}
          </button>
        </div>
      </Sheet>
      <button type="button" className="tasbih" id="biji" hidden data-nama={t("count")}>
        <b>0</b>
        <i />
      </button>
      <section className="lanjut-b" aria-labelledby="h-lanjut">
        <h2 id="h-lanjut">{t(`${then}_when`)}</h2>
        <SkyLink className="utama-l" href={dzikirPath(then)}>
          {t(then)}
        </SkyLink>
        <p className="semua-l">
          <SkyLink className="tombol" href="/doa">
            {t("all")}
          </SkyLink>
        </p>
      </section>
      <ReadingMarks />
      <DzikirScript data={data} />
    </>
  );
}
