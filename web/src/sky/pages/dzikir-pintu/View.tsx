import { useTranslations } from "next-intl";

import type { Dzikir } from "@/lib/dzikir";
import { dzikirPath, LAMP, type Time, TIMES } from "@/lib/dzikir-times";
import { SkyLink } from "@/sky/SkyLink";

import "./dzikir-pintu.css";
import { DzikirPintuScript } from "./DzikirPintuScript";

export type DzikirPintuProps = {
  lists: Record<Time, Pick<Dzikir, "id" | "name" | "times">[]>;
  /** Where the du'a of the page that stood here before are now, by their old `#place`. */
  old: Record<string, string>;
};

/** Two lanterns, one for each time. The one of the present light burns and comes first (css alone, by `data-cahaya`). */
export function DzikirPintuView({ lists, old }: DzikirPintuProps) {
  const t = useTranslations("Dzikir");
  return (
    <>
      <section id="awal" className="awal-pintu" aria-labelledby="judul">
        <h1 id="judul" className="gelar">
          {t.rich("heading", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <ul className="pintu">
          {TIMES.map((time) => (
            <li key={time} className={`p-${time}`}>
              <SkyLink href={dzikirPath(time)}>
                <img src={`/langit/${LAMP[time]}.webp`} width={258} height={420} alt="" />
                <b>{t(time)}</b>
                <span>{t(`${time}_when`)}</span>
              </SkyLink>
            </li>
          ))}
        </ul>
      </section>
      <div className="celah" aria-hidden="true" />
      <section className="isi-pintu tepi" aria-label={t("what")}>
        {TIMES.map((time) => (
          <div key={time} className={`p-${time}`}>
            <h2 className="gelar">{t(time)}</h2>
            <ol>
              {lists[time].map((d) => (
                <li key={d.id}>
                  <SkyLink href={`${dzikirPath(time)}#${d.id}`}>{d.name}</SkyLink> <i>{t("times", { n: d.times })}</i>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </section>
      <div className="celah darat-lagi" aria-hidden="true" />
      <DzikirPintuScript data={{ old }} />
    </>
  );
}
