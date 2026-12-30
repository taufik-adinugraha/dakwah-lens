import { createElement, Fragment, type ReactNode } from "react";
import { useLocale } from "next-intl";

import { arabicRuns } from "@/lib/inline-arabic";
import { parseReference } from "@/lib/kitab-reference";

import { address } from "../address";
import { keepPauses, openTanwin } from "../arabic";
import {
  citation,
  labelEnd,
  LENS_OPENING,
  type Part,
  type Piece,
  type Reading,
  type ReadingNames,
  type Tone,
} from "./arrange";
import { hasLabels, shownLabels } from "./labels";
import { blockText, isElement, readBlocks, textOf, type Block, type Inline } from "./markdown";
import { bookAndChapter } from "../source-name";

/**
 * Draws a text that `arrange` has read. All words come from the text itself; what the page adds (the name of a
 * source under its passage, the table of costs) carries `data-tambahan`, so the tests can tell it apart.
 */

/** A pause mark and a full stop stay with their word: they must never open a line. Only for what is drawn. */
const forScreen = (arabic: string) =>
  keepPauses(openTanwin(arabic)).replace(/[ \n](?=\u200F?[.،؛:!؟]\u200F?(?:\s|$))/g, "\u00A0");

type Ink = {
  locale: string;
  /** Inside an Arabic paragraph: no pieces with a direction of their own. */
  arabic?: boolean;
  /** Inside the sheet of du'a: the call to Allah in its colour. */
  dua?: boolean;
  /** Inside a link or a source: no link in a link. */
  linked?: boolean;
  /** The English labels of this text are shown in Indonesian. */
  labels?: boolean;
};

const LETTER = /[\u0620-\u064A\u0660-\u06D3]/;
/** A verse or a hadith named in the middle of a sentence, by a number that the kitab page knows (parseReference). */
const PLAIN_SOURCE =
  /(\bQS\.?\s[A-Z][\p{L}'’-]+(?:\s[A-Z][\p{L}'’-]+)?\s?:\s?\d+(?:\s?[-–]\s?\d+)?|\b(?:Sahih (?:al-)?Bukhari|Sahih Muslim|HR\.? (?:al-)?(?:Bukhari|Muslim)(?: no\.)?|Riyad(?:hus)? (?:as-|ash-)?S(?:h)?alihin|Bulugh(?:ul)? (?:al-)?Maram) \d{1,5}[a-z]?\b)/u;
const CALL = /(\b(?:Ya (?:Allah|Rabbana|Rabb|Tuhan kami|Tuhan)|O Allah)\b)/;

/** Where a source can be read: the kitab page finds it by its number. */
function sourceLink(cite: string, ink: Ink, children: ReactNode): ReactNode {
  const found = parseReference(cite);
  if (!found || ink.linked) return children;
  return (
    <a
      className={found.corpus === "quran" ? "ke-dalil ayat-q" : "ke-dalil"}
      href={address(`/kitab?q=${encodeURIComponent(cite)}`, ink.locale)}
      rel="nofollow"
    >
      {children}
    </a>
  );
}

function plain(text: string, ink: Ink): ReactNode {
  if (ink.arabic) return forScreen(text);
  return arabicRuns(text, 1).map((run, i) => {
    if (run.arabic && LETTER.test(run.text))
      return (
        <bdi key={i} className="ar-kecil" lang="ar" dir="rtl">
          {forScreen(run.text)}
        </bdi>
      );
    // The sign of the salawat never opens a line.
    const words = run.text.replace(/ (?=ﷺ)/g, "\u00A0");
    const pieces = ink.linked ? [words] : words.split(PLAIN_SOURCE);
    return pieces.map((piece, k) => {
      if (k % 2) return <Fragment key={`${i}-${k}`}>{sourceLink(piece, ink, piece)}</Fragment>;
      if (!ink.dua) return piece;
      return piece.split(CALL).map((part, n) =>
        n % 2 ? (
          <span key={`${i}-${k}-${n}`} className="ya">
            {part}
          </span>
        ) : (
          part
        ),
      );
    });
  });
}

const SAFE = new Set(["strong", "em", "code", "del", "sup", "sub"]);

export function inline(nodes: Inline[], ink: Ink): ReactNode {
  return nodes.map((node, i) => {
    if (node.type === "text") return <Fragment key={i}>{plain(node.value, ink)}</Fragment>;
    const { tagName: tag, properties = {}, children } = node;
    if (tag === "br") return <br key={i} />;
    if (tag === "a" && typeof properties.href === "string" && properties.href) {
      const away = /^https?:/.test(properties.href);
      return (
        <a key={i} href={properties.href} {...(away ? { target: "_blank", rel: "noopener nofollow" } : {})}>
          {inline(children, { ...ink, linked: true })}
        </a>
      );
    }
    if (tag === "strong") {
      const cite = citation(textOf(node));
      const words = inline(children, cite ? { ...ink, linked: true } : ink);
      return <strong key={i}>{cite ? sourceLink(cite, ink, words) : words}</strong>;
    }
    if (tag === "img") return typeof properties.alt === "string" ? properties.alt : null;
    return createElement(SAFE.has(tag) ? tag : "span", { key: i }, inline(children, ink));
  });
}

/** Words that open with a short label ("Budget: …"): the label stands out, as where the text has it in bold itself. */
function labelled(nodes: Inline[], ink: Ink): ReactNode {
  const end = labelEnd(nodes);
  const first = nodes[0];
  if (!end || first?.type !== "text") return inline(nodes, ink);
  return (
    <>
      <strong>{plain(first.value.slice(0, end), ink)}</strong>
      {inline([{ type: "text", value: first.value.slice(end) }, ...nodes.slice(1)], ink)}
    </>
  );
}

/** "Lensa pertama, bahasa dan kekuasaan. …": its first words in the colour of the text's titles. */
function throughLens(nodes: Inline[], ink: Ink): ReactNode {
  const [first, ...rest] = nodes;
  const bold = isElement(first, "strong");
  const words = first ? textOf(first) : "";
  const opening = LENS_OPENING.exec(words)?.[0];
  if (!opening || !(bold || first?.type === "text")) return inline(nodes, ink);
  return (
    <>
      <b className="rona">{plain(opening, ink)}</b>
      {bold
        ? inline([{ ...first, children: [{ type: "text", value: words.slice(opening.length) }] }], ink)
        : plain(words.slice(opening.length), ink)}
      {inline(rest, ink)}
    </>
  );
}

const classes = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ") || undefined;

function sheet(piece: Piece): string | false {
  if (!piece.dua) return false;
  return ["dz", piece.dua.first && "dz-a", piece.dua.last && "dz-z", piece.dua.verse && "dz-q"]
    .filter(Boolean)
    .join(" ");
}

/** A book with its Arabic chapter: the name of the book is not Arabic, and gets the letters of the page. */
function drawBook(nodes: Inline[], ink: Ink, key: number, id?: string): ReactNode {
  const source = bookAndChapter(textOf(nodes), ink.locale);
  return (
    source && (
      <Fragment key={key}>
        <p id={id}>
          <strong>{source.book}</strong>
        </p>
        <p className="ar" lang="ar" dir="rtl">
          <strong>{forScreen(source.chapter)}</strong>
        </p>
      </Fragment>
    )
  );
}

const opening = (nodes: Inline[], ink: Ink) => (ink.labels ? shownLabels(nodes) : nodes);

function drawBlock(block: Block, ink: Ink, key: number): ReactNode {
  switch (block.is) {
    case "words":
      return <p key={key}>{inline(opening(block.nodes, ink), ink)}</p>;
    case "arabic":
      return (
        drawBook(block.nodes, ink, key) ?? (
          <p key={key} className="ar" lang="ar" dir="rtl">
            {inline(block.nodes, { ...ink, arabic: true, linked: true })}
          </p>
        )
      );
    case "title":
      return <h3 key={key}>{inline(block.nodes, ink)}</h3>;
    case "quote":
      return <blockquote key={key}>{block.blocks.map((b, i) => drawBlock(b, ink, i))}</blockquote>;
    case "rule":
      return <hr key={key} />;
    case "list":
      return drawList(block, ink, key, false);
    case "other":
      return isElement(block.node, "pre") ? (
        <pre key={key}>{textOf(block.node)}</pre>
      ) : (
        <p key={key}>{inline([block.node], ink)}</p>
      );
  }
}

type ListLike = { ordered: boolean; start?: number; items: Block[][] };

function drawList(
  list: ListLike,
  ink: Ink,
  key: number,
  labels: boolean,
  more: { id?: string; className?: string } = {},
): ReactNode {
  const items = list.items.map((item, i) => {
    const [first, ...rest] = item;
    return (
      <li key={i}>
        {/* One paragraph needs no paragraph of its own in its item. */}
        {first?.is === "words"
          ? labels
            ? labelled(opening(first.nodes, ink), ink)
            : inline(opening(first.nodes, ink), ink)
          : first
            ? drawBlock(first, ink, 0)
            : null}
        {rest.map((block, k) => drawBlock(block, ink, k + 1))}
      </li>
    );
  });
  return list.ordered ? (
    <ol key={key} start={list.start} {...more}>
      {items}
    </ol>
  ) : (
    <ul key={key} {...more}>
      {items}
    </ul>
  );
}

function drawEvidence(piece: Extract<Piece, { is: "evidence" }>, ink: Ink, key: number): ReactNode {
  const { lines, from, cite, id } = piece;
  const lastArabic = lines.findLastIndex((l) => l.block.is === "arabic");
  const source = (nodes: Inline[], i: number) => <cite key={i}>{inline(nodes, ink)}</cite>;
  const under = lines.slice(lastArabic + 1);
  const only = under.filter((l) => !l.cite).length === 1;
  return (
    <figure
      key={key}
      id={id}
      className={classes(
        piece.dua ? "doa" : "ayat",
        !piece.dua && from !== "dua" && from,
        from === "dua" && !piece.dua && "doa",
        sheet(piece),
        piece.spoken && "bagian-v",
      )}
    >
      {lines
        .slice(0, lastArabic + 1)
        .map(({ block, cite: isCite }, i) => (isCite ? source(block.nodes, i) : drawBlock(block, ink, i)))}
      {(under.length > 0 || cite) && (
        <figcaption>
          {under.map(({ block, cite: isCite }, i) =>
            isCite ? (
              source(block.nodes, i)
            ) : only ? (
              <Fragment key={i}>{inline(block.nodes, { ...ink, dua: Boolean(piece.dua) })}</Fragment>
            ) : (
              drawBlock(block, ink, i)
            ),
          )}
          {cite && <cite data-tambahan="">{sourceLink(cite, ink, plain(cite, { ...ink, linked: true }))}</cite>}
        </figcaption>
      )}
    </figure>
  );
}

function drawPiece(piece: Piece, ink: Ink, key: number): ReactNode {
  const id = piece.id;
  if (piece.is === "evidence") return drawEvidence(piece, ink, key);
  if (piece.is === "asked")
    return (
      <div key={key} className="tj" id={id}>
        {piece.pieces.map((p, i) => drawPiece(p, ink, i))}
      </div>
    );
  if (piece.is === "arabic")
    return (
      drawBook(piece.nodes, ink, key, id) ?? (
        <p key={key} id={id} className={classes(sheet(piece), "ar", piece.spoken && "bagian-v")} lang="ar" dir="rtl">
          {inline(piece.nodes, { ...ink, arabic: true, linked: true })}
        </p>
      )
    );
  if (piece.is === "words") {
    const own = { ...ink, dua: Boolean(piece.dua) };
    const nodes = opening(piece.nodes, ink);
    const [first, ...rest] = nodes;
    return (
      <p
        key={key}
        id={id}
        className={classes(sheet(piece), piece.spoken && "bagian-v", piece.lead === "lens" && "par-l")}
      >
        {piece.lead === "title" && isElement(first) ? (
          <>
            <strong className="judul-p">{inline(first.children, own)}</strong>
            {inline(rest, own)}
          </>
        ) : piece.lead === "label" ? (
          labelled(nodes, own)
        ) : piece.lead === "lens" ? (
          throughLens(nodes, own)
        ) : (
          inline(nodes, own)
        )}
      </p>
    );
  }
  if (piece.is === "list")
    return drawList(piece, ink, key, piece.labels, { id, className: piece.labels ? "ruas-l" : undefined });
  return drawBlock(piece, ink, key);
}

const TONE: Record<Tone, string> = {
  questions: "pisah",
  lesson: "pisah pisah-2",
  source: "pisah pisah-3 asli",
  costs: "pisah pisah-2",
};

const PICTOGRAPHS = /[\p{Extended_Pictographic}\u200D\uFE0F\u{1F3FB}-\u{1F3FF}]+ ?/gu;
/** Titles without the little pictures some of them open with. */
const cleanTitle = (nodes: Inline[]): Inline[] =>
  nodes.map((node) =>
    node.type === "text"
      ? { ...node, value: node.value.replace(PICTOGRAPHS, "") }
      : { ...node, children: cleanTitle(node.children) },
  );

const rupiah = (amount: number) => `Rp ${String(amount).replace(/\B(?=(\d{3})+$)/g, ".")}`;

function drawPart(part: Part, i: number, all: Part[], names: ReadingNames, ink: Ink): ReactNode {
  const { id, title, tone, pieces, costs } = part;
  const Heading = title?.depth === 3 ? "h3" : "h2";
  const inside = (
    <>
      {title && <Heading>{inline(cleanTitle(title.nodes), { ...ink, linked: true })}</Heading>}
      {!title && tone && <h2 data-tambahan="">{tone === "costs" ? names.costs : names.questions}</h2>}
      {costs && (
        <table className="biaya-t" data-tambahan="">
          <tbody>
            {costs.map(({ name, amount }, k) => (
              <tr key={k}>
                <th scope="row">{name}</th>
                <td className="btg">
                  <i
                    style={{ width: `${Math.round((amount / Math.max(...costs.map((c) => c.amount))) * 1000) / 10}%` }}
                  />
                </td>
                <td>{rupiah(amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {pieces.map((piece, k) => drawPiece(piece, ink, k))}
    </>
  );
  // The Arabic source of a story, a second time as long as the story: closed, so nobody takes it for more of the text.
  if (tone === "source" && title)
    return (
      <section key={i} id={id} className={classes("bab", TONE[tone])}>
        <details>
          <summary>
            <Heading>{inline(cleanTitle(title.nodes), { ...ink, linked: true })}</Heading>
          </summary>
          {pieces.map((piece, k) => drawPiece(piece, ink, k))}
        </details>
      </section>
    );
  // A text without chapters is simply its paragraphs.
  if (!title && !tone && all.length === 1) return <Fragment key={i}>{inside}</Fragment>;
  return (
    <section key={i} id={id} className={classes("bab", tone && TONE[tone])}>
      {inside}
    </section>
  );
}

/** Some paragraphs on their own: an answer. */
export function Passages({ pieces }: { pieces: Piece[] }) {
  const ink: Ink = { locale: useLocale() };
  return pieces.map((piece, i) => drawPiece(piece, ink, i));
}

/** One line of a text (a question), without a paragraph around it. */
export function Line({ children }: { children: string }) {
  const ink: Ink = { locale: useLocale() };
  return readBlocks(children).map((block, i) => (
    <Fragment key={i}>{block.is === "words" ? inline(block.nodes, ink) : blockText(block)}</Fragment>
  ));
}

export function ReadingText({ reading, names, name }: { reading: Reading; names: ReadingNames; name: string }) {
  const locale = useLocale();
  const ink: Ink = { locale, labels: hasLabels(reading.kind, locale) };
  const [first, second] = reading.sermons;
  const sermon = ({ title, parts }: Reading["sermons"][number]) => (
    <>
      {title && <h2 className="sr">{inline(title, ink)}</h2>}
      {parts.map((part, i) => drawPart(part, i, parts, names, ink))}
    </>
  );
  return (
    <>
      <article className="naskah" id="naskah" aria-label={second ? names.first : name}>
        {sermon(first)}
      </article>
      {second && (
        <>
          <section className="duduk" id="duduk" aria-label={names.sit} data-tambahan="">
            <p>{names.sit}</p>
          </section>
          <article className="naskah" id="kedua" aria-label={names.second}>
            {sermon(second)}
          </article>
        </>
      )}
    </>
  );
}
