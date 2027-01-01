import Markdown from "react-markdown";

import { isArabicParagraph } from "@/lib/inline-arabic";

/**
 * The texts of the site (khutbah, kajian, articles …) come as markdown from the database. Here they become
 * a plain list of blocks, read by the same library that shows them elsewhere; `arrange.ts` finds out
 * what each block is, `ReadingText.tsx` draws it. No step may lose, change or add a word of the text.
 */
export type TextNode = { type: "text"; value: string };
export type ElementNode = {
  type: "element";
  tagName: string;
  properties?: Record<string, unknown>;
  children: Inline[];
};
export type Inline = TextNode | ElementNode;

export type Block =
  /** One paragraph, or one line of a paragraph that is written in lines. */
  | { is: "words"; nodes: Inline[] }
  | { is: "arabic"; nodes: Inline[] }
  | { is: "title"; depth: number; nodes: Inline[] }
  | { is: "list"; ordered: boolean; start?: number; items: Block[][] }
  | { is: "quote"; blocks: Block[] }
  | { is: "rule" }
  /** Code and whatever else nobody expects in a sermon: drawn as it is. */
  | { is: "other"; node: ElementNode };

export const isElement = (node: Inline | undefined, tag?: string): node is ElementNode =>
  node?.type === "element" && (!tag || node.tagName === tag);

export function textOf(node: Inline | Inline[] | undefined): string {
  if (!node) return "";
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (node.type === "text") return node.value;
  return node.tagName === "br" ? "\n" : textOf(node.children);
}

export function blockText(block: Block): string {
  switch (block.is) {
    case "rule":
      return "";
    case "other":
      return textOf(block.node);
    case "list":
      return block.items.map((item) => item.map(blockText).join("\n")).join("\n");
    case "quote":
      return block.blocks.map(blockText).join("\n");
    default:
      return textOf(block.nodes);
  }
}

type Root = { children: (Inline | { type: "comment" | "doctype" })[] };

/** The tree the markdown library makes, before it becomes React: with its own cleaning of links. */
export function parseMarkdown(markdown: string): Inline[] {
  let tree: Root | null = null;
  const keep = () => (root: unknown) => {
    tree = root as Root;
  };
  // A plain function without hooks; what it returns is not needed here.
  Markdown({ children: markdown, rehypePlugins: [keep] });
  return ((tree as Root | null)?.children ?? []).filter(
    (node): node is Inline => node.type === "element" || node.type === "text",
  );
}

/** Whether a new line in the source is meant as one. Our texts are never wrapped by hand, but an old row
 *  may be: there a line stops in the middle of a sentence, and the next one just goes on. */
function startsLine(before: string, after: string, bold: boolean): boolean {
  const a = before.trimEnd();
  const b = after.trimStart();
  if (!a || !b) return true;
  if (bold || a.length < 50 || isArabicParagraph(a) || isArabicParagraph(b.split("\n")[0])) return true;
  return /[.!?:;…"”’)\]]$/.test(a) || /^["“‘(\d•–—-]/.test(b);
}

/** The lines of one paragraph. */
export function linesOf(nodes: Inline[]): Inline[][] {
  const lines: Inline[][] = [[]];
  const rest = (i: number, value: string) => value + textOf(nodes.slice(i + 1));
  nodes.forEach((node, i) => {
    const line = () => lines[lines.length - 1];
    if (isElement(node, "br")) {
      lines.push([]);
      return;
    }
    if (node.type !== "text" || !node.value.includes("\n")) {
      line().push(node);
      return;
    }
    const pieces = node.value.split("\n");
    pieces.forEach((piece, k) => {
      if (k > 0) {
        const after = rest(i, pieces.slice(k).join("\n"));
        const bold = !pieces.slice(k).join("").trim() && isElement(nodes[i + 1], "strong");
        if (startsLine(textOf(line()), after, bold)) lines.push([]);
        else line().push({ type: "text", value: " " });
      }
      if (piece) line().push({ type: "text", value: piece });
    });
  });
  return lines.map(trimmed).filter((line) => textOf(line).trim());
}

/** Without the white space at both ends of the line. */
function trimmed(line: Inline[]): Inline[] {
  const out = [...line];
  while (out[0]?.type === "text" && !out[0].value.trim()) out.shift();
  while (out.length) {
    const last = out[out.length - 1];
    if (last.type !== "text" || last.value.trim()) break;
    out.pop();
  }
  const first = out[0];
  if (first?.type === "text") out[0] = { type: "text", value: first.value.trimStart() };
  const last = out[out.length - 1];
  if (last?.type === "text") out[out.length - 1] = { type: "text", value: last.value.trimEnd() };
  return out;
}

const paragraph = (nodes: Inline[]): Block[] =>
  linesOf(nodes).map((line) => ({ is: isArabicParagraph(textOf(line)) ? "arabic" : "words", nodes: line }));

const INLINE = new Set(["strong", "em", "a", "code", "del", "br", "span", "img", "sup", "sub"]);

export function blocksOf(nodes: Inline[]): Block[] {
  const out: Block[] = [];
  let loose: Inline[] = [];
  // Words that stand in a list item or a quote without a paragraph around them.
  const flush = () => {
    if (loose.length) out.push(...paragraph(loose));
    loose = [];
  };
  for (const node of nodes) {
    if (node.type === "text" || INLINE.has(node.tagName)) {
      if (node.type !== "text" || node.value.trim() || loose.length) loose.push(node);
      continue;
    }
    flush();
    const { tagName: tag, children } = node;
    const heading = /^h([1-6])$/.exec(tag);
    if (tag === "p") out.push(...paragraph(children));
    else if (heading) out.push({ is: "title", depth: Number(heading[1]), nodes: children });
    else if (tag === "blockquote") out.push({ is: "quote", blocks: blocksOf(children) });
    else if (tag === "hr") out.push({ is: "rule" });
    else if (tag === "ul" || tag === "ol") {
      const start = Number(node.properties?.start);
      out.push({
        is: "list",
        ordered: tag === "ol",
        ...(start > 1 ? { start } : {}),
        items: children.filter((li): li is ElementNode => isElement(li, "li")).map((li) => blocksOf(li.children)),
      });
    } else out.push({ is: "other", node });
  }
  flush();
  return out;
}

export const readBlocks = (markdown: string): Block[] => blocksOf(parseMarkdown(markdown));
