import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";

import { Below } from "@/sky/Below";
import { Book } from "@/sky/Book";
import { Scroll } from "@/sky/Scroll";
import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture } from "@/sky/SkyPicture";

import { AboutScript } from "./AboutScript";

import "@/sky/styles/buku.css";
import "@/sky/styles/bagian.css";
import "./about.css";

/** The lamps of the halaqah sit in a ring around the book: place on the ring (degrees), and in front of
 *  the book or behind it. */
const LAMPS = [110, 150, 190, 230, 270, 310, 350, 30, 70] as const;

const TEACHERS = [
  {
    key: "supervisor",
    name: "Prof. Dr.-Ing. Ir. Nasruddin, M.Eng.",
    photo: { src: "/langit/guru-nasruddin.webp", width: 275, height: 362 },
    href: "https://eng.ui.ac.id/personnel/nasruddin/",
  },
  {
    key: "supervisor_haidir",
    name: "Ust. Abdullah Haidir, Lc.",
    photo: { src: "/langit/guru-uah.webp", width: 440, height: 573 },
    href: "https://manhajuna.com/",
    // What he does not do is said openly beside his name (owner).
    note: "supervisor_haidir_note",
  },
] as const;

export function AboutView({ donationsOpen }: { donationsOpen: boolean }) {
  const t = useTranslations("About");
  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t.rich("title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <p className="siapa">
          {t("who_line")
            .split(/(?<=\.) /)
            .map((line) => (
              <span key={line}>{line} </span>
            ))}
        </p>
        {/* One sentence about the Group, written by the owner: `group_line` in the messages. Empty until then. */}
        {t("group_line") && <p className="siapa">{t("group_line")}</p>}
        <div className="halaqoh" aria-hidden="true">
          {LAMPS.map((angle, i) => (
            <Lamp key={angle} angle={angle} i={i} />
          ))}
          <SkyPicture className="kitab-tengah" name="kitab" width={600} height={600} alt="" />
        </div>
        <Below to="guru">
          {TEACHERS.map(({ key, photo }) => (
            <img {...photo} alt="" key={key} />
          ))}
          <span>{t("supervisor_title")}</span>
        </Below>
      </section>

      <Gap />
      <section className="kami" id="kami" aria-labelledby="h-kami">
        <h2 className="gelar" id="h-kami">
          {t("who_title")}
        </h2>
        <div className="enam">
          <svg className="lintas" aria-hidden="true">
            <path className="garis" />
            <g className="ikon" />
          </svg>
          <ul className="pilih-enam">
            {(["kampus", "laptop", "kajian"] as const).map((drawing, i) => (
              <li key={drawing}>
                <span data-g={drawing}>
                  <span>{t(`who_${i + 1}`)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <Scroll id="g-cerita" open={t("story_open")}>
          <p>{t("hero_subtitle")}</p>
          <h3>{t("story_title")}</h3>
          <p>{t("story_p1")}</p>
          <p>{t("story_p2")}</p>
          <p>{t("story_p3")}</p>
          <h3>{t("legacy_title")}</h3>
          <p>{t("legacy_body")}</p>
          <h3>{t("daleel_title")}</h3>
          <p>{t("daleel_subtitle")}</p>
        </Scroll>
      </section>

      <Gap />
      <section className="para-guru" id="guru" aria-labelledby="h-guru">
        <h2 className="gelar" id="h-guru">
          {t("supervisor_title")}
        </h2>
        <div className="dua-guru">
          {TEACHERS.map((teacher) => (
            <article className="guru" key={teacher.key}>
              <a
                className="potret"
                href={teacher.href}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={-1}
                aria-hidden="true"
              >
                <img {...teacher.photo} alt="" loading="lazy" />
              </a>
              <h3 className="gelar">{teacher.name}</h3>
              <p className="jabatan">{t(`${teacher.key}_role`)}</p>
              {"note" in teacher && <p className="jujur">{t(teacher.note)}</p>}
              <Scroll id={`g-${teacher.key}`} open={t("supervisor_open")}>
                <p>{t(`${teacher.key}_body`)}</p>
                <p>
                  <a href={teacher.href} target="_blank" rel="noopener noreferrer">
                    {t(`${teacher.key}_profile_link`)}
                  </a>
                </p>
              </Scroll>
            </article>
          ))}
        </div>
      </section>

      <Gap />
      <section className="tiga-amal" id="amal" aria-labelledby="h-amal">
        <h2 className="gelar" id="h-amal">
          {t("deeds_title")}
        </h2>
        <div className="aliran">
          <svg aria-hidden="true" />
          <ul>
            <li data-g="sumur">{t("deed_1")}</li>
            <li data-g="kisah" className="kami-pilih">
              {t("deed_2")}
            </li>
            <li data-g="tangan">{t("deed_3")}</li>
          </ul>
        </div>
      </section>
      <Book
        id="dalil"
        title={t("daleel_heading")}
        items={([1, 2, 3] as const).map((n) => ({
          source: t(`daleel_${n}_source`),
          arabic: t(`daleel_${n}_arabic`),
          translation: t(`daleel_${n}_translation`),
          note: t(`daleel_${n}_note`),
        }))}
      />

      <Gap />
      <section className="ajak" aria-labelledby="h-ajak">
        <h2 className="gelar" id="h-ajak">
          {t("cta_title")}
        </h2>
        <p className="kecil-k">{t("cta_body")}</p>
        <p>
          {donationsOpen ? (
            <SkyLink className="tombol" href="/#donate">
              {t("cta_donate")}
            </SkyLink>
          ) : (
            <SkyLink className="tombol" href="/contact">
              {t("cta_contact")}
            </SkyLink>
          )}
        </p>
      </section>
      <Gap />
      <AboutScript />
    </>
  );
}

const Gap = () => <div className="jeda" aria-hidden="true" />;

function Lamp({ angle, i }: { angle: number; i: number }) {
  const turn = (angle * Math.PI) / 180;
  const x = Math.cos(turn);
  const y = Math.sin(turn);
  const near = (1 + y) / 2;
  return (
    <img
      className="lamp"
      src="/langit/lentera-kuning.webp"
      width={258}
      height={420}
      alt=""
      style={
        {
          "--x": x.toFixed(3),
          "--y": y.toFixed(3),
          "--d": near.toFixed(2),
          "--i": i,
          zIndex: y > 0 ? 3 : 1,
        } as CSSProperties
      }
    />
  );
}
