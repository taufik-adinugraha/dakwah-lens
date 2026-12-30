/** The published briefings as things that can be found: each khutbah, story and article by itself, and the briefing whole. */
import { briefingSlug, DELIVERABLE_HEADING_PATTERNS, FIQH_GROUP, TAFSIR_GROUP } from "@/lib/briefing-data";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { formatIdDate } from "@/lib/date-id";
import { arabicShare, stripInlineMarkdown } from "@/lib/khutbah-kultum";
import { type MaterialKind, piecesOf } from "@/lib/materials";
import { flyersOf } from "@/sky/pages/flyers/data";

import type { SiteEntry } from "./things";

export type Briefing = {
  themeGroup: string | null;
  occasionSlug: string | null;
  /** Its occasion ("Isra Mikraj 1448") or its theme. */
  name: string;
  generatedAt: Date;
  summaryMd: string;
};

/** Arabic inside a line: the chapter a citation ends with. ﷺ stays, it belongs to the sentence. */
const CHAPTER = /\s*[—–-]?\s*(?:\d+-\s*)?(?!\ufdfa)\p{Script=Arabic}(?:[\s\d/.,:()«»،؛-]*(?!\ufdfa)[\p{Script=Arabic}\p{M}])*/gu;

/** The words of a published text: without its signs, and without the Arabic, which stands in the kitab and the du'a. */
export function wordsOf(md: string): string {
  return md
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^(?:#|\||-{3,}|>?\s*$)/.test(line) && arabicShare(line) < 0.5)
    .map((line) => stripInlineMarkdown(line.replace(/^(?:>\s*|[-*+]\s+|\d+[.)]\s+)/, "").replace(/^\*\*[TJ]:\*\*\s*/, "")))
    .join(" ")
    .replace(CHAPTER, "");
}

/** The questions an article answers: it is quoted with these alone. A sentence out of the middle of an answer would be
 *  a word about fiqh without the kitab that says it. */
const questionsOf = (md: string) =>
  [...md.matchAll(/^\*\*T:\*\*\s*(.+)$/gm)].map((m) => stripInlineMarkdown(m[1])).join(" ");

const NAMES: Record<MaterialKind, string> = {
  khutbah: DELIVERABLE_HEADING_PATTERNS.khutbah.title,
  kultum: DELIVERABLE_HEADING_PATTERNS.kultum.title,
  kajian: DELIVERABLE_HEADING_PATTERNS.kajian.title,
  kisah: DELIVERABLE_HEADING_PATTERNS.kisah.title,
  home: DELIVERABLE_HEADING_PATTERNS.home.title,
  content: DELIVERABLE_HEADING_PATTERNS.content.title,
  genz: DELIVERABLE_HEADING_PATTERNS.genz.title,
  action: DELIVERABLE_HEADING_PATTERNS.action.title,
  fiqh: FIQH_GROUP,
  tafsir: TAFSIR_GROUP,
};

export function entriesOf(b: Briefing): SiteEntry[] {
  const day = formatIdDate(b.generatedAt, { timeZone: "Asia/Jakarta", day: "numeric", month: "long" });
  const slug = briefingSlug(b.generatedAt, b.themeGroup, b.occasionSlug);
  const track = b.themeGroup === FIQH_GROUP || b.themeGroup === TAFSIR_GROUP;
  const detail = track ? day : `${b.name}, ${day}`;
  const pieces = piecesOf(b).map((p): SiteEntry => {
    const names = track ? NAMES[p.kind] : `${NAMES[p.kind]} ${b.name}`;
    return {
      title: p.title ?? NAMES[p.kind],
      names,
      text: wordsOf(p.body),
      boost: 1.15,
      thing: { group: "bahan", kind: p.kind, href: p.href, detail, ...(track && { quote: questionsOf(p.body), question: p.opening ?? undefined }) },
    };
  });
  // Of the whole briefing only what the pieces don't say: its summary and the pattern of the week.
  const own = b.summaryMd.split(/^## (?=Strategi|Pesan Flyer|Dalil)/m)[0];
  const whole: SiteEntry = {
    title: b.name,
    names: "briefing",
    text: track ? "" : wordsOf(own),
    thing: { group: "bahan", kind: "briefing", href: `/briefings/${slug}`, detail: day },
  };
  const object = slugifyGroup(b.themeGroup ?? "");
  const flyers = flyersOf([{ slug, theme: b.themeGroup, occasion: b.occasionSlug && b.name, day, text: b.summaryMd }], "id");
  const month = new Date(b.generatedAt.getTime() + 7 * 3_600_000).toISOString().slice(0, 7);
  const all = [
    ...pieces,
    ...flyers.map((f): SiteEntry => {
      const href = `/flyers/public?${new URLSearchParams({ topic: f.topic, type: f.kind, month })}`;
      return { title: f.name, names: `Flyer ${f.topic}`, text: f.text.join(" "), thing: { group: "bahan", kind: "flyer", href, detail } };
    }),
    whole,
  ];
  return all.map((e) => ({ ...e, thing: { ...e.thing, object } }));
}
