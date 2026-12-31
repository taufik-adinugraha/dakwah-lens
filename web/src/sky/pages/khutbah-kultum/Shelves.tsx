"use client";

import { type FormEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import type { Asked, Row, Rows, ThemeName } from "@/lib/library";
import type { Pieces } from "@/lib/site-search";
import { address } from "@/sky/address";
import { SkyLink } from "@/sky/SkyLink";

import {
  askedQuery,
  hasThemes,
  isPlain,
  isScroll,
  KINDS,
  libraryPath,
  type Scroll,
  SCROLLS,
  type Shown,
  type Week,
} from "./asked";
import { Drawing } from "./Drawing";
import { Emblem } from "./Emblem";

/** The time between two letters after which we look. */
const PAUSE = 220;
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Words between the rack and the list: the one tells the other which of the two scrolls was chosen. */
export const FROM_RACK = "jenis-dari-rak";
export const TO_RACK = "jenis-ke-rak";

type Props = Shown & {
  week: Week;
  /** The address says which week, so a link stays with it. */
  pinned: boolean;
  weeks: Week[];
  themes: ThemeName[];
  /** The scrolls of the week, as the rack hangs them: each with its steps and passages. Null where there are none. */
  scrolls: Record<Scroll, ReactNode>;
};

/**
 * All materials: the kind, the theme, or a word in them. What is chosen stands in the address, so it can be shared and
 * the way back finds it. Without scripts every kind is a link and the field with the themes a plain form.
 */
export function Shelves({ week, pinned, weeks, themes, scrolls, ...first }: Props) {
  const t = useTranslations("KhutbahKultum");
  const tSearch = useTranslations("Search");
  const locale = useLocale();
  // What was chosen shows at once; the list, with its title, when it is there.
  const [asked, setAsked] = useState<Asked>(first.asked);
  const [shown, setShown] = useState<Shown>(first);
  const field = useRef<HTMLInputElement>(null);
  const turn = useRef(0);
  const wait = useRef(0);
  const now = useRef(asked);
  const line = useRef<HTMLElement>(null);
  // Chosen here and ready to be read: not on the first look, nor on the way back, which has its place.
  const bring = useRef(false);

  const inAddress = (a: Partial<Asked>) => libraryPath({ ...a, week: pinned ? week.start : null });

  async function choose(change: Partial<Asked>, { unfinished = false, fromRack = false } = {}) {
    clearTimeout(wait.current);
    const next = { ...now.current, ...change };
    if (!hasThemes(next.kind)) next.theme = null;
    now.current = next;
    bring.current = false;
    setAsked(next);
    const url = new URL(location.href);
    for (const [name, value] of Object.entries(askedQuery({ ...next, week: pinned ? week.start : null })))
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    history.replaceState(history.state, "", url);
    if (isScroll(next.kind) && !fromRack) document.dispatchEvent(new CustomEvent(TO_RACK, { detail: next.kind }));

    const mine = ++turn.current;
    const got = isPlain(next) && isScroll(next.kind) ? { asked: next, shelf: null } : await ask(next, unfinished);
    if (mine !== turn.current) return;
    // Who still writes keeps the field, and who chose at the rack has it in front of them.
    bring.current = !unfinished && !fromRack;
    setShown(got);
  }

  useEffect(() => {
    const hear = (e: Event) => void choose({ kind: (e as CustomEvent<Scroll>).detail }, { fromRack: true });
    document.addEventListener(FROM_RACK, hear);
    return () => {
      document.removeEventListener(FROM_RACK, hear);
      turn.current = -1;
      clearTimeout(wait.current);
    };
    // Everything it uses is a ref or never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The page's script puts the pictures into the light of the hour, before one sees them.
  useIsomorphicLayoutEffect(() => {
    document.dispatchEvent(new Event("isi-pustaka"));
    if (bring.current) showStart(line.current!);
    bring.current = false;
  }, [shown]);

  function typed() {
    clearTimeout(wait.current);
    wait.current = window.setTimeout(() => void choose({ query: field.current!.value.trim() }, { unfinished: true }), PAUSE);
  }
  function send(e: FormEvent) {
    e.preventDefault();
    if (matchMedia("(pointer: coarse)").matches) field.current!.blur();
    void choose({ query: field.current!.value.trim() });
  }

  return (
    <>
      <form role="search" action={address("/khutbah-kultum#pustaka", locale)} method="get" onSubmit={send}>
        {/* without scripts the choice made before goes along */}
        {isScroll(asked.kind) ? null : <input type="hidden" name="jenis" value={asked.kind} />}
        {asked.kind === "kultum" && <input type="hidden" name="tab" value="kultum" />}
        <div className="medan">
          <input
            ref={field}
            name="q"
            type="search"
            maxLength={120}
            autoComplete="off"
            enterKeyHint="search"
            aria-label={t("field")}
            defaultValue={first.asked.query}
            data-ketik={t("examples")}
            onInput={typed}
          />
          <button type="submit" aria-label={tSearch("submit")}>
            <svg viewBox="0 0 30 30" aria-hidden="true">
              <path d="M20 20l7 7M22 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0" />
            </svg>
          </button>
        </div>
        {hasThemes(asked.kind) && themes.length > 1 && (
          <label>
            <span className="sr">{t("theme_label")}</span>
            <select
              name="tema"
              value={asked.theme ?? ""}
              autoComplete="off"
              onChange={(e) => void choose({ theme: e.target.value || null })}
            >
              <option value="">{t("all_themes")}</option>
              {themes.map((theme) => (
                <option key={theme.slug} value={theme.slug}>
                  {theme.special ? t("special", { name: theme.name }) : theme.name}
                </option>
              ))}
            </select>
          </label>
        )}
      </form>
      <nav ref={line} className="semua-jenis" aria-label={t("kinds_label")}>
        {KINDS.map((kind) => (
          <SkyLink
            key={kind}
            href={`${inAddress({ ...asked, kind, theme: hasThemes(kind) ? asked.theme : null })}#pustaka`}
            aria-current={kind === asked.kind ? "true" : undefined}
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
              e.preventDefault();
              void choose({ kind });
            }}
          >
            <Drawing kind={kind} on={kind === asked.kind ? 60 : 300} />
            {t(`kind.${kind}`)}
          </SkyLink>
        ))}
      </nav>
      {/* Always in the page: the rack reads the scrolls of the week from here. */}
      {SCROLLS.map((kind) => (
        <div key={kind} hidden={!!shown.shelf || !!shown.trouble || shown.asked.kind !== kind}>
          {scrolls[kind]}
        </div>
      ))}
      {shown.trouble ? <p className="kabar-cari">{tSearch(shown.trouble)}</p> : <Found shown={shown} week={week} themes={themes} />}
      {isPlain(shown.asked) && weeks.length > 0 && (
        <nav className="pekan-lain" aria-label={t("other_weeks")}>
          {weeks.map((w) => (
            <SkyLink
              key={w.start}
              data-pekan={w.start}
              href={`${libraryPath({ kind: shown.asked.kind, week: w.start })}${isScroll(shown.asked.kind) ? "" : "#pustaka"}`}
            >
              {w.now ? t("now") : t("week_of", { week: w.name })}
            </SkyLink>
          ))}
        </nav>
      )}
    </>
  );
}

/**
 * On a phone the line of the kinds fills the screen, and a choice changed only what stands below it. Unless the first
 * title can already be seen, the page moves up until the chosen kind is at its upper edge, with the list under it.
 */
function showStart(line: HTMLElement) {
  const first = [...line.parentElement!.querySelectorAll(".daftar-naskah > li, .kabar-cari")].find((e) => e.getClientRects().length);
  const by = line.querySelector("[aria-current]")!.getBoundingClientRect().top - 12;
  // A phone has the bar with the parts of the site at the foot of the screen.
  const foot = innerHeight - (innerWidth < 760 ? 72 : 0);
  if (!first || by <= 0 || first.getBoundingClientRect().bottom <= foot) return;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  scrollTo({ top: scrollY + by, behavior: still ? "auto" : "smooth" });
}

async function ask(asked: Asked, unfinished: boolean): Promise<Shown> {
  const failed = (trouble: Shown["trouble"]): Shown => ({ asked, shelf: null, trouble });
  const { jenis, tab, week, tema, q } = askedQuery(asked);
  const query = { jenis: jenis ?? tab, week, tema, q, ketik: unfinished ? "1" : null };
  try {
    const got = await fetch(
      `/api/pustaka?${new URLSearchParams(Object.entries(query).flatMap(([name, value]) => (value ? [[name, value]] : [])))}`,
    );
    if (got.ok) return { asked, shelf: await got.json() };
    return failed(got.status === 429 ? "busy" : "broken");
  } catch {
    return failed("broken");
  }
}

const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);

function Found({ shown: { asked, shelf }, week, themes }: { shown: Shown; week: Week; themes: ThemeName[] }) {
  const t = useTranslations("KhutbahKultum");
  const tSearch = useTranslations("Search");
  if (!shelf) return null;
  const rich = { b: (words: ReactNode) => <b className="rona">{words}</b> };
  const what = t(`noun.${asked.kind}`);
  const { mine, rest, meant } = shelf;

  if (isPlain(asked))
    return mine.total ? (
      <List title={t.rich("all", { what, week: week.now ? t("this_week_short") : week.name, ...rich })} {...mine} says="theme" />
    ) : (
      <p className="kabar-cari">{t("none_week", { what, now: String(week.now), week: week.name })}</p>
    );

  const theme = themes.find(({ slug }) => slug === asked.theme);
  const about = asked.query ? `“${meant ?? asked.query}”` : theme!.name;
  const says = asked.query ? "all" : "day";
  return (
    <>
      <p className="sr" role="status">
        {tSearch("count", { n: mine.total + rest.total, q: meant ?? (asked.query || theme!.name) })}
      </p>
      {mine.total > 0 && <List title={t.rich("about", { what: capital(what), about, ...rich })} {...mine} says={says} />}
      {!mine.total && rest.total > 0 && <p className="kabar-cari">{t("none_about", { what, about })}</p>}
      {rest.total > 0 && <List title={t.rich("about_rest", { about, ...rich })} {...rest} says={says} kinds />}
      {!mine.total && !rest.total && <p className="kabar-cari">{t("nothing", { about })}</p>}
      {asked.query && (
        <p className="ke-cari">
          <SkyLink href={`/cari?${new URLSearchParams({ q: asked.query })}`}>{t("whole_site", { q: asked.query })}</SkyLink>
        </p>
      )}
    </>
  );
}

const Marked = ({ pieces }: { pieces: Pieces }): ReactNode =>
  pieces.map(([text, hit], i) => (hit ? <mark key={i}>{text}</mark> : text));

/** Under each title what the heading doesn't say yet: its theme, its day, and its kind when there are several. */
function List({ title, total, rows, says, kinds = false }: Rows & { title: ReactNode; says: "theme" | "day" | "all"; kinds?: boolean }) {
  const t = useTranslations("KhutbahKultum");
  const tSearch = useTranslations("Search");
  const under = ({ kind, theme, day, question }: Row) => {
    const name = theme.special ? t("special", { name: theme.name }) : theme.name;
    if (says === "theme") return hasThemes(kind) ? name : (question ?? day);
    // "24 Desember" stays on one line.
    const of = [kinds && t(`kind.${kind}`), says === "all" && hasThemes(kind) && name, day.replace(" ", "\u00a0")];
    return of.filter(Boolean).join(", ");
  };
  // The articles of a week are four of one kind: one object for all of them.
  const together = says === "theme" && !hasThemes(rows[0].kind);
  return (
    <section className="semua">
      <h2 className="gelar">{title}</h2>
      {together && (
        <div className="benda-satu">
          <Emblem theme={rows[0].theme.slug} special={false} size={150} />
        </div>
      )}
      <ul className="daftar-naskah">
        {rows.map((row) => (
          <li key={row.href}>
            <SkyLink href={row.href} lang="id">
              {/* all of one theme: then the drawing of its kind says more than the same object many times */}
              {says === "day" ? (
                <Drawing kind={row.kind} />
              ) : (
                !together && <Emblem theme={row.theme.slug} special={row.theme.special} />
              )}
              <div>
                <h3>
                  <Marked pieces={row.title} />
                </h3>
                <p className="tema-n">{under(row)}</p>
                {row.why && (
                  <p className="kutip">
                    <Marked pieces={row.why} />
                  </p>
                )}
              </div>
            </SkyLink>
          </li>
        ))}
      </ul>
      {total > rows.length && <p className="lagi">{tSearch("first", { shown: rows.length, n: total })}</p>}
    </section>
  );
}
