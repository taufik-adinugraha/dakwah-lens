import type { CSSProperties, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { shareUrl, whatsappHref, pageUrl } from "@/lib/share";
import { batchOrder, parseBatchId } from "@/lib/kosakata-path-core";
import { conceptHref, conceptIndexHref, creditsHref, introHref, kosakataBatchHref, kosakataHref, kosakataWordHref, quranHref } from "@/lib/routes";
import { mainSiteHref } from "@/lib/mainSite";
import { openTanwin } from "@/sky/arabic";
import { ArabicText } from "@/sky/ArabicText";
import { SkyPicture } from "@/sky/SkyPicture";

import type { FrontData } from "./data";
import { Jar, Paints } from "./Jar";
import { arabicNumber, star, tree } from "./shapes";
import { Whole } from "./Whole";

/** The Belajar video (owner 2026-11-27: "show belajar video"): "Berapa Kata di Dalam Al-Qur'an?" (2:13, vertical).
 *  A link in a new tab: the module's CSP allows no frames, and nothing here loads from YouTube until asked. */
const VIDEO = "https://www.youtube.com/shorts/69AP9M8Kxd0";

/** The concept the tree opens on, with the question of its own that the page asks about it. */
const FIRST_CONCEPT = "huruf-jar";

/** Ba with fathah, kasrah, dhammah: the vowel signs lesson zero starts with. By code point, so that no
 *  Arabic is typed here. */
const BA = ["\u064E", "\u0650", "\u064F"].map((sign) => `\u0628${sign}`);

export type FrontPageProps = {
  data: FrontData;
  /** Surahs not published yet, and Ayat Kursi: their short names. */
  coming: readonly string[];
  /** The Kosakata section: not on the English page while its list is hidden there (lib/features.ts). */
  vocabulary: { path: boolean } | null;
  /** Ilmu Waris, only while its switch is on. */
  waris: { href: string; title: string; chip: string } | null;
};

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const words = (list: readonly string[], delays: boolean) =>
  list.map((w, i) => (
    <i key={i} style={delays ? ({ "--n": i } as CSSProperties) : undefined}>
      {openTanwin(w)}
    </i>
  ));

/**
 * The front page of Belajar (approved design of 2026-12-29): three things in the sky, and the one chosen
 * comes to the middle. Below it the same three, larger: the seven ayat as a line of stars, the words that
 * fill a jar, and the tree of the grammar. Everything it says stands in the page without a script too:
 * the things lead to their part, the stars and the leaves to their lesson.
 */
export function FrontPage({ data, coming, vocabulary, waris }: FrontPageProps) {
  const t = useTranslations("Front");
  const ts = useTranslations("Share");
  const th = useTranslations("Hub");
  const tf = useTranslations("Footer");
  const tz = useTranslations("Settings");
  const locale = useLocale();
  const to = (path: string) => `/belajar/${locale}${path}`;

  const { ayat, surah } = data;
  // "Mulai" begins at once: the first cards of the path, or the first word while the path is not listed. Never a map
  // or a list, where the next step has to be looked for.
  const begin = parseBatchId(batchOrder(data.batches)[0]);
  const kosakata = vocabulary && to(vocabulary.path ? kosakataBatchHref(begin.level, begin.batch) : kosakataWordHref(1));
  const { leaves, fibres, branches } = tree(data.concepts);
  const count = { nahwu: data.concepts.filter((c) => c.kind !== "sharaf").length, sharaf: data.concepts.filter((c) => c.kind === "sharaf").length };

  const things: { key: string; part: string; name: string; picture: ReactNode; rising: readonly string[]; line: string; cta: string; href: string }[] = [
    {
      key: "quran",
      part: "#fatihah",
      name: surah.name,
      picture: <SkyPicture name="mushaf" width={538} height={466} alt="" />,
      rising: data.opening,
      line: t("quran_line", { surah: surah.name }),
      cta: t("start_ayah", { n: 1 }),
      href: to(ayat[0].href),
    },
    {
      key: "tata",
      part: "#tata",
      name: t("grammar"),
      picture: <SkyPicture name="balok" width={600} height={600} alt="" />,
      rising: data.root.words,
      line: t("grammar_line"),
      cta: t("see_answer"),
      href: to(conceptHref(FIRST_CONCEPT)),
    },
  ];
  if (kosakata) {
    things.push({
      key: "kata",
      part: "#kosakata",
      name: t("words"),
      picture: <Jar id="kecil" words={data.jarWords} percent={data.levels[0].percent} seed={68} />,
      rising: data.words.slice(0, 4).map((w) => w.ar),
      line: t("words_line"),
      cta: t("start_words", { n: data.levels[0].words }),
      href: kosakata,
    });
  }

  const stars = [
    { key: "0", mark: BA[0], label: t("primer"), ar: BA.join(" "), text: t("primer_body"), href: to(introHref()), cta: t("primer_start") },
    ...ayat.map((a) => ({ key: String(a.n), mark: arabicNumber(a.n), label: t("ayah", { n: a.n }), ar: a.ar, text: a.text, href: to(a.href), cta: t("start_ayah", { n: a.n }) })),
  ];

  const page = pageUrl(locale, "/");
  return (
    <>
      <Paints />
      <section id="awal" aria-labelledby="judul">
        <h1 id="judul" className="sr">
          {t("title")}
        </h1>
        <ul className="tiga-benda">
          {things.map(({ key, part, name, picture, rising, line, cta, href }, i) => (
            <li key={key}>
              <a className="benda-b" href={part} data-k={key} data-p={i === 0 ? 0 : i === 1 ? 1 : -1} data-line={line} data-cta={cta} data-u={href}>
                <span className="apung" style={{ "--ma": ["7.2s", "6.4s", "7.8s"][i], "--mu": `${i * -2}s` } as CSSProperties}>
                  {picture}
                </span>
                <span className="terbit" aria-hidden="true" lang="ar" dir="rtl">
                  {words(rising, true)}
                </span>
                <b>{name}</b>
              </a>
            </li>
          ))}
        </ul>
        <div className="papar" aria-live="polite">
          <h2 className="gelar" id="nama">
            <Whole>{things[0].line}</Whole>
          </h2>
          <p>
            <a className="tombol" id="buka" href={things[0].href}>
              {things[0].cta}
            </a>
          </p>
        </div>
      </section>
      <div className="celah tipis" aria-hidden="true" />

      <section className="fatihah" id="fatihah" aria-labelledby="h-fatihah">
        <h2 className="gelar tepi" id="h-fatihah">
          <Whole>{surah.name}</Whole>
        </h2>
        <div className="gugus" id="gugus">
          <svg className="garis-bintang" aria-hidden="true">
            <path />
            <path className="lari" />
          </svg>
          <ol>
            {stars.map((s) => (
              <li key={s.key}>
                <a href={s.href} aria-label={s.label} data-ar={openTanwin(s.ar)} data-t={s.text} data-b={s.cta}>
                  <svg viewBox="0 0 52 52" aria-hidden="true">
                    <path d={star()} />
                  </svg>
                  <span className="ar" lang="ar" aria-hidden="true">
                    {s.mark}
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <div className="tempat-ayat">
          <div className="ayat-besar tepi" id="ayat-besar" aria-live="polite">
            <ArabicText id="ay-ar">{ayat[0].ar}</ArabicText>
            <p className="terj" id="ay-t">
              <Whole>{ayat[0].text}</Whole>
            </p>
            <p>
              <a className="tombol" id="ay-b" href={to(ayat[0].href)}>
                {t("start_ayah", { n: 1 })}
              </a>
            </p>
          </div>
          <p className="tepi lain">
            <a className="taut" href={to(quranHref())}>
              {t("all_lessons")}
            </a>
            {coming.length > 0 && (
              <span className="kecil">
                {t("coming")}:{" "}
                {coming.map((name, i) => (
                  <span key={name}>
                    <span className="u">{name}</span>
                    {i < coming.length - 1 && ", "}
                  </span>
                ))}
              </span>
            )}
          </p>
        </div>
      </section>
      <div className="celah tipis" aria-hidden="true" />

      {kosakata && (
        <>
          <section className="kosakata" id="kosakata" aria-labelledby="h-kosakata">
            <h2 className="gelar tepi" id="h-kosakata">
              <Whole>{t("words_line")}</Whole>
            </h2>
            <ul className="sepuluh" aria-label={t("ten_words")}>
              {data.words.map((w, i) => (
                <li key={w.rank} style={{ "--n": i } as CSSProperties}>
                  <button type="button" data-r={w.rank}>
                    <span className="ar" lang="ar">
                      {openTanwin(w.ar)}
                    </span>
                    <span className="arti">{w.meaning}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="kenal-n" id="kenal-n" aria-live="polite" />
            <div className="isi-toples tepi">
              <div className="t-besar">
                <Jar id="besar" words={data.jarWords} percent={97} seed={40} pull />
              </div>
              <div id="g-kata" aria-label={t("graph")}>
                <ul className="tanpa-skrip">
                  {data.levels.map((l) => (
                    <li key={l.n}>
                      {t("level", { n: l.words })}: <b>{t("percent", { p: Math.round(l.percent * 10) / 10 })}</b>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="tepi" id="s-kata" />
            <p className="tepi mulai-kata">
              <a className="tombol" id="kata-b" href={kosakata}>
                {t("start_words", { n: data.levels[0].words })}
              </a>
            </p>
            <p className="tepi lain">
              {/* ?hal=1: while the path is listed, the bare address opens the path (src/proxy.ts) */}
              <a className="taut" href={`${to(kosakataHref())}?hal=1`}>
                {t("all_words", { n: data.totalWords })}
              </a>
              <a className="taut" href={VIDEO} target="_blank" rel="noopener noreferrer" data-hub-video="">
                {th("video_cta")}
                <span className="sr"> {th("video_where")}</span>
              </a>
            </p>
          </section>
          <div className="celah tipis" aria-hidden="true" />

          <section className="kursi tepi" id="kursi" aria-labelledby="h-kursi">
            <h2 className="gelar" id="h-kursi" data-known={t("verse_title_known")}>
              <Whole>{t("verse_title")}</Whole>
            </h2>
            <div className="ayat-kursi" dir="rtl" lang="ar" id="ayat-kursi">
              {data.verse.words.map((w, i) => {
                const ar = <span className="ar">{openTanwin(w.ar)}</span>;
                const known = { "data-k": w.rank ?? undefined, "data-g": w.batch ?? undefined };
                return w.meaning ? (
                  <button key={i} type="button" className="tk" {...known}>
                    {ar}
                    <span className="arti" dir="ltr" lang={locale}>
                      {w.meaning}
                    </span>
                  </button>
                ) : (
                  <span key={i} className="tk" {...known}>
                    {ar}
                  </span>
                );
              })}
            </div>
            <p className="kecil">{t("verse_ref")}</p>
            <details>
              <summary className="buka">{t("verse_translation")}</summary>
              <p className="terj">
                <Whole>{data.verse.text}</Whole>
              </p>
            </details>
          </section>
          <div className="celah tipis" aria-hidden="true" />
        </>
      )}

      <section className="tata-b" id="tata" aria-labelledby="h-tata">
        <div className="pohon" id="pohon">
          <svg className="cabang" viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true">
            <path className="akar" d="M272 496C258 512 226 514 214 540M300 500V540M328 496C342 512 374 514 386 540" />
            <path className="serat" d={fibres} />
            {branches.map((b, i) => (
              <path key={i} d={b.d} style={{ "--w": b.w } as CSSProperties} />
            ))}
          </svg>
          <ul className="daun">
            {leaves.map(({ concept: c, left, top, turn }) => {
              const first = c.id === FIRST_CONCEPT;
              return (
                <li key={c.id} style={{ left, top, "--s": `${turn}deg` } as CSSProperties}>
                  <a
                    className={c.kind === "sharaf" ? "sharaf" : "nahwu"}
                    href={to(conceptHref(c.id))}
                    data-id={c.id}
                    data-title={first ? t("grammar_line") : c.name}
                    data-note={first ? c.name : capital(c.note)}
                    data-b={first ? t("see_answer") : t("open_lesson")}
                    aria-label={c.note ? `${c.name}: ${c.note}` : c.name}
                    aria-current={first ? "true" : undefined}
                  >
                    <svg viewBox="0 0 44 24" aria-hidden="true">
                      <path d="M1 12C10 1 28 -1 43 12C28 25 10 23 1 12Z" />
                      <path className="urat" d="M3 12H36" />
                    </svg>
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="akar-huruf ar" lang="ar" aria-hidden="true">
            {words(data.root.letters, false)}
          </p>
        </div>
        <div className="kata-pohon">
          <h2 className="gelar" id="h-tata" aria-live="polite">
            {t("grammar_line")}
          </h2>
          <p className="sub" id="sub-tata">
            {data.concepts.find((c) => c.id === FIRST_CONCEPT)?.name}
          </p>
          <p>
            <a className="tombol" id="tata-b" href={to(conceptHref(FIRST_CONCEPT))}>
              {t("see_answer")}
            </a>
          </p>
          <p className="warna-daun">
            <a href={to(conceptIndexHref())}>
              <span className="nahwu">
                <b>{count.nahwu}</b> Nahwu
              </span>
              <span className="sharaf">
                <b>{count.sharaf}</b> Sharaf
              </span>
            </a>
          </p>
          <p>
            <a className="taut" href={to(conceptIndexHref())}>
              {t("all_concepts")}
            </a>
          </p>
        </div>
      </section>

      <section className="akhir-b tepi" aria-label={t("more")}>
        <p className="kecil jaga">{tf("disclaimer")}</p>
        <div className="pintu">
          <a className="taut" href={to(creditsHref())}>
            {tf("credits")}
          </a>
          <p data-main-site="hub">
            <a className="taut" href={mainSiteHref(locale, "home", "hub")}>
              <Whole>{t("bridge")}</Whole>
            </a>
          </p>
          {waris && (
            <p className="waris">
              <a className="taut" href={to(waris.href)}>
                {waris.title}
              </a>{" "}
              <span className="kecil">{waris.chip}</span>
            </p>
          )}
          {kosakata ? null : (
            <a className="taut" href={VIDEO} target="_blank" rel="noopener noreferrer" data-hub-video="">
              {th("video_cta")}
              <span className="sr"> {th("video_where")}</span>
            </a>
          )}
          {/* The device's own share sheet where there is one (front.js); without a script this opens. */}
          <details className="bagi" data-share="" data-text={ts("hub_text")} data-url={shareUrl(page, "share")}>
            <summary className="taut" data-share-toggle="">
              {ts("button")}
            </summary>
            <div data-share-panel="" role="group" aria-label={ts("panel")}>
              <a className="taut" href={whatsappHref(ts("hub_text"), page)} target="_blank" rel="noopener noreferrer" data-share-whatsapp="">
                {ts("whatsapp")}
              </a>
              <button className="taut" type="button" data-share-copy="">
                {ts("copy")}
              </button>
              <p role="status" className="kecil" data-share-status="" data-done={ts("copied")} data-manual={ts("copy_manual")} />
            </div>
          </details>
        </div>
        <div className="kendali huruf" role="group" aria-label={tz("group_label")}>
          {(["normal", "besar", "sangat-besar"] as const).map((size) => (
            <button key={size} type="button" data-size={size} aria-label={tz(`size_${size.replace("-", "_") as "normal" | "besar" | "sangat_besar"}`)} aria-pressed={size === "normal"}>
              Aa
            </button>
          ))}
        </div>
      </section>
      <div className="celah darat-lagi" aria-hidden="true" />
    </>
  );
}
