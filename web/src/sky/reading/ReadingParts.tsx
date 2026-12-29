import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { ikon } from "../engine/ikon";
import { ThemePicture } from "../SkyPicture";
import type { Reading, ReadingNames } from "./arrange";
import { halves } from "./title";

/**
 * What stands around a text on every reading page: head, tools, contents, end. The buttons are looked
 * after by baca.js; without a script only the ones that work without it are shown.
 */

/** What baca.js needs from the page (`W.data.reading`). */
export type ReadingData = {
  /** The page's address without its language: the name under which it is saved. */
  ref: string;
  url: string;
  title: string;
  /** Kept when the reader saves it, so /saved can show it without asking the server. */
  saved: { name: string; payload: { section: string; theme: string; text: string } };
  words: Record<string, string | string[]>;
};

/** The texts baca.js writes itself. */
export function useReadingWords(): ReadingData["words"] {
  const t = useTranslations("Reading");
  return {
    save: t("save"),
    saved: t("saved"),
    cantSave: t("cant_save"),
    screenOn: t("screen_on"),
    screenOff: t("screen_off"),
    begin: t("begin"),
    pause: t("pause"),
    goOn: t("go_on"),
    sizes: [t("size_1"), t("size_2"), t("size_3"), t("size_4"), t("size_5")],
  };
}

/** What the page calls the parts of a text. */
export function useReadingNames(): ReadingNames {
  const t = useTranslations("Reading");
  return {
    opening: t("opening"),
    story: t("story"),
    before: t("before"),
    first: t("first_sermon"),
    sit: t("sit"),
    second: t("second_sermon"),
    dua: t("dua"),
    questions: t("questions"),
    costs: t("costs"),
  };
}

function Sizes() {
  const t = useTranslations("Reading");
  return (
    <span className="dua-a perlu-skrip" role="group" aria-label={t("size")}>
      <button type="button" className="kecilkan" aria-label={t("smaller")}>
        A
      </button>
      <button type="button" className="besarkan" aria-label={t("larger")}>
        A
      </button>
    </span>
  );
}

/** Save, share, download; `all` = copy and print too, at the end of the text. */
export function Tools({ pdf, all = false }: { pdf?: string; all?: boolean }) {
  const t = useTranslations("Reading");
  return (
    <>
      <button type="button" className="taut perlu-skrip" data-simpan="" aria-pressed="false">
        {t("save")}
      </button>
      <button type="button" className="taut perlu-skrip" data-bagi="" data-tersalin={t("link_copied")} data-gagal={t("not_copied")}>
        {t("share")}
      </button>
      {pdf && (
        <a className="taut" data-unduh="" href={pdf} download>
          {t("download")}
        </a>
      )}
      <button type="button" className={all ? "taut perlu-skrip" : "taut perlu-skrip hanya-lebar"} data-salin="" data-tersalin={t("copied")} data-gagal={t("not_copied")}>
        {t("copy")}
      </button>
      {all && (
        <button type="button" className="taut perlu-skrip" data-cetak="">
          {t("print")}
        </button>
      )}
    </>
  );
}

type HeadProps = {
  /** The object beside the title. */
  theme?: { slug: string; name: string };
  /** Another picture than that of the theme. */
  picture?: ReactNode;
  kind: string;
  date?: string;
  minutes: number;
  title: string;
  /** The one large button: the pulpit, or the running script. */
  main?: ReactNode;
  pdf?: string;
  notes?: ReactNode[];
};

export function ReadingHead({ theme, picture, kind, date, minutes, title, main, pdf, notes = [] }: HeadProps) {
  const t = useTranslations("Reading");
  const [first, second] = halves(title);
  return (
    <section id="awal" className="kepala-baca" aria-labelledby="judul">
      <i className="kabut-b" aria-hidden="true" />
      <div className="kolom-b">
        {/* On paper, where the buttons are gone. */}
        <p className="cetak">dakwah-lens.id</p>
        <p className="asal-b">
          {picture ?? (theme && <ThemePicture className="benda-baca" slug={theme.slug} width={112} height={112} alt="" />)}
          <span>
            <b>{kind}</b>
            {theme && (
              <>
                {" "}
                <i>{theme.name}</i>
              </>
            )}
            <span className="ln"> </span>
            {date && <i>{date}</i>} <i>{t("minutes", { n: minutes })}</i>
          </span>
        </p>
        <h1 id="judul" className="gelar">
          {first} <b className="rona">{second}</b>
        </h1>
        <p className="alat-baca">
          {main}
          {main && <span className="putus" />}
          <Tools pdf={pdf} />
          <Sizes />
        </p>
        {notes.map((note, i) => (
          <p key={i} className="jaga">
            {note}
          </p>
        ))}
      </div>
    </section>
  );
}

/** The even sheet with the text on it: contents at its side, tools at its lower edge. */
export function Sheet({ contents, children, end }: { contents: Reading["contents"]; children: ReactNode; end?: ReactNode }) {
  const t = useTranslations("Reading");
  return (
    <div className="bacaan">
      {contents.length > 0 && (
        <nav className="daftar-b" id="daftar-b" aria-label={t("contents")}>
          <ol>
            {contents.map(({ id, name }) => (
              <li key={id}>
                <a href={`#${id}`}>{name}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className="kolom-n">
        {children}
        {end}
      </div>
      <div className="bantu-b">
        {contents.length > 0 && (
          <button type="button" className="taut buka-isi" aria-expanded="false" aria-controls="daftar-b">
            {t("contents_open")}
          </button>
        )}
        <Sizes />
      </div>
    </div>
  );
}

export function SheetEnd({ pdf, children }: { pdf?: string; children: ReactNode }) {
  return (
    <div className="habis-b">
      <p className="alat-baca">
        <Tools pdf={pdf} all />
      </p>
      <p className="jaga">{children}</p>
    </div>
  );
}

/** The line of progress and what tells a screen reader the size of the letters. Once on every reading page. */
export function ReadingMarks({ pulpit = false }: { pulpit?: boolean }) {
  const t = useTranslations("Reading");
  return (
    <>
      <i className="maju-b" aria-hidden="true" />
      <span className="ukuran sr" role="status" />
      {pulpit && (
        <div id="papan-mimbar" role="toolbar" aria-label={t("pulpit_tools")} hidden>
          <button type="button" className="taut" id="selesai">
            {t("done")}
          </button>
          <button type="button" className="tombol" id="terus">
            {t("next")}
          </button>
          <p id="nyala" role="status" />
        </div>
      )}
    </>
  );
}

const box = {} as { Ikon: { d: (name: string, x: number, y: number, size: number) => string; w: (name: string, size: number) => number } };
ikon(box);

/** One of the small drawings made of one line, standing in a line that runs on to its neighbours. */
export function LineIcon({ name }: { name: string }) {
  const w = box.Ikon.w(name, 0.72);
  return (
    <svg viewBox="0 0 64 46" aria-hidden="true">
      <path d={`M-240 44H${(32 - w).toFixed(1)}L${box.Ikon.d(name, 32, 44, 0.72)}H304`} />
    </svg>
  );
}
