import {
  CITATION,
  CLOSING_FORMULA,
  foldArabic,
  introducesDua,
  lastSentence,
  opensAsDua,
  QUOTE_INTRO,
} from "@/lib/khutbah-kultum";
import { parseReference } from "@/lib/kitab-reference";

import { blockText, isElement, readBlocks, textOf, type Block, type Inline } from "./markdown";

/**
 * Finds out how a text is built (evidence with its translation and source, du'a, questions and answers,
 * lesson, budget, original source, chapters) from its structure alone, because every week brings
 * new ones. What isn't recognised stays an ordinary paragraph: a text built in another way is still a
 * good page. Blocks are only put together and marked here, never rewritten and never put in another order.
 */
export type ReadingKind =
  "khutbah" | "kultum" | "kajian" | "kisah" | "home" | "content" | "action" | "fiqh" | "tafsir" | "article";

/** Where an evidence comes from decides its colour. */
export type EvidenceFrom = "quran" | "hadith" | "story" | "dua";

type Mark = {
  /** Belongs to the sheet of du'a; the first and the last block of that sheet close it. */
  dua?: { first: boolean; last: boolean; verse?: boolean };
  /** Its opening words in bold are the title of a step, or only stand out; or it is one of the students' lenses. */
  lead?: "title" | "label" | "lens";
  /** Can be reached from the list of contents. */
  id?: string;
  /** Said aloud in front of the camera (the script of a video). */
  spoken?: boolean;
};

export type Piece = Mark &
  (
    | Exclude<Block, { is: "list" }>
    | { is: "list"; ordered: boolean; start?: number; items: Block[][]; labels: boolean }
    | {
        is: "evidence";
        from: EvidenceFrom;
        /** In the order they are written; `cite` = a line that is nothing but the source. */
        lines: { block: Extract<Block, { is: "words" | "arabic" }>; cite: boolean }[];
        /** The source named in the sentence above, when none stands at the passage itself. */
        cite?: string;
      }
    | { is: "asked"; pieces: Piece[] }
  );

export type Tone = "questions" | "lesson" | "source" | "costs";

export type Part = {
  id?: string;
  title?: { depth: 2 | 3; nodes: Inline[] };
  tone?: Tone;
  pieces: Piece[];
  /** Made from the amounts in the text. */
  costs?: { name: string; amount: number }[];
};

export type Reading = {
  kind: ReadingKind;
  /** Two for a khutbah whose second sermon was found: between them the khatib sits down. */
  sermons: { title?: Inline[]; parts: Part[] }[];
  contents: { id: string; name: string }[];
  /** The words to say in front of the camera, one entry per paragraph. */
  spoken: string[];
  minutes: number;
};

/** What the page itself calls things, in its language. */
export type ReadingNames = {
  opening: string;
  story: string;
  before: string;
  first: string;
  sit: string;
  second: string;
  dua: string;
  questions: string;
  costs: string;
};

/** How the students' article opens a paragraph that looks at the question through one lens. */
export const LENS_OPENING =
  /^\W*(lensa\s+(?:ke-?\w+|pertama|kedua|ketiga|keempat|kelima|keenam|terakhir|\d+)|(?:first|second|third|fourth|fifth|last)\s+lens)\b/i;

/* ---------- what one block is ---------- */

const SALAWAT = /^اللهم\s+صل/;
const VERSE_OF_SALAWAT = /^ان\s+الله\s+وملايكته\s+يصلون/;
const folded = (block: Block) =>
  foldArabic(blockText(block))
    .replace(/[ًٌٍۭۢؐ-ؚ]/g, "")
    .replace(/^[^ء-ي]+/, "")
    .replace(/ئ/g, "ي");

/** The text without what surrounds a source: "— **Sahih Muslim 2563a**.", "(QS. Al-Ahqaf: 15)", "Dalil: …". */
const bare = (text: string) =>
  text
    .trim()
    .replace(/^[—–-]\s*/, "")
    .replace(/^(?:dalil|sumber)\s*:\s*/i, "")
    .replace(/^[([]+|[)\].,;\s]+$/g, "")
    .trim();

/** The reference a piece of text consists of, else null. */
export function citation(text: string): string | null {
  const t = bare(text);
  if (t.length > 170 || /["“”«»]/.test(t)) return null;
  return /^(?:Q\.?\s?S\.?\s|Al-Qur['’]?an\b|Ibnu Jama['’]ah, )/.test(t) || CITATION.test(t) || parseReference(t)
    ? t
    : null;
}
const isVerse = (cite: string) =>
  /^(?:Q\.?\s?S\.?\s|Al-Qur['’]?an\b)/.test(cite) || parseReference(cite)?.corpus === "quran";

/** A paragraph that is nothing but a source. */
const citeLine = (block: Block | undefined): string | null =>
  block?.is === "words" && !/[:,]\s*$/.test(blockText(block)) ? citation(blockText(block)) : null;

const boldSpans = (nodes: Inline[]): string[] =>
  nodes.flatMap((n) => (isElement(n) ? (n.tagName === "strong" ? [textOf(n)] : boldSpans(n.children)) : []));

const PLAIN_VERSE = /\bQS\.?\s[A-Z][\p{L}'’-]+(?:\s[A-Z][\p{L}'’-]+)?\s?:\s?\d+(?:\s?[-–]\s?\d+)?/gu;

/** The last source named in a paragraph. */
function namedSource(block: Block | undefined): string | null {
  if (block?.is !== "words") return null;
  const bold = boldSpans(block.nodes)
    .map(citation)
    .filter((c) => c !== null);
  if (bold.length) return bold[bold.length - 1];
  const plain = blockText(block).match(PLAIN_VERSE);
  return plain ? plain[plain.length - 1] : null;
}

const introduces = (block: Block | undefined) => block?.is === "words" && QUOTE_INTRO.test(blockText(block).trim());

const allItalic = (nodes: Inline[]) => nodes.length > 0 && nodes.every((n) => isElement(n, "em") || !textOf(n).trim());

/** The words after an Arabic passage are its translation when they are quoted, when they say so, or when only a source follows. */
function isTranslation(block: Block | undefined, next: Block | undefined): boolean {
  if (block?.is !== "words") return false;
  const text = blockText(block).trim();
  if (introduces(block)) return false;
  if (/^[(]?["“‘«]|^artinya\b|^\(?terjemah/i.test(text) || allItalic(block.nodes)) return true;
  // «source» — "translation"
  const lead = /^(.{4,170}?)\s*[—–:]\s*["“]/.exec(text);
  if (lead && citation(lead[1])) return true;
  return citeLine(next) !== null;
}

const PETITION = /(?:^|[.!?:;,…]["”]?\s+|["“])(?:Ya (?:Allah|Rabb|Tuhan)|O Allah|Rabbana)\b/;
const isDuaArabic = (block: Block | undefined) => block?.is === "arabic" && opensAsDua(blockText(block));

/* ---------- step 1: a passage, its translation and its source become one ---------- */

/** Quotes around Arabic are only the way it is written; what stands in them goes on as blocks of the text. */
function unquote(blocks: Block[]): Block[] {
  return blocks.flatMap((block, i): Block[] => {
    if (block.is !== "quote") return [block];
    const inside = unquote(block.blocks);
    const arabic = inside.some((b) => b.is === "arabic");
    const after = blocks[i - 1];
    const beside = after?.is === "arabic" || (after?.is === "quote" && after.blocks.some((b) => b.is === "arabic"));
    return arabic || beside ? inside : [block];
  });
}

function evidences(blocks: Block[], kind: ReadingKind): Piece[] {
  const out: Piece[] = [];
  let i = 0;
  while (i < blocks.length) {
    const block = blocks[i];
    if (block.is === "list") {
      out.push({ ...block, labels: labelled(block.items) });
      i += 1;
      continue;
    }
    if (block.is !== "arabic") {
      out.push(block);
      i += 1;
      continue;
    }
    let end = i;
    while (blocks[end + 1]?.is === "arabic") end += 1;
    // What the passage before has taken already (its own source) announces nothing here.
    const before = out[out.length - 1] === blocks[i - 1] ? blocks[i - 1] : undefined;
    const citeBefore = citeLine(before);
    const intro = citeBefore !== null ? blocks[i - 2] : before;
    const led = introduces(intro) || citeBefore !== null;

    // What follows: a translation and a source, in either order.
    const after: { block: Extract<Block, { is: "words" }>; cite: boolean }[] = [];
    let k = end + 1;
    for (; k < blocks.length && after.length < 4; k += 1) {
      const next = blocks[k];
      if (next.is !== "words") break;
      const cite = citeLine(next) !== null;
      const said = after.filter((a) => !a.cite).length;
      if (cite && !after.some((a) => a.cite)) after.push({ block: next, cite: true });
      else if (!cite && said === 0 && isTranslation(next, blocks[k + 1])) after.push({ block: next, cite: false });
      else if (!cite && said > 0 && said < end - i + 1 && /^["“]/.test(blockText(next)))
        after.push({ block: next, cite: false });
      else break;
    }

    const printed =
      citeBefore ??
      after.map((a) => (a.cite ? citeLine(a.block) : (inBrackets(a.block) ?? null))).find((c) => c !== null) ??
      null;
    const named = printed === null && led ? namedSource(intro) : null;
    if (!after.length && named === null && citeBefore === null) {
      out.push(...blocks.slice(i, end + 1).map((b) => b as Piece));
      i = end + 1;
      continue;
    }
    // Of several Arabic paragraphs only the last one is translated, unless a sentence announces them together.
    const from = led || named !== null ? i : end;
    out.push(...blocks.slice(i, from).map((b) => b as Piece));
    const lines: Extract<Piece, { is: "evidence" }>["lines"] = [];
    if (citeBefore !== null && from === i) {
      out.pop();
      lines.push({ block: before as Extract<Block, { is: "words" }>, cite: true });
    }
    for (const b of blocks.slice(from, end + 1))
      lines.push({ block: b as Extract<Block, { is: "arabic" }>, cite: false });
    lines.push(...after);
    const source = printed ?? named;
    const dua =
      isDuaArabic(blocks[from]) && !(source && isVerse(source)) && (!source || introducesDua(introSentence(intro)));
    out.push({
      is: "evidence",
      from: dua ? "dua" : source ? (isVerse(source) ? "quran" : "hadith") : kind === "kisah" ? "story" : "hadith",
      lines,
      ...(named ? { cite: named } : {}),
    });
    i = end + 1 + after.length;
  }
  return out;
}

const introSentence = (block: Block | undefined) => (block?.is === "words" ? lastSentence(blockText(block)) : "");

/** `"…" (Sahih Muslim 2564a)`: the source at the end of the translation, or in front of it. */
function inBrackets(block: Extract<Block, { is: "words" }>): string | null {
  const text = blockText(block).trim();
  const end = /[(—–]\s*([^()"“”]{4,170})\)?[.\s]*$/.exec(text);
  const start = /^([^"“]{4,170}?)\s*[—–:]\s*["“]/.exec(text);
  return (end && citation(end[1])) || (start && citation(start[1])) || null;
}

/** Items that each open with a short label and a colon ("Budget: …", "Jika anak diam: …"). */
function labelled(items: Block[][]): boolean {
  const with_ = items.filter((item) => item[0]?.is === "words" && labelEnd(item[0].nodes) > 0);
  return items.length >= 2 && with_.length === items.length;
}

/** Where such a label ends in the first text of the paragraph; 0 = there is none, or it is bold already. */
export function labelEnd(nodes: Inline[]): number {
  const first = nodes[0];
  if (first?.type !== "text") return 0;
  const match = /^[^\n:]{2,120}?:(?=\s)/.exec(first.value);
  if (!match) return 0;
  // No whole sentence before the colon, except inside quotation marks.
  return /[.!?]\s/.test(match[0].replace(/["“][^"”]*["”]/g, "")) ? 0 : match[0].length;
}

/* ---------- step 2: chapters ---------- */

const TONES: [Tone, RegExp][] = [
  ["questions", /\btanya\b|\bq\s*&\s*a\b|^pertanyaan (?:jamaah|yang sering)|questions? and answers?/i],
  ["lesson", /^(?:\W*)(?:pelajaran|ibrah|hikmah|catatan ibrah|the lesson|lessons?)\b/i],
  ["source", /^(?:\W*)(?:sumber|teks asli|rujukan asli|original (?:source|text)|source)\b/i],
];
const NUMBER =
  "(?:\\d+|ke-?\\w+|pertama|kedua|ketiga|keempat|kelima|keenam|satu|dua|tiga|empat|lima|one|two|three|four|five)";
const STEP = new RegExp(
  `^\\W*(?:langkah|percakapan|sesi|kegiatan|hari|poin|bagian|step|point|session)\\s+${NUMBER}\\b`,
  "i",
);
/** "Poin Pertama: ", "Langkah 2 — ", "3. " in front of a title. */
const NUMBERED = new RegExp(
  `^(?:(?:langkah|percakapan|sesi|kegiatan|hari|poin|bagian|step|point|session)\\s+${NUMBER}\\b\\s*[:.—–-]?\\s*|\\d+[.)]\\s+)`,
  "i",
);

/** A name for the list of contents: without number, minutes and little pictures. */
export function shortName(title: string): string {
  const plain = title
    .replace(/[\p{Extended_Pictographic}\u200D\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const cut = plain
    .replace(NUMBERED, "")
    .replace(/^\([^()]*\)\s*[—–:-]\s*/, "")
    .replace(/\s*\([^()]*\)\s*[.:]?$/, "")
    .replace(/^["“](.*)["”]$/, "$1")
    .replace(/[\s.:,;—–-]+$/, "")
    .trim();
  const name = cut || plain.replace(/[\s.:]+$/, "");
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** The words in bold a paragraph opens with. */
export function leadOf(piece: Block | Piece): string | null {
  if (piece.is !== "words") return null;
  const first = piece.nodes[0];
  if (!isElement(first, "strong")) return null;
  const text = textOf(first).trim();
  return text && !citation(text) ? text : null;
}

/** A paragraph that is a heading in all but its sign: bold from beginning to end, short, and not a source. */
function boldTitle(block: Block, next: Block | undefined): boolean {
  if (block.is !== "words" || !next || next.is === "arabic" || next.is === "rule") return false;
  const lead = leadOf(block);
  if (!lead || lead !== blockText(block).trim() || lead.length > 110) return false;
  return STEP.test(lead) || (!/[.,;:]$/.test(lead) && TONES.some(([, re]) => re.test(lead)));
}

function chapters(blocks: Block[]): { title?: { depth: number; nodes: Inline[] }; blocks: Block[] }[] {
  const out: { title?: { depth: number; nodes: Inline[] }; blocks: Block[] }[] = [{ blocks: [] }];
  const headed = blocks.some((b) => b.is === "title");
  const least = Math.min(6, ...blocks.map((b) => (b.is === "title" ? b.depth : 6)));
  blocks.forEach((block, i) => {
    if (block.is === "title") out.push({ title: { depth: block.depth - least, nodes: block.nodes }, blocks: [] });
    else if (!headed && boldTitle(block, blocks[i + 1]))
      out.push({ title: { depth: 0, nodes: (block as Extract<Block, { is: "words" }>).nodes }, blocks: [] });
    else out[out.length - 1].blocks.push(block);
  });
  return out.filter((c) => c.title || c.blocks.length);
}

/* ---------- step 3: questions with their answers ---------- */

const ASK = /^(?:tanya|t|q|pertanyaan|question)\s*\d*\s*[.:]/i;
const ANSWER = /^(?:jawab|j|a|jawaban|answer)\s*\d*\s*[.:]/i;
const CLOSING =
  /^(?:wassalam|demikian|mari(?:lah)? (?:kita )?(?:tutup|berdoa|akhiri)|ibu-ibu,? mari|semoga allah|sebagai penutup|penutup)/i;

/** Under a heading that announces questions they need no mark of their own: `**Ibu A:** "…?"`, `*"…?"*`, `**…?** …`. */
function asks(piece: Piece): boolean {
  if (piece.is !== "words" || !piece.nodes[0] || piece.nodes[0].type === "text") return false;
  const first = textOf(piece.nodes[0]).trim();
  if (ANSWER.test(first)) return false;
  return first.includes("?") || (first.length <= 30 && /:$/.test(first) && blockText(piece).includes("?"));
}

function questions(pieces: Piece[], announced: boolean): Piece[] {
  const marked = pieces.some((p) => p.is === "words" && ASK.test(blockText(p)));
  if (announced && !marked) {
    const out: Piece[] = [];
    for (const piece of pieces) {
      const open = out[out.length - 1];
      if (asks(piece)) out.push({ is: "asked", pieces: [piece] });
      else if (
        open?.is === "asked" &&
        !(
          open.pieces.length > 1 &&
          piece.is === "words" &&
          (CLOSING.test(blockText(piece)) || PETITION.test(blockText(piece)))
        )
      )
        open.pieces.push(piece);
      else out.push(piece);
    }
    return out;
  }
  const out: Piece[] = [];
  let open: Extract<Piece, { is: "asked" }> | null = null;
  let answered = false;
  const more = (from: number) => pieces.slice(from).some((p) => p.is === "words" && ASK.test(blockText(p)));
  pieces.forEach((piece, i) => {
    const text = piece.is === "words" ? blockText(piece).trim() : "";
    if (
      ASK.test(text) &&
      (more(i + 1) || pieces.slice(i + 1, i + 6).some((p) => p.is === "words" && ANSWER.test(blockText(p))))
    ) {
      open = { is: "asked", pieces: [piece] };
      answered = false;
      out.push(open);
      return;
    }
    if (open) {
      if (ANSWER.test(text)) answered = true;
      // The last answer: where it ends is not written. Passages and lists still belong to it, a farewell doesn't.
      const goesOn =
        !answered ||
        piece.is !== "words" ||
        ANSWER.test(text) ||
        more(i + 1) ||
        !(CLOSING.test(text) || PETITION.test(text));
      if (goesOn) {
        open.pieces.push(piece);
        return;
      }
      open = null;
    }
    out.push(piece);
  });
  return out;
}

/* ---------- step 4: the sheet of du'a ---------- */

function duas(pieces: Piece[], closing: boolean): void {
  const spoken = pieces.findIndex((p) => p.is === "words");
  const is = pieces.map((p, i) => {
    if (p.is === "evidence") return p.from === "dua";
    // Praise and salawat at the opening of a sermon are no du'a sheet.
    if (p.is === "arabic")
      return isDuaArabic(p) && (i > spoken && spoken >= 0 ? true : !SALAWAT.test(folded(p)) && i > 0);
    if (p.is !== "words") return false;
    const text = blockText(p);
    return PETITION.test(text) && !/^["“]/.test(text.trim()) && (closing ? i >= pieces.length * 0.5 : true);
  });
  // The verse that calls to salawat, or a short sentence, between two du'a: one sheet, not two.
  for (let i = 1; i < pieces.length - 1; i += 1) {
    if (is[i] || !is[i - 1] || !is[i + 1]) continue;
    const p = pieces[i];
    if (
      p.is === "arabic" ||
      (p.is === "words" && blockText(p).length < 200) ||
      (p.is === "evidence" && p.from === "quran")
    )
      is[i] = true;
  }
  // The verse of the salawat goes with the salawat that closes the du'a.
  let i = 0;
  while (i < pieces.length) {
    if (!is[i]) {
      i += 1;
      continue;
    }
    let end = i;
    while (is[end + 1]) end += 1;
    const run = pieces.slice(i, end + 1);
    const asks = run.some((p) => !(p.is === "arabic" && SALAWAT.test(folded(p))));
    // One sentence with "Ya Allah" in the middle of a text is part of the text.
    const alone = run.length === 1 && run[0].is === "words" && !(closing && end >= pieces.length * 0.7);
    if (asks && !alone)
      run.forEach((p, k) => {
        p.dua = { first: k === 0, last: k === run.length - 1, ...(verseOfSalawat(p) ? { verse: true } : {}) };
      });
    i = end + 1;
  }
}
const verseOfSalawat = (p: Piece) => p.is === "arabic" && VERSE_OF_SALAWAT.test(folded(p));

/* ---------- a khutbah: where the second sermon begins ---------- */

const SECOND = /^\W*khutbah\s+(?:kedua|ke-?2|ii)\b|^\W*second\s+(?:khutbah|sermon)\b/i;
const FIRST = /^\W*khutbah\s+(?:pertama|ke-?1|i)\b|^\W*first\s+(?:khutbah|sermon)\b/i;
const isSermonName = (block: Block, name: RegExp) =>
  (block.is === "title" || (block.is === "words" && leadOf(block) === blockText(block).trim())) &&
  name.test(blockText(block)) &&
  blockText(block).length < 60;

function sermons(blocks: Block[]): { title?: Inline[]; blocks: Block[] }[] {
  let at = blocks.findIndex((b) => isSermonName(b, SECOND));
  let title: Inline[] | undefined;
  if (at >= 0) title = nodesOf(blocks[at]);
  else {
    // Not announced: it begins after the formula that closes the first one, with praise in Arabic.
    const closes = (b: Block) => b.is === "arabic" && CLOSING_FORMULA.test(foldArabic(blockText(b)));
    let last = blocks.findIndex(closes);
    if (last < 0) return [cutFirst(blocks)];
    while (
      blocks[last + 1] &&
      (closes(blocks[last + 1]) ||
        (blocks[last + 1].is === "arabic" &&
          !/^(?:ان )?الحمد/.test(folded(blocks[last + 1])) &&
          !SALAWAT.test(folded(blocks[last + 1]))))
    )
      last += 1;
    at = last + 1;
    // A rule or a translation of the formula still belongs to the first sermon.
    while (blocks[at] && (blocks[at].is === "rule" || isTranslation(blocks[at], undefined))) at += 1;
  }
  const second = blocks.slice(title ? at + 1 : at);
  if (!second.length || !blocks.slice(0, at).length) return [cutFirst(blocks)];
  return [cutFirst(blocks.slice(0, at)), { title, blocks: second }];
}
const nodesOf = (block: Block): Inline[] => ("nodes" in block ? block.nodes : []);
function cutFirst(blocks: Block[]): { title?: Inline[]; blocks: Block[] } {
  const i = blocks.findIndex((b) => isSermonName(b, FIRST));
  return i === 0 ? { title: nodesOf(blocks[0]), blocks: blocks.slice(1) } : { blocks };
}

/* ---------- a video: what is said ---------- */

const SAID = /^\W*(?:hook|body|isi|cta|ajakan|pembuka|penutup|closing|opening)\b/i;

function script(pieces: Piece[]): string[] {
  const marks = pieces.map((p) => SAID.test(leadOf(p) ?? ""));
  if (marks.filter(Boolean).length < 2) return [];
  const out: string[] = [];
  let on = false;
  pieces.forEach((p, i) => {
    if (marks[i]) on = true;
    else if (leadOf(p)) on = false;
    if (!on || (p.is !== "words" && p.is !== "arabic" && p.is !== "evidence")) return;
    p.spoken = true;
    if (marks[i]) p.lead = "title";
    const blocks = p.is === "evidence" ? p.lines.map((l) => l.block) : [p];
    for (const b of blocks) {
      const nodes = marks[i] && b === p ? b.nodes.slice(1) : b.nodes;
      const text = textOf(nodes)
        .replace(/^[\s:.—–-]+/, "")
        .replace(/\s+/g, " ")
        .trim()
        .replace(/^["“]([\s\S]*)["”]$/, "$1")
        .trim();
      if (text) out.push(text);
    }
  });
  return out;
}

/* ---------- a plan of action: what it costs ---------- */

const TOTAL = /\btotal(?: biaya| budget)?\s*:?\s*Rp\.?\s?([\d.]+)(?:,\d+)?(\s*(?:juta|ribu))?/i;

function amount(part: { blocks: Block[] }): number | null {
  const match = TOTAL.exec(part.blocks.map(blockText).join("\n"));
  if (!match || match[2]) return null;
  const value = Number(match[1].replace(/\./g, ""));
  return Number.isFinite(value) && value > 0 ? value : null;
}

/* ---------- all together ---------- */

/** Silent reading. */
const WORDS_A_MINUTE = 200;

export function arrange(markdown: string, kind: ReadingKind, names: ReadingNames): Reading {
  const blocks = unquote(readBlocks(markdown));
  const words = blocks.map(blockText).join(" ").split(/\s+/).filter(Boolean).length;
  const taken = new Set(["awal", "judul", "isi", "naskah", "duduk", "kedua", "doa", "panggung"]);
  const idFor = (name: string) => {
    const base =
      name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 40)
        .replace(/-+$/, "") || "bagian";
    let id = base;
    for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
    taken.add(id);
    return id;
  };

  const read = (kind === "khutbah" ? sermons(blocks) : [{ blocks } as { title?: Inline[]; blocks: Block[] }]).map(
    (sermon, _, all) => ({ title: sermon.title, parts: partsOf(sermon.blocks, kind, idFor, names, all.length > 1) }),
  );
  const parts = read.flatMap((s) => s.parts);
  const spoken = kind === "content" ? parts.flatMap((p) => script(p.pieces)) : [];
  const contents = kind === "khutbah" ? khutbahContents(read, names) : contentsOf(parts, kind, idFor, names);
  return { kind, sermons: read, contents, spoken, minutes: Math.max(1, Math.round(words / WORDS_A_MINUTE)) };
}

/** A few paragraphs on their own (an answer), with their evidences found, but no chapters. */
export const passagesOf = (markdown: string, kind: ReadingKind): Piece[] =>
  evidences(unquote(readBlocks(markdown)), kind);

function partsOf(
  blocks: Block[],
  kind: ReadingKind,
  idFor: (name: string) => string,
  names: ReadingNames,
  sermon: boolean,
): Part[] {
  const read = chapters(blocks);
  const parts: Part[] = [];
  const costs: { name: string; amount: number }[] = [];
  let lastCost = -1;

  read.forEach((chapter, i) => {
    const text = chapter.title ? textOf(chapter.title.nodes) : "";
    const tone = chapter.title ? TONES.find(([, re]) => re.test(text))?.[0] : undefined;
    let pieces = questions(
      evidences(
        chapter.blocks.filter((b) => b.is !== "rule" || tone !== "source"),
        tone === "source" ? "kisah" : kind,
      ),
      tone === "questions",
    );
    let rest: Piece[] = [];

    // A closing word in the last group of a plan speaks of all groups; one after the last answer is no answer.
    const last = i === read.length - 1;
    if (last && chapter.title && kind === "action") {
      const list = pieces.findIndex((p) => p.is === "list" || /^dampak/i.test(p.is === "words" ? blockText(p) : ""));
      const at = pieces.findIndex((p, k) => k > list && list >= 0 && leadOf(p) !== null && !labelOnly(p));
      if (at > 0) [pieces, rest] = [pieces.slice(0, at), pieces.slice(at)];
    }
    if (tone === "questions") {
      const at = pieces.findLastIndex((p) => p.is === "asked") + 1;
      if (at > 0 && at < pieces.length) [pieces, rest] = [pieces.slice(0, at), pieces.slice(at)];
    }

    const part: Part = { pieces, ...(tone ? { tone } : {}) };
    if (chapter.title) {
      part.title = { depth: chapter.title.depth > 0 ? 3 : 2, nodes: chapter.title.nodes };
      part.id = idFor(shortName(text));
    }
    if (kind === "action" && chapter.title) {
      const cost = amount(chapter);
      if (cost) {
        costs.push({ name: shortName(text), amount: cost });
        lastCost = parts.length;
      }
    }
    parts.push(part);
    if (rest.length) parts.push({ pieces: rest });
  });

  if (costs.length >= 2) parts.splice(lastCost + 1, 0, { id: idFor(names.costs), tone: "costs", pieces: [], costs });

  // Questions that no heading announces get their own sheet all the same.
  for (let i = parts.length - 1; i >= 0; i -= 1) {
    const { pieces, tone } = parts[i];
    if (tone) continue;
    const from = pieces.findIndex((p) => p.is === "asked");
    if (from < 0) continue;
    let to = from;
    while (pieces[to + 1]?.is === "asked") to += 1;
    const cut: Part[] = [];
    if (from > 0 || parts[i].title) cut.push({ ...parts[i], pieces: pieces.slice(0, from) });
    cut.push({ id: idFor(names.questions), tone: "questions", pieces: pieces.slice(from, to + 1) });
    if (to + 1 < pieces.length) cut.push({ pieces: pieces.slice(to + 1) });
    parts.splice(i, 1, ...cut);
  }

  // Du'a: in a sermon and in every text's last chapter; a quoted du'a elsewhere stays an evidence.
  parts.forEach((part, i) => {
    if (part.tone === "source" || part.tone === "costs") return;
    if (sermon || kind !== "content") duas(part.pieces, i >= parts.length - 2);
  });
  steps(parts, kind);
  return parts;
}

/** `**Budget:** …`, `**Cara kerja:** …`: a label of the group itself. */
const labelOnly = (piece: Piece) => /^(?:cara kerja|budget|biaya|anggaran|dampak|trigger|latar)/i.test(leadOf(piece) ?? "");

/** "**Langkah 1 — Ajari Bunda mainnya (8 menit).** Setting: …": the bold words are the title of a step. */
function steps(parts: Part[], kind: ReadingKind): void {
  for (const { pieces, tone } of parts) {
    if (tone === "questions") continue;
    const at = pieces.filter((p) => STEP.test(leadOf(p) ?? ""));
    if (at.length >= 2) for (const p of at) p.lead = "title";
    if (kind === "home" || kind === "action")
      for (const p of pieces)
        if (p.is === "words" && !p.lead && labelEnd(p.nodes) > 0 && labelEnd(p.nodes) <= 32) p.lead = "label";
  }
}

function khutbahContents(read: { parts: Part[] }[], names: ReadingNames): Reading["contents"] {
  const pieces = read[0].parts.flatMap((p) => p.pieces);
  const contents = [{ id: "naskah", name: read.length > 1 ? names.opening : names.first }];
  if (read.length > 1) {
    const start = pieces.findIndex((p, i) => i > 0 && p.is === "words");
    if (start > 0 && !pieces[start].id) {
      pieces[start].id = "isi-khutbah";
      contents.push({ id: "isi-khutbah", name: names.first });
    } else contents[0].name = names.first;
    contents.push({ id: "duduk", name: names.sit }, { id: "kedua", name: names.second });
  }
  const all = read.flatMap((s) => s.parts.flatMap((p) => p.pieces));
  const dua = all.findLastIndex((p) => p.dua?.first);
  if (dua > 0) {
    const before = all[dua - 1];
    const at = before.is === "words" && !before.id && introducesDua(introSentence(before)) ? before : all[dua];
    if (!at.id) {
      at.id = "doa";
      contents.push({ id: "doa", name: names.dua });
    }
  }
  return contents.length >= 3 ? contents : [];
}

function contentsOf(
  parts: Part[],
  kind: ReadingKind,
  idFor: (name: string) => string,
  names: ReadingNames,
): Reading["contents"] {
  // Read in a few minutes, or in front of a camera: nobody needs a list.
  if (kind === "kultum" || kind === "content") return [];
  const opening = {
    id: "naskah",
    name: kind === "kisah" ? names.story : kind === "home" ? names.before : names.opening,
  };
  const out: Reading["contents"] = [];
  const titled = parts.filter((p) => p.title && p.tone !== "questions").length;
  const leads = (pieces: Piece[], every: boolean) => {
    for (const piece of pieces) {
      const lead = leadOf(piece);
      if (!lead || piece.id || (!every && piece.lead !== "title")) continue;
      if (every && (!/[.:?]$/.test(lead) || lead.length > 70)) continue;
      piece.id = idFor(shortName(lead));
      out.push({ id: piece.id, name: shortName(lead) });
    }
  };
  // The headings of the text; without them its steps, or the words in bold its paragraphs open with.
  parts.forEach((part, i) => {
    if (part.id) {
      const name = part.title
        ? shortName(textOf(part.title.nodes))
        : part.tone === "costs"
          ? names.costs
          : names.questions;
      out.push({ id: part.id, name });
    } else if (i === 0 && titled) out.push(opening);
    if (part.id) return;
    leads(part.pieces, i > 0 || (!titled && (kind === "fiqh" || kind === "tafsir")));
  });
  if (!titled && out.length >= 2 && !parts[0].pieces[0]?.id && !parts[0].id) out.unshift(opening);
  return out.length >= 3 ? out.slice(0, 16) : [];
}
