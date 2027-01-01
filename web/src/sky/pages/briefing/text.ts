import { isArabicParagraph } from "@/lib/inline-arabic";
import { stripInlineMarkdown } from "@/lib/khutbah-kultum";

import { drawingsOf } from "./drawings";
import { townsIn, type Town } from "./towns";

/**
 * A briefing is one long markdown text. Here it is taken apart into its chapters, and each chapter into its themes,
 * points and evidences. What doesn't have the usual form stays whole and is shown as plain text: no step may lose a word.
 */
export type Theme = { title: string; text: string; towns: Town[] };
export type Point = {
  /** The two or three words the deed begins with, for the line of drawings. */
  label: string;
  drawing: string;
  problem: string;
  action: string;
  daleel: string[];
};
export type Evidence = { source: string; arabic: string; quote: string; note: string };
export type Chapter = { title: string; text: string };

export type Chapters = {
  summary: string | null;
  /** "Numerik & Tren": told in words. */
  numbers: string | null;
  themes: { lead: string | null; themes: Theme[] } | null;
  points: { points: Point[] } | { list: string } | null;
  daleel: { evidence: Evidence[]; rest: string | null } | null;
  /** What stands above the materials ("Empat artikel berikut …"). */
  materials: string | null;
  /** A briefing for a holiday has chapters of its own; whatever else we don't know. */
  others: Chapter[];
};

type Kind = "summary" | "numbers" | "themes" | "points" | "daleel" | "materials" | "flyers";
const KINDS: readonly [Kind, RegExp][] = [
  ["summary", /^(?:ringkasan eksekutif|executive summary)/i],
  ["numbers", /^(?:numerik|numbers\b)/i],
  ["themes", /^(?:tema utama|main themes)/i],
  ["points", /^(?:poin kunci|key points)/i],
  ["daleel", /^(?:dalil|daleel) (?:&|dan|and) (?:sumber|sources)/i],
  ["materials", /^(?:strategi|da'?wah strateg|artikel (?:fiqh|tafsir))/i],
  ["flyers", /^(?:pesan flyer|flyer messages?)/i],
];

const paragraphs = (text: string) => text.split(/\n[ \t]*\n+/).filter((p) => p.trim());
const orNull = (text: string) => text.trim() || null;

/** "**Pagar yang dipasang dari luar.** Beberapa kabar …" or a heading of its own. */
const THEME = /^(?:\*\*([^*\n]{3,110}?)[.:]?\*\*[.:]?(?:\s+|$)|#{3,6}[ \t]+([^\n]+)\n*)/;

function themesOf(text: string): Chapters["themes"] {
  const lead: string[] = [];
  const themes: { title: string; text: string[] }[] = [];
  for (const paragraph of paragraphs(text)) {
    const found = THEME.exec(paragraph);
    if (found) {
      const rest = paragraph.slice(found[0].length);
      themes.push({ title: stripInlineMarkdown(found[1] ?? found[2]).trim(), text: rest.trim() ? [rest] : [] });
    } else (themes.at(-1)?.text ?? lead).push(paragraph);
  }
  return {
    lead: orNull(lead.join("\n\n")),
    themes: themes.map((t) => {
      const words = t.text.join("\n\n");
      return { title: t.title, text: words, towns: townsIn(stripInlineMarkdown(words)) };
    }),
  };
}

const LABEL = /\*\*(Masalah|Aksi|Dalil|Problem|Issue|Action|Daleel)\s*:?\*\*\s*:?\s*/gi;
const ROLE: Record<string, "problem" | "action" | "daleel"> = {
  masalah: "problem",
  problem: "problem",
  issue: "problem",
  aksi: "action",
  action: "action",
  dalil: "daleel",
  daleel: "daleel",
};
/** Words that can't end a name: "Latih satu" needs its third word. */
const OPEN =
  /^(?:satu|dua|tiga|bahwa|yang|dan|di|ke|dari|dengan|untuk|pada|sebuah|para|lebih|tidak|jangan|kembali|a|an|the|one|two|to|your|with)$/i;

function nameOf(action: string): string {
  const words = stripInlineMarkdown(action).split(/\s+/).slice(0, 4);
  let n = Math.min(2, words.length);
  while (n < words.length && n < 4 && OPEN.test(words[n - 1])) n += 1;
  return words
    .slice(0, n)
    .join(" ")
    .replace(/[,.;:]+$/, "");
}

/** The bullets of a chapter, without their marks; null when there is anything else in it. */
function bulletsOf(text: string): string[] | null {
  const items: string[] = [];
  for (const line of text.split("\n")) {
    const bullet = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (bullet) items.push(bullet[1]);
    else if (!line.trim()) continue;
    else if (items.length && /^\s/.test(line)) items[items.length - 1] += `\n${line.trim()}`;
    else return null;
  }
  return items;
}

function pointsOf(text: string): Chapters["points"] {
  const points = bulletsOf(text)?.map((item) => {
    const parts = { problem: "", action: "", daleel: "" };
    const marks = [...item.matchAll(LABEL)];
    if (marks[0]?.index !== 0) return null;
    marks.forEach((mark, i) => {
      const words = item.slice(mark.index + mark[0].length, marks[i + 1]?.index).trim();
      const role = ROLE[mark[1].toLowerCase()];
      parts[role] = [parts[role], words].filter(Boolean).join("\n");
    });
    return parts.problem && parts.action ? parts : null;
  });
  if (!points?.length || points.some((p) => !p)) return { list: text.trim() };
  const whole = points as { problem: string; action: string; daleel: string }[];
  const drawings = drawingsOf(whole.map((p) => [p.action, p.problem].map(stripInlineMarkdown)));
  return {
    points: whole.map((p, i) => ({
      label: nameOf(p.action),
      drawing: drawings[i],
      problem: p.problem,
      action: p.action,
      daleel: p.daleel.split(/\s*[;\n]\s*/).filter((cite) => /\p{L}/u.test(cite)),
    })),
  };
}

/** Two forms: "**QS. An-Nahl: 90**", its words as a quote and what it is there for; or a list, "- **Sahih Muslim
 *  2003b** — what it says", in the weekly fiqh and tafsir. */
function daleelOf(text: string): Chapters["daleel"] {
  const evidence: Evidence[] = [];
  const rest: string[] = [];
  for (const paragraph of paragraphs(text)) {
    const bullets = /^[-*•]\s/.test(paragraph) ? bulletsOf(paragraph) : null;
    if (bullets?.length) {
      for (const bullet of bullets) {
        const found = /^\*\*([^*]+)\*\*\s*(?:[—–:-]\s*)?([\s\S]*)$/.exec(bullet);
        if (found) evidence.push({ source: found[1].trim(), arabic: "", quote: "", note: found[2].trim() });
        else rest.push(`- ${bullet}`);
      }
      continue;
    }
    const source = /^\*\*([^*\n]+)\*\*[ \t]*(?:\n|$)/.exec(paragraph);
    const last = evidence.at(-1);
    if (source) evidence.push({ source: source[1].trim(), arabic: "", quote: "", note: "" });
    const words = source ? paragraph.slice(source[0].length) : paragraph;
    const now = source ? evidence.at(-1) : last;
    // The line in italics at the end speaks of the whole briefing, not of its last evidence.
    if (!now || (!source && /^[*_][^*_][\s\S]*[*_]$/.test(words.trim()))) {
      if (words.trim()) rest.push(words);
      continue;
    }
    for (const line of words.split("\n")) {
      const said = line.replace(/^>\s?/, "").trim();
      if (!said) continue;
      const kind = isArabicParagraph(said) ? "arabic" : line.startsWith(">") ? "quote" : "note";
      now[kind] = now[kind] ? `${now[kind]} ${said}` : said;
    }
  }
  return { evidence, rest: orNull(rest.join("\n\n")) };
}

/** `isPiece`: whether a heading below "Strategi & Aksi Dakwah" is a material that has a page of its own. */
export function chaptersOf(markdown: string, isPiece: (heading: string) => boolean): Chapters {
  const out: Chapters = {
    summary: null,
    numbers: null,
    themes: null,
    points: null,
    daleel: null,
    materials: null,
    others: [],
  };
  const [before, ...rest] = markdown.replace(/\r\n/g, "\n").split(/^##[ \t]+/m);
  if (before.trim()) out.others.push({ title: "", text: before.trim() });
  for (const chapter of rest) {
    const end = chapter.indexOf("\n");
    const title = (end < 0 ? chapter : chapter.slice(0, end)).trim();
    const text = end < 0 ? "" : chapter.slice(end + 1).trim();
    const plain = stripInlineMarkdown(title).replace(/^\d+[.)]\s*/, "");
    const kind = KINDS.find(([, words]) => words.test(plain))?.[0];
    if (kind === "flyers") continue;
    if (kind === "materials") {
      const [lead, ...pieces] = text.split(/^###[ \t]+/m);
      out.materials = orNull(lead);
      for (const piece of pieces) {
        const line = piece.split("\n", 1)[0].trim();
        if (!isPiece(line)) out.others.push({ title: line, text: piece.slice(line.length).trim() });
      }
      continue;
    }
    if (!text) continue;
    if (kind === "summary" && !out.summary) out.summary = text;
    else if (kind === "numbers" && !out.numbers) out.numbers = text;
    else if (kind === "themes" && !out.themes) out.themes = themesOf(text);
    else if (kind === "points" && !out.points) out.points = pointsOf(text);
    else if (kind === "daleel" && !out.daleel) out.daleel = daleelOf(text);
    else out.others.push({ title: plain, text });
  }
  return out;
}
