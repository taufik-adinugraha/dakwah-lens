import { useTranslations } from "next-intl";

import { Arrow } from "@/sky/chrome/Marks";
import { ArabicText } from "@/sky/ArabicText";
import { SkyLink } from "@/sky/SkyLink";
import type { ThemeName } from "@/lib/library";
import { WithMessages } from "@/sky/messages";
import { SkyPicture } from "@/sky/SkyPicture";

import "./khutbah-kultum.css";
import { libraryPath, SCROLLS, type Scroll, type Shown, type Week } from "./asked";
import { Emblem } from "./Emblem";
import { LibraryScript } from "./LibraryScript";
import { Shelves } from "./Shelves";

export type Script = {
  /** Unique within a week: "hukum-keadilan", "maulid-1448". */
  slug: string;
  theme: string;
  name: string;
  /** Written for an occasion, not for one of the weekly themes. */
  special: boolean;
  href: string;
  title: string | null;
  steps: string[];
  lead: string | null;
  /** How long it is: the longest scroll on the rack is a little thicker. */
  words: number;
  passages: { name: string; chapter: string | null; arabic: string; translation: string | null }[];
};

export type LibraryProps = {
  /** Which of the two hangs on the rack. */
  scroll: Scroll;
  /** Null while nothing is published. */
  week: Week | null;
  /** The address says which week, so a link stays with it. */
  pinned: boolean;
  scripts: Record<Scroll, Script[]>;
  /** The other weeks, newest first. */
  others: Week[];
  /** The library below the rack: what was asked for, and what there is; the themes one can choose. */
  shown: Shown;
  themes: ThemeName[];
};

/** The wax seal of a passage: green for the Qur'an and its commentaries, red for hadith, blue for other kitab. */
const sealOf = (cite: string) =>
  /^(QS\.|Tafsir)/.test(cite) ? "quran" : /^(Sahih|Riyad|Bulugh)/.test(cite) ? undefined : "kitab";

export function LibraryView({ scroll, week, pinned, scripts, others, shown, themes }: LibraryProps) {
  const t = useTranslations("KhutbahKultum");
  const rich = { b: (words: React.ReactNode) => <b className="rona">{words}</b> };
  const address = (kind: Scroll, start?: string) => libraryPath({ kind, week: start ?? null });
  const nameOf = (s: Script) => (s.special ? t("special", { name: s.name }) : s.name);
  const titleOf = (s: Script, k: Scroll) => s.title ?? t(`tab_${k}`);
  const front = scripts[scroll][0];
  // Time runs from left to right, everywhere on the page: the older week hangs on the left, the newer on the right.
  const weeks = others.toSorted((a, b) => a.start.localeCompare(b.start));
  const older = week && weeks.findLast((w) => w.start < week.start);
  const newer = week && weeks.find((w) => w.start > week.start);

  /** Every scroll of the week under its title. The rack takes them from here; it shows their steps and passages when
   *  one is opened, and without scripts these stand here. */
  const scrolls = (k: Scroll) =>
    week &&
    scripts[k].length > 0 && (
      <section className="semua" data-jenis={k} aria-labelledby={`h-${k}`}>
        <h2 className="gelar" id={`h-${k}`}>
          {t.rich("all", { what: t(`noun.${k}`), week: week.now ? t("this_week_short") : week.name, ...rich })}
        </h2>
        <ul className="daftar-naskah">
          {scripts[k].map((s) => (
            <li key={s.slug} data-t={s.slug} data-w={s.words} data-khusus={s.special ? "" : undefined}>
              <SkyLink href={s.href}>
                <Emblem theme={s.theme} special={s.special} />
                <div>
                  <h3>{titleOf(s, k)}</h3>
                  <p className="tema-n">{nameOf(s)}</p>
                </div>
              </SkyLink>
              <div className="rincian">
                {s.steps.length > 0 && (
                  <>
                    <h4>{t("steps_label")}</h4>
                    <ol className="simpul">
                      {s.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </>
                )}
                {s.lead && <p className="pembuka">{s.lead}</p>}
                {s.passages.length > 0 && (
                  <>
                    <h4>{t("daleel_label")}</h4>
                    <ul className="segel">
                      {s.passages.map((p) => (
                        <li key={`${p.name} ${p.chapter ?? ""}`}>
                          <details>
                            <summary className={sealOf(p.name)}>{p.name}</summary>
                            {p.chapter && <ArabicText className="bab">{p.chapter}</ArabicText>}
                            <ArabicText>{p.arabic}</ArabicText>
                            {p.translation && <p>“{p.translation}”</p>}
                          </details>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
    );

  return (
    <>
      <section id="awal" className="awal-rak" aria-labelledby="judul">
        <h1 id="judul" className="gelar">
          {t.rich("title", rich)}
        </h1>
        {week ? (
          <>
            <h2 className="pekan-kini">
              <b className="rona">
                {week.now ? t("this_week", { week: week.name }) : t("week_of", { week: week.name })}
              </b>
            </h2>
            <div className="rak perlu-skrip" hidden={!front}>
              <svg aria-hidden="true">
                <path className="rel belakang" />
                <path className="rel" />
                <path className="tali-g" />
              </svg>
              <ul className="gantung" aria-label={t("rack", { week: week.name })} />
              <button type="button" className="arah kiri" aria-label={t("previous")}>
                <Arrow to="left" />
              </button>
              <button type="button" className="arah kanan" aria-label={t("next")}>
                <Arrow to="right" />
              </button>
              {/* its upper rod is the one that hangs from the rack */}
              <div className="gulung g-rak">
                <div className="lembar">
                  <h3 className="judul-g">{front && titleOf(front, scroll)}</h3>
                  <div className="rinci" inert>
                    <div>
                      <div className="isi-rinci" />
                    </div>
                  </div>
                </div>
                <SkyPicture className="rol" name="rol" width={955} height={149} alt="" />
              </div>
            </div>
            {SCROLLS.map((k) => (
              <div key={k} className="kosong-rak" data-jenis={k} hidden={k !== scroll || scripts[k].length > 0}>
                <p>{t(`empty_week_${k}`, { now: String(week.now), week: week.name })}</p>
                {/* a week without texts: when they come, and the last one that has them */}
                {week.now && <p>{t("comes_out")}</p>}
                {week.now && older && (
                  <p>
                    <SkyLink className="tombol" href={address(k, older.start)}>
                      {t(`last_${k}`, { week: older.name })}
                    </SkyLink>
                  </p>
                )}
              </div>
            ))}
            <div className="bawah-rak">
              {SCROLLS.map((k) => (
                <p key={k} className="baca-g perlu-skrip" data-jenis={k} hidden={k !== scroll || !scripts[k].length}>
                  <SkyLink className="tombol" href={scripts[k][0]?.href ?? "#isi"}>
                    {t(`read_${k}`)}
                  </SkyLink>
                </p>
              ))}
              <nav className="dua-jenis" aria-label={t("tabs_label")}>
                {SCROLLS.map((k) => (
                  <SkyLink
                    key={k}
                    data-j={k}
                    href={address(k, pinned ? week.start : undefined)}
                    aria-current={k === scroll ? "true" : undefined}
                  >
                    <SkyPicture
                      name="rol"
                      width={k === "khutbah" ? 186 : 104}
                      height={k === "khutbah" ? 29 : 16}
                      alt=""
                    />
                    {t(k)}
                  </SkyLink>
                ))}
                {/* the other kinds, further down the page */}
                <a href="#pustaka">
                  <SkyPicture name="kitab-diam" width={869} height={760} alt="" />
                  {t("others")}
                </a>
              </nav>
            </div>
            {[older, newer].map(
              (w) =>
                w && (
                  <SkyLink
                    key={w.start}
                    className={`rak-jauh perlu-skrip ${w === newer ? "kanan" : "kiri"}`}
                    data-pekan={w.start}
                    href={address(scroll, w.start)}
                    aria-label={w.now ? t("now") : t("week_of", { week: w.name })}
                  >
                    <canvas aria-hidden="true" />
                    <span>{w.now ? t("now") : w.name}</span>
                  </SkyLink>
                ),
            )}
            <p className="sr" id="kabar" role="status" />
          </>
        ) : (
          <div className="kosong-rak">
            <p>{t("empty_all")}</p>
            <p>
              <SkyLink className="tombol" href="/briefings">
                {t("to_briefings")}
              </SkyLink>
            </p>
          </div>
        )}
      </section>
      {week && (
        <>
          <div className="celah" aria-hidden="true" />
          <section id="pustaka" className="pustaka tepi" aria-label={t("kinds_label")}>
            <WithMessages names={["KhutbahKultum", "Search"]}>
              <Shelves
                {...shown}
                week={week}
                pinned={pinned}
                weeks={weeks}
                themes={themes}
                scrolls={{ khutbah: scrolls("khutbah"), kultum: scrolls("kultum") }}
              />
            </WithMessages>
          </section>
        </>
      )}
      <p className="jaga tepi">{t("disclaimer")}</p>
      <div className="celah darat-lagi" aria-hidden="true" />
      <LibraryScript />
    </>
  );
}
