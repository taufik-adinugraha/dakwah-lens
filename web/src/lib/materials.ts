/**
 * The pieces of a briefing as things of their own: a khutbah, a story, an article about fiqh. The hub of the week, the
 * library and the search take their titles and first lines from here. Everything is lifted word for word from the
 * published text, as `khutbah-kultum.ts` does it; nothing is shortened inside a sentence or written anew.
 */
import {
  briefingSlug,
  DELIVERABLE_HEADING_PATTERNS,
  extractDeliverableSection,
  FIQH_GROUP,
  TAFSIR_GROUP,
} from "@/lib/briefing-data";
import {
  arabicShare,
  firstSermon,
  leadParagraph,
  openingSentences,
  sectionTitle,
  stripInlineMarkdown,
  WEEK_HOOK,
} from "@/lib/khutbah-kultum";

export type Section = keyof typeof DELIVERABLE_HEADING_PATTERNS;

/** Every part of a theme briefing (owner 2026-12-26: none is left out), the ones to say aloud first. */
export const PART_SECTIONS = [
  "khutbah",
  "kultum",
  "kajian",
  "kisah",
  "content",
  "home",
  "genz",
  "action",
] as const satisfies readonly Section[];
export type Part = (typeof PART_SECTIONS)[number];
export const FIQH_ARTICLES = ["artikel-1", "artikel-2", "artikel-3", "artikel-4"] as const satisfies readonly Section[];
export const TAFSIR_ARTICLES = ["tafsir-1", "tafsir-2", "tafsir-3", "tafsir-4"] as const satisfies readonly Section[];

/** What a piece is, for the reader: the four articles of a fiqh briefing are one kind. */
export const MATERIAL_KINDS = [...PART_SECTIONS, "fiqh", "tafsir"] as const;
export type MaterialKind = (typeof MATERIAL_KINDS)[number];

/** Some weeks had no story from the kitab, and a note stands in its place: "*Kisah Pendek tidak tersedia …*". */
export const onlyNote = (body: string) => /^\*Kisah Pendek tidak tersedia/.test(body);

/** The words after a bold label at the start of a line, or on the line below it: `**Hook:** "…"`,
 *  `**HOOK (5 detik)**`. Newer texts may say "Pembuka". */
export const labelled = (body: string, label: string) => {
  const said = body.match(new RegExp(`^\\*\\*(?:${label})\\b[^*:\\n]*:?\\*\\*:?(?:[ \\t]*\\n{1,2}(?!\\*\\*))?[ \\t]*(.+)$`, "mi"))?.[1];
  return said ? stripInlineMarkdown(said) : null;
};

/** How a piece begins. */
export function openingOf(part: Part, body: string): string | null {
  // Three of them have one line made for exactly this.
  if (part === "content") return labelled(body, "Hook|Pembuka");
  if (part === "genz") return labelled(body, "Poster Question");
  const plan = part === "action" && body.match(/^\*\*([^*\n]{15,160})\*\*$/m)?.[1];
  if (plan) return stripInlineMarkdown(plan);
  // A story begins with its first line, and names its source a little later.
  if (part === "kisah") {
    const first = openingSentences(stripInlineMarkdown(body.trim().split("\n")[0]), 170);
    if (first && arabicShare(first) < 0.05) return first;
  }
  // Everything else: its first paragraph, without the label in front of it ("**Tujuan sesi.**").
  const text = (part === "khutbah" ? firstSermon(body) : body).replace(/^\*\*[^*\n]{2,40}[.:]\*\*[ \t]+/gm, "");
  const lead = leadParagraph(text, part === "khutbah" ? { max: 900, prefer: WEEK_HOOK } : { max: 900 });
  return lead && openingSentences(lead, 240);
}

/** A question of the readers starts "**T:**", its answer "**J:**". */
const QUESTION = /^\*\*T:\*\*\s*(.+)$/m;
const ANSWER = /^\*\*J:\*\*\s*(.+)$/m;
/** An answer that begins with who says it. Only such a sentence stands alone: it reports a kitab or a
 *  mufassir. Any other first sentence would be our own word about fiqh, without what follows it. */
const SAYS_WHO =
  /^(?:(?:Menurut|Dalam)\s+)?(?:QS\.|Sahih\s|Riyad\s|Bulugh\s|Fathul?\s|Adab\s|Nashaihul\s|Bidayatul\s|Ibnu?\s|Ath-Thabari)/;

/** The first question an article about fiqh or tafsir answers, and the first sentence of the answer. */
export function questionOf(body: string): { question: string | null; teaser: string | null } {
  const question = body.match(QUESTION)?.[1];
  if (!question) return { question: null, teaser: null };
  const answer = stripInlineMarkdown(body.slice(body.indexOf(question)).match(ANSWER)?.[1] ?? "");
  const first = openingSentences(answer, 1);
  return {
    question: stripInlineMarkdown(question),
    teaser: SAYS_WHO.test(first) && first.length <= 210 ? first : null,
  };
}

/** One text of a briefing, with a page of its own. */
export type Piece = {
  kind: MaterialKind;
  /** Which of its kind: 1 to 4 for the articles, 0 for the rest. */
  nth: number;
  href: string;
  title: string | null;
  /** How it begins; of an article the question it answers. */
  opening: string | null;
  /** The text itself, as published. */
  body: string;
};

type Text = { themeGroup: string | null; occasionSlug: string | null; generatedAt: Date; summaryMd: string };

/** The pieces of a briefing in the order of `PART_SECTIONS`; those it doesn't have are left out. */
export function piecesOf(briefing: Text): Piece[] {
  const slug = briefingSlug(briefing.generatedAt, briefing.themeGroup, briefing.occasionSlug);
  const found = (section: Section, kind: MaterialKind, nth: number): Piece[] => {
    const s = extractDeliverableSection(briefing.summaryMd, section);
    if (!s?.body || onlyNote(s.body)) return [];
    return [
      {
        kind,
        nth,
        // The room of a university's poster is the page of its article: /m, as on the hub.
        href: section === "genz" ? `/m/${slug}` : `/d/${slug}/${section}`,
        title: sectionTitle(s.heading),
        opening: nth ? questionOf(s.body).question : openingOf(section as Part, s.body),
        body: s.body,
      },
    ];
  };
  if (briefing.themeGroup === FIQH_GROUP) return FIQH_ARTICLES.flatMap((s, i) => found(s, "fiqh", i + 1));
  if (briefing.themeGroup === TAFSIR_GROUP) return TAFSIR_ARTICLES.flatMap((s, i) => found(s, "tafsir", i + 1));
  return PART_SECTIONS.flatMap((part) => found(part, part, 0));
}
