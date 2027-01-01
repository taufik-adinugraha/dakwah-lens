import type { ReactNode } from "react";
import { useLocale } from "next-intl";

import { isArabicParagraph } from "@/lib/inline-arabic";
import { readBlocks, textOf, type Block } from "@/sky/reading/markdown";
import { inline } from "@/sky/reading/ReadingText";

const ROW = /^\s*\|.*\|\s*$/;
const RULE = /^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/;

type Piece = { table: string[][] } | { text: string };

/** The tables of the text by themselves: the markdown library here knows none and would show the bars. */
export function tablesApart(text: string): Piece[] {
  const out: Piece[] = [];
  let lines: string[] = [];
  let rows: string[] = [];
  const endText = () => {
    if (lines.join("").trim()) out.push({ text: lines.join("\n") });
    lines = [];
  };
  const endTable = () => {
    if (rows.length > 1 && rows.some((r) => RULE.test(r))) {
      endText();
      out.push({
        table: rows
          .filter((r) => !RULE.test(r))
          .map((r) =>
            r
              .trim()
              .slice(1, -1)
              .split("|")
              .map((cell) => cell.trim()),
          ),
      });
    } else lines.push(...rows);
    rows = [];
  };
  for (const line of text.split("\n")) {
    if (ROW.test(line)) rows.push(line);
    else {
      if (rows.length) endTable();
      lines.push(line);
    }
  }
  if (rows.length) endTable();
  endText();
  return out;
}

/** The translations of ayat and hadith are plain lines; the only sign in them is `**` around bold words. The commentary
 *  quotes Arabic in the middle of its lines, and sometimes for a whole one. */
function PlainLines({ text, locale }: { text: string; locale: string }) {
  const draw = (value: string, arabic = false) => inline([{ type: "text", value }], { locale, arabic });
  return text
    .split(/\n+/)
    .filter((line) => line.trim())
    .map((line, i) =>
      isArabicParagraph(line) ? (
        <p key={i} className="ar" lang="ar" dir="rtl">
          {draw(line, true)}
        </p>
      ) : (
        <p key={i}>
          {line.split(/\*\*(.+?)\*\*/).map((part, k) => (k % 2 ? <strong key={k}>{draw(part)}</strong> : draw(part)))}
        </p>
      ),
    );
}

/** A translation from the kitab, as our database has it: the seven classics are written in markdown. */
export function KitabText({ children, markdown, lang }: { children: string; markdown: boolean; lang?: string }) {
  const locale = useLocale();
  if (!markdown) {
    return (
      <div className="teks" lang={lang}>
        <PlainLines text={children} locale={locale} />
      </div>
    );
  }
  const words = (text: string) =>
    inline(
      readBlocks(text).flatMap((b) => ("nodes" in b ? b.nodes : [])),
      { locale },
    );
  const draw = (block: Block, key: number): ReactNode => {
    switch (block.is) {
      case "words":
        return <p key={key}>{inline(block.nodes, { locale })}</p>;
      case "arabic":
        return (
          <p key={key} className="ar" lang="ar" dir="rtl">
            {inline(block.nodes, { locale, arabic: true })}
          </p>
        );
      case "title":
        return <h3 key={key}>{inline(block.nodes, { locale })}</h3>;
      case "quote":
        return <blockquote key={key}>{block.blocks.map(draw)}</blockquote>;
      case "rule":
        return <hr key={key} />;
      case "list": {
        const items = block.items.map((item, i) => (
          <li key={i}>
            {item.map((b, k) => (k === 0 && b.is === "words" ? inline(b.nodes, { locale }) : draw(b, k)))}
          </li>
        ));
        return block.ordered ? (
          <ol key={key} start={block.start}>
            {items}
          </ol>
        ) : (
          <ul key={key}>{items}</ul>
        );
      }
      case "other":
        return <p key={key}>{textOf(block.node)}</p>;
    }
  };
  return (
    <div className="teks" lang={lang}>
      {tablesApart(children).map((piece, i) =>
        "text" in piece ? (
          readBlocks(piece.text).map((block, k) => draw(block, i * 1000 + k))
        ) : (
          <table key={i}>
            <tbody>
              {piece.table.map((cells, r) => (
                <tr key={r}>
                  {cells.map((cell, c) => (r === 0 ? <th key={c}>{words(cell)}</th> : <td key={c}>{words(cell)}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        ),
      )}
    </div>
  );
}
