import type { CSSProperties, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { TrackOnce } from "@/components/TrackOnce";
import type { KitabCorpus } from "@/lib/kitab-retrieval";
import { address } from "@/sky/address";
import { Arrow } from "@/sky/chrome/Marks";
import { WithMessages } from "@/sky/messages";
import { SkyLink } from "@/sky/SkyLink";

import { searchAddress, type Answer, type KitabProps } from "./data";
import { KitabScript } from "./KitabScript";
import { Opening } from "./Opening";
import { MAIN, ROWS, SHELF, unitOf, type ShelfBook } from "./shelf";

import "@/sky/styles/buku.css";
import "@/sky/styles/petikan.css";
import "./kitab.css";

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const bold = (words: ReactNode) => <b className="rona">{words}</b>;
const LANTERNS = ["kuning", "biru", "mawar", "hijau", "ungu"];

/**
 * Kitab: the question is written in a large open book; nineteen spines on the horizon are the kitab that are searched. The
 * answer comes in the same book, one passage at each opening: its Arabic on the right, its meaning on the left.
 * Without scripts all openings stand one below the other, and the spines lead to the first of each kitab.
 */
export function KitabView({ query, here, shelf, answer, doa, signedIn }: KitabProps) {
  const t = useTranslations("KitabBook");
  const k = useTranslations("Kitab");
  const locale = useLocale();
  const name = (corpus: KitabCorpus) => k(`kitab_${corpus}_title`);
  const on = shelf.filter((b) => b.on).map((b) => b.corpus);
  const all = on.length === SHELF.length;
  return (
    <>
      <section id="awal" className={answer ? "baca" : "tulis"} aria-labelledby="judul">
        <h1 className="gelar" id="judul" tabIndex={-1}>
          <Title query={query} answer={answer} on={on} name={name} />
        </h1>
        <div className="buku" id="buku">
          <div className="kulit" aria-hidden="true" />
          <form className="papan" id="cari" role="search" action={address("/kitab", locale)} method="get">
            <input
              id="q"
              name="q"
              type="search"
              required
              maxLength={200}
              autoComplete="off"
              enterKeyHint="search"
              aria-label={t("field")}
              defaultValue={query}
              data-ketik={t("examples")}
            />
            {answer && !all && <input type="hidden" name="kitab" value={on.join(",")} />}
            <button type="submit" className="tombol">
              {k("search_button")}
            </button>
          </form>
          {answer ? <Openings answer={answer} query={query} here={here} signedIn={signedIn} name={name} /> : <Blank />}
          <div className="lembar" id="lembar" aria-hidden="true" hidden>
            <div className="muka" />
            <div className="punggungnya" />
          </div>
          {!answer && <Pen />}
          {/* They go along while a long passage is read, and stand still at its usual place before and after it. */}
          <div className="lintasan">
            <button type="button" className="arah kiri" id="mundur" aria-label={t("previous")} hidden>
              <Arrow to="left" />
            </button>
            <button type="button" className="arah kanan" id="maju" aria-label={t("next")} hidden>
              <Arrow to="right" />
            </button>
          </div>
        </div>
        <p className="sr" id="kabar" role="status" />
        {answer && <Remarks answer={answer} query={query} on={on} />}
        <Shelf shelf={shelf} answer={answer} name={name} />
        {answer ? (
          <p className="pita-rak">
            {answer.passages.length > 1 && (
              <button type="button" id="sekaligus" data-lain={t("one_by_one")} hidden>
                {t("at_once")}
              </button>
            )}
            <SkyLink href={searchAddress(query, on, "tulis")} rel="nofollow">
              {t("choose")}
            </SkyLink>
          </p>
        ) : (
          <>
            <p className="isi-rak" id="isi-rak" aria-hidden="true" />
            <p className="pita-rak">
              <button type="button" id="utama" hidden>
                {t("only_main")}
              </button>
              <button type="button" id="semua" hidden>
                {t("all")}
              </button>
            </p>
            <p className="asal">{t("origin")}</p>
            <Authors shelf={shelf} name={name} />
          </>
        )}
      </section>
      <div className="celah" aria-hidden="true" />
      <section className="doa" id="doa" aria-labelledby="h-doa">
        <h2 className="gelar tepi" id="h-doa">
          {t("doa_title", { count: doa.total })}
        </h2>
        <ul className="lentera">
          {doa.topics.map((topic, i) => (
            <li key={topic.slug} style={vars({ "--n": Math.sqrt(topic.count / doa.topics[0].count).toFixed(2), "--i": i % 5 })}>
              <SkyLink href={`/doa/${topic.slug}`} aria-label={t("doa_item", { name: topic.name, count: topic.count, lead: topic.lead })}>
                <span className="ayun">
                  <img src={`/langit/lentera-${LANTERNS[i % 5]}.webp`} width="258" height="420" alt="" loading="lazy" />
                </span>
                <b>{topic.count}</b>
                <span>{topic.short}</span>
              </SkyLink>
            </li>
          ))}
        </ul>
        <p className="tengah">
          <SkyLink className="tombol" href="/doa">
            {t("doa_open")}
          </SkyLink>
        </p>
      </section>
      <div className="celah tipis" aria-hidden="true" />
      <KitabScript
        data={{
          titles: {
            many: t.raw("title"),
            one: t.raw("title_one"),
            searching: t.raw("searching"),
            still: t.raw("searching_long"),
          },
          stopped: t("searching_stopped"),
          place: t.raw("place"),
        }}
      />
    </>
  );
}

function Title({
  query,
  answer,
  on,
  name,
}: {
  query: string;
  answer: Answer | null;
  on: KitabCorpus[];
  name: (corpus: KitabCorpus) => string;
}) {
  const t = useTranslations("KitabBook");
  const k = useTranslations("Kitab");
  if (!answer) {
    return on.length === 1
      ? t.rich("title_one", { name: name(on[0]), b: bold })
      : t.rich("title", { count: on.length, b: bold });
  }
  if (answer.state === "broken" || (answer.asked === "passage" && !answer.passages.length)) return k("page_title");
  if (answer.asked === "passage") return bold(name(answer.passages[0].corpus));
  return t.rich("found", { count: answer.passages.length, query, b: bold });
}

/** The page to write on; on the right some questions to try. They are buttons of a form, not links: nobody's robot
 *  then sets off a search. */
function Blank() {
  const t = useTranslations("KitabBook");
  return (
    <div className="terbuka">
      <div className="hal kanan">
        <Samples label={t("samples_label")} />
      </div>
      <div className="hal kiri" />
    </div>
  );
}

function Samples({ label }: { label: string }) {
  const t = useTranslations("KitabBook");
  const locale = useLocale();
  return (
    <form className="isi misal" action={address("/kitab", locale)} method="get" aria-label={label}>
      {t("samples")
        .split("|")
        .map((words) => (
          <button key={words} type="submit" name="q" value={words}>
            {words}
          </button>
        ))}
    </form>
  );
}

function Openings({
  answer,
  query,
  here,
  signedIn,
  name,
}: {
  answer: Answer;
  query: string;
  here: string;
  signedIn: boolean;
  name: (corpus: KitabCorpus) => string;
}) {
  const t = useTranslations("KitabBook");
  const k = useTranslations("Kitab");
  const { passages, state, asked } = answer;
  if (passages.length) {
    return (
      <WithMessages names={["KitabSave"]}>
        {passages.map((p, i) => (
          <Opening
            key={i}
            passage={p}
            n={i + 1}
            total={passages.length}
            book={name(p.corpus)}
            query={query}
            here={here}
            whole={asked !== "words"}
            signedIn={signedIn}
          />
        ))}
      </WithMessages>
    );
  }
  return (
    <div className="terbuka">
      <div className="hal kanan">
        <Samples label={t("samples_label")} />
      </div>
      <div className="hal kiri">
        <div className="isi">
          <div className="kosongan">
            {state === "broken" ? (
              <>
                <p>{k("search_broken")}</p>
                <SkyLink className="tombol" href={here} rel="nofollow">
                  {t("again")}
                </SkyLink>
              </>
            ) : (
              <>
                <p>
                  {asked === "number"
                    ? k("reference_missing", { query })
                    : asked === "passage"
                      ? t("missing_passage")
                      : t("nothing")}
                </p>
                {asked === "words" && <p>{t("nothing_hint")}</p>}
                <TrackOnce event="search_empty" target="kitab" />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** What has to be known about these answers. */
function Remarks({ answer, query, on }: { answer: Answer; query: string; on: KitabCorpus[] }) {
  const t = useTranslations("KitabBook");
  const k = useTranslations("Kitab");
  const locale = useLocale();
  const lines = [
    answer.low && t("low"),
    answer.state === "partial" && k("search_partial"),
    answer.bulugh && k("bulugh_numbering"),
    locale === "id" && answer.passages.some((p) => p.language === "en") && t("in_english"),
  ].filter(Boolean);
  const back = answer.asked === "passage" && query;
  if (!lines.length && !back) return null;
  return (
    <div className="catatan">
      {lines.map((line) => (
        <p key={String(line)}>{line}</p>
      ))}
      {back && (
        <p>
          <SkyLink href={searchAddress(query, on)} rel="nofollow">
            {t("back", { query })}
          </SkyLink>
        </p>
      )}
    </div>
  );
}

/** The spines: before a search one chooses with them (boxes to tick, part of the form above), after it they
 *  lead to what was found in each. */
function Shelf({ shelf, answer, name }: { shelf: ShelfBook[]; answer: Answer | null; name: (corpus: KitabCorpus) => string }) {
  const t = useTranslations("KitabBook");
  const size = useSize();
  const passages = answer?.passages ?? [];
  const spine = (b: ShelfBook) => (
    <>
      <span className="nm">{name(b.corpus)}</span>
      {b.language === "ar" ? (
        <span className="bh" lang="ar" aria-hidden="true">
          {"\u0639"}
        </span>
      ) : (
        <span className="bh" aria-hidden="true">
          {b.language.toUpperCase()}
        </span>
      )}
    </>
  );
  const look = (b: ShelfBook) => vars({ "--u": b.thick, "--k": b.leather });
  return (
    <div className="rak" id="rak" role="group" aria-label={answer ? t("shelf_found") : t("shelf")}>
      {ROWS.map((row, r) => (
        <ul key={r} className={`papan-rak r${r + 1}`}>
          {row.map((corpus) => {
            const b = shelf.find((s) => s.corpus === corpus)!;
            const found = passages.filter((p) => p.corpus === corpus).length;
            if (!answer) {
              const label = [name(corpus), size(b), t(`language_${b.language}`)].filter(Boolean).join(", ");
              return (
                <li key={corpus}>
                  <label className="punggung" style={look(b)} data-k={corpus} data-j={b.count === null ? undefined : size(b)}>
                    <input type="checkbox" name="kitab" value={corpus} form="cari" defaultChecked={b.on} aria-label={label} />
                    {spine(b)}
                  </label>
                </li>
              );
            }
            return (
              <li key={corpus}>
                {found ? (
                  <a
                    className="punggung"
                    style={look(b)}
                    data-k={corpus}
                    data-n={found}
                    href={`#hasil-${passages.findIndex((p) => p.corpus === corpus) + 1}`}
                    aria-label={t("book_found", { name: name(corpus), count: found })}
                  >
                    {spine(b)}
                  </a>
                ) : (
                  <span className="punggung kosong" style={look(b)}>
                    {spine(b)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      ))}
    </div>
  );
}

function useSize() {
  const t = useTranslations("KitabBook");
  const locale = useLocale();
  return ({ corpus, count }: ShelfBook) =>
    count ? t(`size_${unitOf(corpus)}`, { count: count.toLocaleString(locale) }) : count === 0 ? t("size_none") : "";
}

/** Who wrote each kitab, and which edition this is. */
function Authors({ shelf, name }: { shelf: ShelfBook[]; name: (corpus: KitabCorpus) => string }) {
  const t = useTranslations("KitabBook");
  const size = useSize();
  return (
    <details className="penulis" id="penulis">
      <summary>{t("about")}</summary>
      <dl>
        {shelf.map((b) => (
          <div key={b.corpus} className={MAIN.includes(b.corpus) ? "u" : undefined}>
            <dt>
              {name(b.corpus)} <small>{size(b)}</small>
            </dt>
            <dd id={`tentang-${b.corpus}`}>{t(`about_${b.corpus}`)}</dd>
          </div>
        ))}
      </dl>
      <p>{t("tabari")}</p>
    </details>
  );
}

function Pen() {
  return (
    <svg className="pena" viewBox="0 0 330 64" aria-hidden="true">
      <defs>
        <linearGradient id="pn1" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#8fb2ff" />
          <stop offset=".2" stopColor="#3b62c9" />
          <stop offset=".34" stopColor="#e9f1ff" />
          <stop offset=".42" stopColor="#2a4db0" />
          <stop offset="1" stopColor="#0b1c55" />
        </linearGradient>
        <linearGradient id="pn2" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff1b8" />
          <stop offset=".45" stopColor="#e6ab2e" />
          <stop offset="1" stopColor="#8a5208" />
        </linearGradient>
      </defs>
      <path d="M6 33 62 20c6 6 6 20 0 26Z" fill="url(#pn2)" />
      <path d="M8 33h40" stroke="#5a3404" strokeWidth="1.6" />
      <circle cx="48" cy="33" r="2.8" fill="#5a3404" />
      <path d="M60 17h64v32H60c4-10 4-22 0-32Z" fill="url(#pn1)" />
      <rect x="122" y="14" width="9" height="38" rx="3" fill="url(#pn2)" />
      <path d="M131 13h166c16 0 26 9 26 20s-10 20-26 20H131Z" fill="url(#pn1)" />
      <path d="M150 11h84c4 0 4 5 0 5h-84Z" fill="url(#pn2)" />
    </svg>
  );
}
