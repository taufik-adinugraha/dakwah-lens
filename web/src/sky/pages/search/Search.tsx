"use client";

import { type FormEvent, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { ATLAS_URL } from "@/lib/atlas";
import { parseReference } from "@/lib/kitab-reference";
import type { FoundGroup, Group, Line, Pieces } from "@/lib/site-search";
import type { VideoCard } from "@/lib/video";
import { address } from "@/sky/address";
import { ArabicText } from "@/sky/ArabicText";
import { CoverPicture } from "@/sky/Cover";
import { SkyLink } from "@/sky/SkyLink";
import { SkyPicture, ThemePicture } from "@/sky/SkyPicture";

import { inTheBooks, searchPath, type Shown } from "./asked";

/** The newest video, whose cover stands for all of them. */
export type Start = { video?: Pick<VideoCard, "youtubeId" | "shape"> };

/** The colour of each kind is that of its part of the site. */
const PART: Record<Group, string> = {
  bahan: "bahan",
  doa: "kitab",
  video: "video",
  atlas: "atlas",
  belajar: "belajar",
  kitab: "kitab",
  halaman: "atlas",
};
/** A line under "Video" needn't say that it is a video. */
const PLAIN = new Set(["video", "doa", "page", "book"]);
/** The time between two letters after which we look. */
const PAUSE = 220;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * The field and what was found. It looks again while one types; the words stand in the address (`?q=`), so a search can
 * be shared and the way back finds it. Without scripts the form asks the server the plain way. A verse or a hadith by its
 * number ("2:282", "Bukhari 1469") goes straight to the passage, on the page of the kitab.
 */
export function Search({ books, video, ...first }: Shown & Start & { books: number }) {
  const t = useTranslations("Search");
  const locale = useLocale();
  const [shown, setShown] = useState<Shown>(first);
  const field = useRef<HTMLInputElement>(null);
  const turn = useRef(0);
  const wait = useRef(0);

  useEffect(
    () => () => {
      turn.current = -1;
      clearTimeout(wait.current);
    },
    [],
  );
  // The page's script puts the pictures into the light of the hour, before one sees them.
  useIsomorphicLayoutEffect(() => {
    document.dispatchEvent(new Event("hasil-cari"));
  }, [shown]);

  async function look(unfinished: boolean) {
    const mine = ++turn.current;
    clearTimeout(wait.current);
    const query = field.current!.value.trim();
    history.replaceState(history.state, "", address(searchPath(query), locale));
    if (!query) return setShown({ query, only: null, answer: null });
    const now = await ask(query, unfinished);
    if (mine === turn.current) setShown(now);
  }
  function typed() {
    clearTimeout(wait.current);
    wait.current = window.setTimeout(() => void look(true), PAUSE);
  }
  function send(e: FormEvent) {
    e.preventDefault();
    const query = field.current!.value.trim();
    if (parseReference(query)) return location.assign(address(inTheBooks(query), locale));
    // On a phone the keyboard leaves, so the results are seen.
    if (matchMedia("(pointer: coarse)").matches) field.current!.blur();
    void look(false);
  }

  const { query, only, answer, trouble } = shown;
  const asked = answer?.meant ?? query;
  const nothing = !answer || answer.state === "nothing" || answer.state === "unsaid";
  const total = answer?.groups.reduce((n, g) => n + g.total, 0) ?? 0;
  const parts = answer ? inOrder(answer.groups, answer.kitabFirst) : [];

  return (
    <>
      <form role="search" action={address("/cari", locale)} method="get" onSubmit={send}>
        <input
          ref={field}
          id="q"
          name="q"
          type="search"
          maxLength={120}
          autoComplete="off"
          enterKeyHint="search"
          aria-label={t("field")}
          defaultValue={first.query}
          data-ketik={t("examples")}
          onInput={typed}
        />
        <button type="submit" aria-label={t("submit")}>
          <svg viewBox="0 0 30 30" aria-hidden="true">
            <path d="M20 20l7 7M22 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0" />
          </svg>
        </button>
      </form>
      <p className="sr" role="status">
        {answer && !trouble && t("count", { n: total, q: query })}
      </p>
      {trouble ? <p className="kabar-cari">{t(trouble)}</p> : answer && <Said answer={answer} query={query} />}
      {only && (
        <p className="kabar-cari">
          <SkyLink href={searchPath(query)}>{t("back", { q: query })}</SkyLink>
        </p>
      )}
      {parts.map(({ group, total, lines }) => (
        <section key={group} className="temuan" data-bagian={PART[group]} data-jenis={group} aria-labelledby={`h-${group}`}>
          <Thing group={group} line={lines[0]} />
          <div>
            <h2 className="gelar" id={`h-${group}`}>
              {t(`group.${group}`)}
            </h2>
            <ul>
              {lines.map((line) => (
                <li key={line.href}>
                  <Found line={line} />
                </li>
              ))}
            </ul>
            {!only && total > lines.length && (
              <p className="semua-h">
                <SkyLink href={searchPath(query, group)} aria-label={t("all_of", { n: total, group: t(`group.${group}`) })}>
                  {t("all", { n: total })}
                </SkyLink>
              </p>
            )}
            {only && total > lines.length && <p className="semua-h">{t("first", { shown: lines.length, n: total })}</p>}
            {group === "kitab" && <Books query={asked} books={books} />}
          </div>
        </section>
      ))}
      {nothing && <Doors video={video} books={query && !trouble ? <Books query={asked} books={books} /> : null} />}
    </>
  );
}

async function ask(query: string, unfinished: boolean): Promise<Shown> {
  const failed = (trouble: Shown["trouble"]): Shown => ({ query, only: null, answer: null, trouble });
  try {
    const got = await fetch(`/api/cari?${new URLSearchParams({ q: query, ...(unfinished && { ketik: "1" }) })}`);
    if (got.ok) return { query, only: null, answer: await got.json() };
    return failed(got.status === 429 ? "busy" : "broken");
  } catch {
    return failed("broken");
  }
}

/** The way to the 19 kitab stands in their own place: first when a hadith was asked for, else last unless a kitab or a
 *  surah was found better than the rest. */
function inOrder(groups: FoundGroup[], kitabFirst: boolean): FoundGroup[] {
  if (!groups.length) return [];
  const books = groups.find(({ group }) => group === "kitab") ?? { group: "kitab" as const, total: 0, lines: [] };
  const rest = groups.filter((g) => g !== books);
  if (kitabFirst) return [books, ...rest];
  return groups.includes(books) ? groups : [...rest, books];
}

/** What has to be said before the results. */
function Said({ answer, query }: { answer: NonNullable<Shown["answer"]>; query: string }) {
  const t = useTranslations("Search");
  const { state, meant, missing, partial } = answer;
  const kind = missing && t(`what.${missing === "doa_topic" ? "doa" : missing}`);
  const said = [
    state === "nothing" && t("nothing", { q: query }),
    meant && state !== "nothing" && t("meant", { q: meant }),
    state === "some" ? t("some") : kind && state === "found" && t("missing", { kind }),
    partial && t("partial"),
  ].filter(Boolean);
  return said.length > 0 && <p className="kabar-cari">{said.join(" ")}</p>;
}

const Marked = ({ pieces }: { pieces: Pieces }): ReactNode =>
  pieces.map(([text, hit], i) => (hit ? <mark key={i}>{text}</mark> : text));

function Found({ line }: { line: Line }) {
  const t = useTranslations("Search");
  const { kind, title, detail, arabic, why } = line;
  // "24 Desember" stays on one line.
  const from = [PLAIN.has(kind) ? null : t(`what.${kind}`), detail?.replace(/ (?=\S+$)/, "\u00a0")].filter(Boolean).join(", ");
  return (
    <SkyLink href={line.href}>
      {arabic && <ArabicText as="span">{arabic}</ArabicText>}
      <b>
        <Marked pieces={title} />
      </b>
      {from && <small>{from}</small>}
      {why && (
        <span>
          <Marked pieces={why} />
        </span>
      )}
    </SkyLink>
  );
}

const LANTERN = { width: 258, height: 420 };
/** The object of a kind: that of the first thing found, so it belongs to what was asked. */
function Thing({ group, line }: { group: Group; line?: Line }) {
  const picture = () => {
    switch (group) {
      case "bahan":
        return <ThemePicture key={line?.object} slug={line?.object ?? ""} width={120} height={120} alt="" />;
      case "doa":
        return <img src={`/langit/lentera-${line?.object ?? "rezeki"}.webp`} {...LANTERN} alt="" />;
      case "video":
        return line?.cover && <CoverPicture video={line.cover} sizes="96px" />;
      case "atlas":
        return <img src="/langit/bumi-atlas.webp" width={560} height={560} alt="" />;
      case "belajar":
        return <SkyPicture name="mushaf" width={538} height={466} alt="" />;
      case "kitab":
        return <SkyPicture name="kitab-diam" width={869} height={760} alt="" />;
      case "halaman":
        return <img src="/langit/emblem.webp" width={284} height={284} alt="" />;
    }
  };
  return (
    <div className="benda" data-b={group} aria-hidden="true">
      {picture()}
    </div>
  );
}

function Books({ query, books }: { query: string; books: number }) {
  const t = useTranslations("Search");
  return (
    <p className="ke-kitab">
      <SkyLink className="tombol" href={inTheBooks(query)} rel="nofollow">
        {t("in_books", { q: query, n: books })}
      </SkyLink>
    </p>
  );
}

/** Before a search, and when nothing was found: the kinds themselves, each by its object. */
function Doors({ books, video }: Start & { books: ReactNode }) {
  const t = useTranslations("Search");
  const locale = useLocale();
  const doors: [Group, string, ReactNode][] = [
    ["bahan", "/khutbah-kultum", <ThemePicture key="b" slug="inspirasi-kisah" width={120} height={120} alt="" />],
    ["doa", "/doa", <img key="d" src="/langit/lentera-rezeki.webp" {...LANTERN} alt="" />],
    ["video", "/media/video", video && <CoverPicture key="v" video={video} sizes="78px" />],
    ["atlas", ATLAS_URL, <img key="a" src="/langit/bumi-atlas.webp" width={560} height={560} alt="" />],
    ["belajar", `/belajar/${locale}`, <SkyPicture key="m" name="mushaf" width={538} height={466} alt="" />],
    ["kitab", "/kitab", <SkyPicture key="k" name="kitab-diam" width={869} height={760} alt="" />],
  ];
  return (
    <>
      {books}
      <nav className="pintu" aria-label={t("doors")}>
        {doors.map(([group, href, picture]) => (
          <SkyLink key={group} href={href} data-bagian={PART[group]}>
            <span data-b={group}>{picture}</span>
            {t(`group.${group}`)}
          </SkyLink>
        ))}
      </nav>
    </>
  );
}
