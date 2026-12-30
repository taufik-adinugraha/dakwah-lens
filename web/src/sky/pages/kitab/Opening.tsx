import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { address } from "@/sky/address";
import { ArabicText } from "@/sky/ArabicText";
import { SkyLink } from "@/sky/SkyLink";
import { sourceForEye } from "@/sky/source-name";

import type { Passage } from "./data";
import { KitabText } from "./KitabText";
import { SaveButton } from "./SaveButton";
import { MAIN } from "./shelf";
import { Sign } from "./Sign";

const letters = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** The citation, with the name of the kitab before it where it does not say it itself ("Shaum — I'tikaf"). */
export function citedAs(passage: Pick<Passage, "citation" | "corpus">, book: string, locale = "id"): string {
  const { corpus } = passage;
  const citation = sourceForEye(passage.citation, locale);
  if (corpus === "quran") return citation;
  const start = letters(citation).slice(0, 5);
  const own = letters(book).startsWith(start) || SPELLED[corpus]?.some((n) => letters(citation).startsWith(n));
  return own ? citation : `${book}, ${citation}`;
}
/** The database writes some names in another way than the shelf. */
const SPELLED: Partial<Record<Passage["corpus"], string[]>> = {
  sirah: ["sirahibn"],
  hs: ["hayatassahabah"],
  ts3: ["thalathat"],
  syamail: ["ashshamail", "asysyamail", "syamail"],
  aqidah: ["aqidat"],
};

/**
 * One opening of the book: Arabic on the right page, its meaning and where it stands on the left. Everything the
 * passage has is in the page, so it can be read, copied and found with the browser's own search without scripts.
 */
export function Opening({
  passage: p,
  n,
  total,
  book,
  query,
  here,
  whole,
  signedIn,
}: {
  passage: Passage;
  n: number;
  total: number;
  book: string;
  query: string;
  here: string;
  /** Asked for by itself, so all of it is open. */
  whole: boolean;
  signedIn: boolean;
}) {
  const s = useTranslations("KitabSave");
  const locale = useLocale();
  return (
    <article
      className={whole ? "terbuka utuh" : "terbuka"}
      id={`hasil-${n}`}
      aria-labelledby={`ruj-${n}`}
      data-k={p.corpus}
      data-alamat={address(p.address, locale)}
    >
      <PassagePages
        passage={p}
        id={`ruj-${n}`}
        book={book}
        wholeAt={`/kitab?buka=${p.key}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
        whole={whole}
      >
        {p.key &&
          (signedIn ? (
            <SaveButton passage={p.key} saved={p.saved} />
          ) : (
            <SkyLink
              href={`/login?reason=bookmark&callbackUrl=${encodeURIComponent(address(here, locale))}`}
              aria-label={s("sign_in")}
              rel="nofollow"
            >
              <Sign name="ribbon" />
              <span>{s("save")}</span>
            </SkyLink>
          ))}
        {!p.more && <WholeButton />}
        {total > 1 && (
          <span className="no">
            {n}/{total}
          </span>
        )}
      </PassagePages>
    </article>
  );
}

/** The two pages of an opening, with copy and share at the foot; what else stands there is given as children. */
export function PassagePages({
  passage: p,
  id,
  book,
  wholeAt,
  whole = false,
  children,
}: {
  passage: Passage;
  /** Of the citation. */
  id: string;
  book: string;
  /** Where a passage of which only the beginning is here is read to its end. */
  wholeAt: string;
  /** All of it is open: what its translation is stands above the Arabic, with the way down to it. */
  whole?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations("KitabBook");
  const k = useTranslations("Kitab");
  const locale = useLocale();
  const grade = p.grade && k(`grade_${p.grade}`);
  return (
    <>
      <div className="hal kanan">
        {whole && p.translation && p.language === "en" && locale !== "en" && (
          <p className="ke-arti">{t.rich("english_below", { a: (words) => <a href={`#${id}`}>{words}</a> })}</p>
        )}
        <div className={p.arabic.length > 420 ? "isi arab panjang" : "isi arab"}>
          <ArabicText>{p.arabic}</ArabicText>
        </div>
      </div>
      <div className="hal kiri">
        <div className="isi artinya">
          <h2 className="ruj" id={id} tabIndex={-1}>
            {p.verse ? t("commentary_on", { verse: p.verse }) : citedAs(p, book, locale)}
            {p.chapter && (
              <>
                {" "}
                <ArabicText as="span" className="ar2">
                  {p.chapter}
                </ArabicText>
              </>
            )}
            {grade && <small>, {grade}</small>}
          </h2>
          <div className="arti">
            {p.translation ? (
              <KitabText
                markdown={!MAIN.includes(p.corpus) && p.corpus !== "tafsir"}
                lang={p.language === "en" && locale !== "en" ? "en" : undefined}
              >
                {p.translation}
              </KitabText>
            ) : (
              <p className="tanpa">{t("arabic_only")}</p>
            )}
            {grade && (
              <p className="tanpa" data-tambahan="">
                {k("grade_source")}
              </p>
            )}
          </div>
          <div className="kakihal">
            {p.more ? (
              <SkyLink className="utuh-l" href={wholeAt} rel="nofollow">
                <Sign name="whole" />
                <span>{t("read_whole")}</span>
              </SkyLink>
            ) : (
              <CopyAndShare />
            )}
            {children}
          </div>
        </div>
      </div>
    </>
  );
}

/** They appear when the script is there to answer them. */
export function CopyAndShare() {
  const t = useTranslations("KitabBook");
  return (
    <>
      <button type="button" data-salin hidden>
        <Sign name="copy" />
        <span data-tersalin={t("copied")} data-gagal={t("not_copied")}>
          {t("copy")}
        </span>
      </button>
      <button type="button" data-bagi hidden>
        <Sign name="share" />
        <span>{t("share")}</span>
      </button>
    </>
  );
}

/** For a passage that is longer than its page: the script shows it then. */
export function WholeButton() {
  const t = useTranslations("KitabBook");
  return (
    <button type="button" data-utuh hidden>
      <Sign name="whole" />
      <span>{t("read_whole")}</span>
    </button>
  );
}
