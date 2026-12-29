import { Children, Fragment, isValidElement, type ReactNode } from "react";

/**
 * Wrap inline Arabic-script runs in <bdi dir="rtl" lang="ar" font-arabic> so a
 * paragraph that mixes Indonesian prose with an inline Arabic phrase
 * renders the Arabic in its proper script direction + sacred-text font,
 * without flipping the surrounding paragraph to dir="rtl" (which would
 * bidi-reorder the Latin text into the jumbled output the user reported
 * 2026-06-06).
 *
 * Why <bdi> and not just <span dir="rtl">: <bdi> means "Bi-Directional
 * Isolate" — the browser treats its content's directionality as opaque
 * to the surrounding paragraph, so an Arabic phrase mid-sentence
 * doesn't drag adjacent Indonesian words into its own direction.
 *
 * Standalone Arabic paragraphs (≥40% Arabic, <15% Latin) are already
 * handled at the paragraph level — caller checks the threshold and
 * renders the green Amiri card with dir="rtl" before deferring here.
 * This function is for the IN-PROSE inline case: prose with a 1-2-line
 * Arabic phrase that should keep flowing inline.
 *
 * Recursive: walks element children so an Arabic phrase nested inside
 * <em>, <strong>, etc. also gets the wrapper.
 *
 * A run starts at the first Arabic letter and goes on over spaces, punctuation, brackets and digits as
 * long as Arabic follows. It used to stop at every full stop, comma, colon and bracket: a hadith of two
 * sentences became two pieces, and inside a left-to-right paragraph the second piece stood where an
 * Arabic reader begins, so the hadith was read back to front. In the khutbah that quotes QS 49:11 the
 * لا ("do not") even stood behind the words it forbids (found 28 December 2026).
 *
 * A run with fewer than three Arabic signs (a lone ﷺ, a two-letter word in a sentence) is left to the
 * browser.
 */

const AR = "\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF";
/** What may stand between two pieces of one Arabic text: anything but a letter of another script. */
const BETWEEN = `(?:[^\\p{L}${AR}])`;
const ARABIC_RUN_RE = new RegExp(`[${AR}](?:${BETWEEN}*[${AR}])*`, "gu");
const ARABIC_SIGN_RE = new RegExp(`[${AR}]`, "gu");

const CLOSES: Record<string, string> = { "{": "}", "(": ")", "[": "]", "«": "»", "“": "”" };

function countArabic(text: string): number {
  return text.match(ARABIC_SIGN_RE)?.length ?? 0;
}

/** Where the run really ends: a bracket opened inside it takes its closing half along. */
function endOfRun(text: string, start: number, end: number): number {
  const open: string[] = [];
  for (const ch of text.slice(start, end)) {
    if (open.length && ch === open[open.length - 1]) open.pop();
    else if (CLOSES[ch]) open.push(CLOSES[ch]);
  }
  while (open.length && text[end] === open[open.length - 1]) {
    open.pop();
    end += 1;
  }
  return end;
}

/** The plain text of rendered markdown. */
export function plainText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(plainText).join("");
  if (isValidElement(node)) {
    return plainText((node as React.ReactElement<{ children?: ReactNode }>).props.children);
  }
  return "";
}

/**
 * A paragraph that is itself Arabic (a verse, a hadith, a du'a on its own lines), as against Indonesian
 * prose that quotes some. Such a paragraph is set right to left as one block, never as inline runs.
 */
export function isArabicParagraph(text: string): boolean {
  const arabic = countArabic(text);
  if (arabic < 10) return false;
  const solid = text.replace(/\s/g, "").length || 1;
  const latin = text.match(/[A-Za-z]/g)?.length ?? 0;
  return arabic / solid >= 0.4 && latin / solid < 0.15;
}

export function wrapInlineArabic(children: ReactNode): ReactNode {
  return mapChildren(children, (node, key) => {
    if (typeof node === "string") {
      return splitArabicRuns(node, key);
    }
    if (typeof node === "number" || node === null || node === undefined) {
      return node;
    }
    if (isValidElement(node)) {
      const el = node as React.ReactElement<{ children?: ReactNode }>;
      if (el.props && "children" in el.props) {
        const wrapped = wrapInlineArabic(el.props.children);
        // Only clone if children changed — avoids needless re-renders
        // when the subtree has no Arabic at all.
        if (wrapped !== el.props.children) {
          return {
            ...el,
            props: { ...el.props, children: wrapped },
            key: el.key ?? key,
          } as ReactNode;
        }
      }
      return el;
    }
    return node;
  });
}

/** The pieces of a text, Arabic and not, in their order. A run with fewer than `least` Arabic signs stays
 *  with its neighbours. */
export function arabicRuns(text: string, least = 3): { text: string; arabic: boolean }[] {
  const pieces: { text: string; arabic: boolean }[] = [];
  let cursor = 0;
  for (const match of text.matchAll(ARABIC_RUN_RE)) {
    if (countArabic(match[0]) < least) continue;
    const start = match.index;
    const end = endOfRun(text, start, start + match[0].length);
    if (start > cursor) pieces.push({ text: text.slice(cursor, start), arabic: false });
    pieces.push({ text: text.slice(start, end), arabic: true });
    cursor = end;
  }
  if (cursor < text.length || !pieces.length) pieces.push({ text: text.slice(cursor), arabic: false });
  return pieces;
}

function splitArabicRuns(text: string, baseKey: string | number): ReactNode {
  const runs = arabicRuns(text);
  if (!runs.some((run) => run.arabic)) return text;
  return (
    <Fragment key={`${baseKey}-frag`}>
      {runs.map((run, i) =>
        run.arabic ? (
          <bdi key={`${baseKey}-ar-${i}`} dir="rtl" lang="ar" className="font-arabic text-[1.1em]">
            {run.text}
          </bdi>
        ) : (
          run.text
        ),
      )}
    </Fragment>
  );
}

function mapChildren(
  children: ReactNode,
  fn: (node: ReactNode, key: number) => ReactNode,
): ReactNode {
  const arr = Children.toArray(children);
  const out: ReactNode[] = [];
  let mutated = false;
  arr.forEach((node, i) => {
    const mapped = fn(node, i);
    if (mapped !== node) mutated = true;
    out.push(mapped);
  });
  return mutated ? out : children;
}
