import "server-only";

import { sql } from "drizzle-orm";

import { db } from "@/db";
import {
  BRIEFING_GROUPS,
  DELIVERABLE_HEADING_PATTERNS,
  FIQH_GROUP,
  TAFSIR_GROUP,
  briefingSlug,
  extractDeliverableSection,
  getSpecialBriefings,
  getThemeBriefings,
  stripWordCountAnnotations,
  type SpecialBriefing,
  type ThemeBriefing,
} from "@/lib/briefing-data";
import { briefingNumbers, type Sentiment } from "@/lib/briefing-numbers";
import {
  arabicShare,
  firstSermon,
  leadParagraph,
  openingSentences,
  sectionTitle,
  stripInlineMarkdown,
  WEEK_HOOK,
} from "@/lib/khutbah-kultum";
import { cached } from "@/lib/stale-while-revalidate";

type Section = keyof typeof DELIVERABLE_HEADING_PATTERNS;

/** Every part of a theme briefing (owner 2026-12-26: none is left out), the ones to say aloud first. */
const PART_SECTIONS = [
  "khutbah",
  "kultum",
  "kajian",
  "kisah",
  "content",
  "home",
  "genz",
  "action",
] as const satisfies readonly Section[];
export type HubPart = (typeof PART_SECTIONS)[number] | "flyer";

const FIQH_ARTICLES = ["artikel-1", "artikel-2", "artikel-3", "artikel-4"] as const satisfies readonly Section[];
const TAFSIR_ARTICLES = ["tafsir-1", "tafsir-2", "tafsir-3", "tafsir-4"] as const satisfies readonly Section[];

/** One piece of a theme: what it is called and how it begins, both word for word. */
export type HubPiece = { part: HubPart; href: string; title: string | null; opening: string | null };

export type HubTheme = {
  themeGroup: string;
  href: string;
  /** None when the briefing's text could not be read: the theme keeps its link. */
  parts: HubPiece[];
  /** Posts and news of the week, and their tone; null when the numbers are missing. */
  posts: number | null;
  sentiment: Sentiment | null;
  /** What the week's news of this theme have in common, as the summary says it. */
  threads: string | null;
};

/** An article of the week's Fiqh or Tafsir. The question is a reader's, the teaser the first sentence of its
 *  answer, both from the article itself: the hub never says anything about fiqh in its own words. */
export type HubArticle = {
  title: string;
  href: string;
  /** One or two words for the line of pictures; null: the page counts the articles instead. */
  name: string | null;
  question: string | null;
  teaser: string | null;
  /** Of a tafsir article: the verse it reads, and its words when they are few. */
  cite: string | null;
  verse: { arabic: string; translation: string } | null;
};
export type HubTrack = { href: string; articles: HubArticle[] };

/** The pieces chosen for the week, written into `headline_stats.hub_pick` of the briefing they come from by
 *  `manual_briefing.py hub-pick`. Without one the page picks by itself (`startOf`). */
const PICKED = ["khutbah", "kultum", "kisah"] as const;
export type HubPicks = Partial<Record<(typeof PICKED)[number], { quote?: string }>>;

export type BriefingHub = {
  themes: HubTheme[];
  /** The theme to begin with: the one of the week's chosen khutbah, kultum or story. */
  start: Partial<Record<(typeof PICKED)[number], string>>;
  fiqh: HubTrack | null;
  tafsir: HubTrack | null;
};

export type HubRow = {
  themeGroup: string;
  generatedAt: Date;
  summaryMd: string;
  stats: unknown;
  picks: HubPicks | null;
};

/** Without a pick of the week: worship, family and daily life first. A khutbah of these themes
 *  speaks to any mosque; one about the week's politics does not. */
const PICK_ORDER = ["Aqidah & Ibadah", "Sosial & Keluarga", "Inspirasi & Kisah Pribadi", "Kesehatan & Kehidupan"];
const rank = (group: string) => {
  const first = PICK_ORDER.indexOf(group);
  return first >= 0 ? first : PICK_ORDER.length + BRIEFING_GROUPS.indexOf(group);
};

type Source = HubRow & { slug: string };

function section(row: Source, slug: Section) {
  const found = extractDeliverableSection(row.summaryMd, slug);
  return found && { title: sectionTitle(found.heading), body: found.body, href: `/d/${row.slug}/${slug}` };
}

/** The quote chosen for the week, if the section really says it word for word. */
const quoteIn = (body: string, quote: string | undefined) =>
  quote && stripInlineMarkdown(body).includes(quote) ? quote : null;

/** The words after a bold label at the start of a line, or on the line below it: `**Hook:** "…"`,
 *  `**HOOK (5 detik)**`. Newer texts may say "Pembuka". */
const labelled = (body: string, label: string) => {
  const said = body.match(new RegExp(`^\\*\\*(?:${label})\\b[^*:\\n]*:?\\*\\*:?(?:[ \\t]*\\n{1,2}(?!\\*\\*))?[ \\t]*(.+)$`, "mi"))?.[1];
  return said ? stripInlineMarkdown(said) : null;
};

/** How a piece begins. */
function openingOf(part: (typeof PART_SECTIONS)[number], body: string): string | null {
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

/** The first flyer: its headline, and how its text begins. */
function flyerOf(row: Source): HubPiece | null {
  const flyers = row.summaryMd.split(/^## Pesan Flyer.*$/m)[1];
  if (flyers === undefined) return null;
  const first = flyers.split(/^### /m)[1] ?? "";
  const body = first.split("\n").filter((l) => l.trim() && !l.startsWith("**")).slice(1).join("\n");
  const words = stripInlineMarkdown(body.split("\n").find((l) => arabicShare(l) < 0.2) ?? "");
  return {
    part: "flyer",
    href: `/flyers/public?topic=${encodeURIComponent(row.themeGroup)}`,
    title: labelled(first, "Headline")?.replace(/^["“]|["”]$/g, "") ?? null,
    opening: words ? openingSentences(words, 240) : null,
  };
}

function piecesOf(row: Source): HubPiece[] {
  const pieces = PART_SECTIONS.flatMap((part): HubPiece[] => {
    const s = section(row, part);
    if (!s) return [];
    const picked = part === "khutbah" || part === "kultum" || part === "kisah" ? row.picks?.[part]?.quote : undefined;
    return [{ part, href: s.href, title: s.title, opening: quoteIn(s.body, picked) ?? openingOf(part, s.body) }];
  });
  const flyer = flyerOf(row);
  return flyer ? [...pieces, flyer] : pieces;
}

const summaryOf = (md: string) => (md.split(/^## Ringkasan Eksekutif\s*$/m)[1] ?? "").split(/^## /m)[0].trim();
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The common threads ("benang merah") the summary names, whole and unchanged: what follows the colon
 * ("Dua benang merahnya: rumah yang …, dan …"), or the sentences that count them ("Dua benang merah
 * menonjol. Pertama, … Kedua, …"). Longer than two lines, or said in another way: none.
 */
export function threadsOf(md: string): string | null {
  const text = stripInlineMarkdown(summaryOf(md));
  const at = text.search(/\bbenang merah/i);
  if (at < 0) return null;
  const [head, ...rest] = text.slice(at).match(/[^.!?]+[.!?]+/g) ?? [];
  const colon = head?.indexOf(":") ?? -1;
  const said =
    colon >= 0
      ? [head!.slice(colon + 1)]
      : rest.flatMap((s) => s.match(/^\s*(?:pertama|kedua|ketiga),\s*(.+)$/i)?.[1] ?? []);
  const line = said.map((s) => capital(s.trim())).join(" ");
  return line.length >= 20 && line.length <= 190 ? line : null;
}

/** A question of the readers starts "**T:**", its answer "**J:**". */
const QUESTION = /^\*\*T:\*\*\s*(.+)$/m;
const ANSWER = /^\*\*J:\*\*\s*(.+)$/m;
/** An answer that begins with who says it. Only such a sentence stands on the hub: it reports a kitab or a
 *  mufassir. Any other first sentence would be our own word about fiqh, without what follows it. */
const SAYS_WHO =
  /^(?:(?:Menurut|Dalam)\s+)?(?:QS\.|Sahih\s|Riyad\s|Bulugh\s|Fathul?\s|Adab\s|Nashaihul\s|Bidayatul\s|Ibnu?\s|Ath-Thabari)/;

function questionOf(body: string): Pick<HubArticle, "question" | "teaser"> {
  const question = body.match(QUESTION)?.[1];
  if (!question) return { question: null, teaser: null };
  const answer = stripInlineMarkdown(body.slice(body.indexOf(question)).match(ANSWER)?.[1] ?? "");
  const first = openingSentences(answer, 1);
  return {
    question: stripInlineMarkdown(question),
    teaser: SAYS_WHO.test(first) && first.length <= 210 ? first : null,
  };
}

/** The verse a tafsir article is about, if it is short enough to stand on the hub whole. It is never cut. */
const MAX_VERSE = 150;
const VERSE_CITE = /^\(?\**\(?(QS\.\s[^()*\n]+?)\)?\**\)?$/m;

function verseOf(body: string) {
  const lines = body.split("\n").map((l) => l.trim()).filter(Boolean);
  const at = lines.findIndex((l) => l.length > 10 && arabicShare(l) > 0.8);
  const cite = lines.slice(at + 1, at + 5).map((l) => l.match(VERSE_CITE)?.[1]).find(Boolean) ?? null;
  const translation = stripInlineMarkdown(lines[at + 1] ?? "").replace(/^["“]|["”]$/g, "");
  if (at < 0 || !cite) return { cite, verse: null };
  const whole = lines[at].length <= MAX_VERSE && translation && !VERSE_CITE.test(lines[at + 1]);
  return { cite, verse: whole ? { arabic: lines[at], translation } : null };
}

/** The short names of the four fiqh questions: the summary's first paragraph sets them in bold, one each. */
function namesIn(md: string, count: number): string[] | null {
  const bold = [...(summaryOf(md).split("\n")[0] ?? "").matchAll(/\*\*([^*]{3,34})\*\*/g)].map((m) => capital(m[1]));
  return bold.length === count ? bold : null;
}

function trackOf(row: Source | undefined, slugs: readonly Section[]): HubTrack | null {
  if (!row) return null;
  const found = slugs.flatMap((slug) => {
    const s = section(row, slug);
    return s?.title ? [{ ...s, title: s.title }] : [];
  });
  const names = row.themeGroup === FIQH_GROUP ? namesIn(row.summaryMd, found.length) : null;
  return {
    href: `/briefings/${row.slug}`,
    articles: found.map(({ title, href, body }, i) => {
      const { cite, verse } = row.themeGroup === TAFSIR_GROUP ? verseOf(body) : { cite: null, verse: null };
      // "QS. Al-Ahqaf: 15": the name of its surah stands under a tafsir article.
      const surah = cite?.match(/^QS\.\s+([^:]+):/)?.[1] ?? null;
      return { title, href, name: names?.[i] ?? surah, ...questionOf(body), cite, verse };
    }),
  };
}

/** The theme whose khutbah, kultum or story opens the page: the pick of the week, else the first of
 *  `PICK_ORDER` that has one. */
function startOf(rows: Source[]): BriefingHub["start"] {
  const inOrder = [...rows].sort((a, b) => rank(a.themeGroup) - rank(b.themeGroup));
  return Object.fromEntries(
    PICKED.flatMap((part) => {
      const row = rows.find((r) => r.picks?.[part]) ?? inOrder.find((r) => section(r, part));
      return row ? [[part, row.themeGroup]] : [];
    }),
  );
}

/** Everything the hub prints from the briefings themselves, lifted word for word. A theme whose text is
 *  missing keeps its name and link. */
export function hubOf(edition: readonly ThemeBriefing[], texts: readonly HubRow[]): BriefingHub {
  const rows: Source[] = texts.map((r) => ({ ...r, slug: briefingSlug(r.generatedAt, r.themeGroup) }));
  const byTheme = new Map(rows.map((r) => [r.themeGroup, r]));

  return {
    start: startOf(edition.flatMap((b) => byTheme.get(b.themeGroup) ?? [])),
    themes: [...edition]
      .sort((a, b) => BRIEFING_GROUPS.indexOf(a.themeGroup) - BRIEFING_GROUPS.indexOf(b.themeGroup))
      .map((b) => {
        const row = byTheme.get(b.themeGroup);
        const numbers = row ? briefingNumbers(row.stats) : null;
        return {
          themeGroup: b.themeGroup,
          href: `/briefings/${briefingSlug(b.generatedAt, b.themeGroup)}`,
          parts: row ? piecesOf(row) : [],
          posts: numbers?.posts ?? null,
          sentiment: numbers?.sentiment ?? null,
          threads: row ? threadsOf(row.summaryMd) : null,
        };
      }),
    fiqh: trackOf(byTheme.get(FIQH_GROUP), FIQH_ARTICLES),
    tafsir: trackOf(byTheme.get(TAFSIR_GROUP), TAFSIR_ARTICLES),
  };
}

/** The newest text of each group. The ids are found first, so only these texts are read. */
async function loadTexts(groups: string[]): Promise<HubRow[]> {
  const rows = (await db.execute(sql`
    SELECT theme_group, generated_at, summary_md, headline_stats->'hub_pick' AS hub_pick,
      jsonb_build_object('totals', headline_stats->'totals', 'sentiment', headline_stats->'sentiment') AS stats
    FROM briefings
    WHERE id IN (
      SELECT DISTINCT ON (theme_group) id
      FROM briefings
      WHERE theme_group IN (${sql.join(groups.map((g) => sql`${g}`), sql`, `)})
        AND occasion_slug IS NULL
      ORDER BY theme_group, generated_at DESC
    )
  `)) as unknown as Array<{
    theme_group: string;
    generated_at: Date | string;
    summary_md: string | null;
    hub_pick: HubPicks | null;
    stats: unknown;
  }>;
  return rows.map((r) => ({
    themeGroup: r.theme_group,
    generatedAt: new Date(r.generated_at),
    summaryMd: stripWordCountAnnotations(r.summary_md) ?? "",
    stats: r.stats,
    picks: r.hub_pick,
  }));
}

const HUB_TTL_MS = 10 * 60_000;

/**
 * The hub's texts for this edition. Reading whole briefings is slow, so the few lines the page needs are
 * kept in memory. The key names the briefings: a newly saved one is read at once; a changed pick
 * shows after ten minutes. If the read fails the page still opens, with the themes alone.
 */
export async function getBriefingHub(
  edition: readonly ThemeBriefing[],
  special: readonly SpecialBriefing[],
): Promise<BriefingHub> {
  const tracks = special.filter((b) => b.themeGroup === FIQH_GROUP || b.themeGroup === TAFSIR_GROUP);
  const briefings = [...edition, ...tracks];
  if (briefings.length === 0) return hubOf([], []);
  const key = briefings.map((b) => `${b.themeGroup}@${b.generatedAt.getTime()}`).sort().join("|");
  try {
    return await cached(
      `briefings:hub:${key}`,
      async () => hubOf(edition, await loadTexts(briefings.map((b) => b.themeGroup))),
      { ttlMs: HUB_TTL_MS },
    );
  } catch (err) {
    console.warn(`[briefings] hub without texts: ${err instanceof Error ? err.message : String(err)}`);
    return hubOf(edition, []);
  }
}

/** Boot: the first visitor after a deploy finds the page ready (instrumentation.ts). */
export async function warmBriefingHub(): Promise<void> {
  const [{ edition }, special] = await Promise.all([getThemeBriefings(), getSpecialBriefings()]);
  await getBriefingHub([...edition.values()], special);
}
