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
import {
  daleelCitations,
  daleelPassages,
  firstSermon,
  khutbahSteps,
  leadParagraph,
  openingSentences,
  sectionTitle,
  stripInlineMarkdown,
  WEEK_HOOK,
  type DaleelPassage,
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

export type HubTheme = {
  themeGroup: string;
  href: string;
  /** The khutbah's own title; null when the briefing has none. */
  title: string | null;
  parts: Array<{ part: HubPart; href: string }>;
};
type Pick = { title: string; href: string; text: string | null };
export type HubKhutbah = Pick & { steps: string[]; cites: string[] };
export type HubKultum = Pick & { passage: DaleelPassage | null };
export type HubTrack = { href: string; articles: Array<{ title: string; href: string }> };

export type BriefingHub = {
  khutbah: HubKhutbah | null;
  kultum: HubKultum | null;
  kisah: Pick | null;
  themes: HubTheme[];
  fiqh: HubTrack | null;
  tafsir: HubTrack | null;
};

/** The week's picks, written into `headline_stats.hub_pick` of the briefing they come from by
 *  `manual_briefing.py hub-pick`. Without one the page picks by itself (`pickOf`). */
export type HubPicks = Partial<Record<"khutbah" | "kultum" | "kisah", { quote?: string }>>;

export type HubRow = {
  themeGroup: string;
  generatedAt: Date;
  summaryMd: string;
  picks: HubPicks | null;
};

/** Without a pick of the week: worship, family and daily life first. A khutbah of these themes
 *  speaks to any mosque; one about the week's politics does not. */
const PICK_ORDER = ["Aqidah & Ibadah", "Sosial & Keluarga", "Inspirasi & Kisah Pribadi", "Kesehatan & Kehidupan"];
const rank = (group: string) => {
  const first = PICK_ORDER.indexOf(group);
  return first >= 0 ? first : PICK_ORDER.length + BRIEFING_GROUPS.indexOf(group);
};

/** A longer passage does not fit the kultum card, and a verse is never cut: the card then opens
 *  with the kultum's own words. */
const MAX_PASSAGE_CHARS = 330;

type Source = HubRow & { slug: string };

function section(row: Source, slug: Section) {
  const found = extractDeliverableSection(row.summaryMd, slug);
  const title = found && sectionTitle(found.heading);
  return found && title ? { title, body: found.body, href: `/d/${row.slug}/${slug}` } : null;
}

/** The quote chosen for the week, if the section really says it word for word. */
const quoteIn = (body: string, quote: string | undefined) =>
  quote && stripInlineMarkdown(body).includes(quote) ? quote : null;

function khutbahOf(row: Source, picked: boolean): HubKhutbah | null {
  const s = section(row, "khutbah");
  if (!s) return null;
  const sermon = firstSermon(s.body);
  const steps = khutbahSteps(s.body);
  if (!picked && steps.length < 2) return null;
  const lead = leadParagraph(sermon, { max: 900, prefer: WEEK_HOOK });
  return {
    title: s.title,
    href: s.href,
    text: quoteIn(s.body, row.picks?.khutbah?.quote) ?? (lead && openingSentences(lead, 240)),
    steps,
    cites: daleelCitations(sermon),
  };
}

function kultumOf(row: Source, picked: boolean): HubKultum | null {
  const s = section(row, "kultum");
  if (!s) return null;
  const first = daleelPassages(s.body, 1)[0];
  const passage =
    first?.cite.startsWith("QS.") && first.translation && first.arabic.length <= MAX_PASSAGE_CHARS ? first : null;
  if (!picked && !passage) return null;
  const lead = leadParagraph(s.body, { max: 900 });
  return {
    title: s.title,
    href: s.href,
    text: quoteIn(s.body, row.picks?.kultum?.quote) ?? (passage ? null : lead && openingSentences(lead, 240)),
    passage,
  };
}

function kisahOf(row: Source): Pick | null {
  const s = section(row, "kisah");
  if (!s) return null;
  const lead = leadParagraph(s.body, { max: 900 });
  return {
    title: s.title,
    href: s.href,
    text: quoteIn(s.body, row.picks?.kisah?.quote) ?? (lead && openingSentences(lead, 150)),
  };
}

/** The chosen briefing of the week for one kind, else the first in `PICK_ORDER` that fills the
 *  card, from a theme not used yet. */
function pickOf<T>(
  kind: keyof HubPicks,
  rows: Source[],
  used: Set<string>,
  make: (row: Source, picked: boolean) => T | null,
): T | null {
  const chosen = rows.filter((r) => r.picks?.[kind]);
  const rest = [...rows].sort((a, b) => rank(a.themeGroup) - rank(b.themeGroup));
  for (const row of [...chosen, ...rest.filter((r) => !used.has(r.themeGroup)), ...rest]) {
    const card = make(row, chosen.includes(row));
    if (card) {
      used.add(row.themeGroup);
      return card;
    }
  }
  return null;
}

function trackOf(row: Source | undefined, articles: readonly Section[]): HubTrack | null {
  if (!row) return null;
  return {
    href: `/briefings/${row.slug}`,
    articles: articles.flatMap((slug) => {
      const s = section(row, slug);
      return s ? [{ title: s.title, href: s.href }] : [];
    }),
  };
}

/** Everything the hub prints from the briefings themselves. Titles, quotes, steps, verses and
 *  citations are lifted word for word. A theme whose text is missing keeps its line and link. */
export function hubOf(edition: readonly ThemeBriefing[], texts: readonly HubRow[]): BriefingHub {
  const rows: Source[] = texts.map((r) => ({ ...r, slug: briefingSlug(r.generatedAt, r.themeGroup) }));
  const byTheme = new Map(rows.map((r) => [r.themeGroup, r]));
  const weekly = edition.flatMap((b) => byTheme.get(b.themeGroup) ?? []);
  const used = new Set<string>();

  return {
    khutbah: pickOf("khutbah", weekly, used, khutbahOf),
    kultum: pickOf("kultum", weekly, used, kultumOf),
    kisah: pickOf("kisah", weekly, used, kisahOf),
    themes: [...edition]
      .sort((a, b) => BRIEFING_GROUPS.indexOf(a.themeGroup) - BRIEFING_GROUPS.indexOf(b.themeGroup))
      .map((b) => {
        const slug = briefingSlug(b.generatedAt, b.themeGroup);
        const row = byTheme.get(b.themeGroup);
        const parts: HubTheme["parts"] = row
          ? PART_SECTIONS.filter((part) => extractDeliverableSection(row.summaryMd, part)).map((part) => ({
              part,
              href: `/d/${slug}/${part}`,
            }))
          : [];
        if (row && /^## Pesan Flyer/m.test(row.summaryMd)) {
          parts.push({ part: "flyer", href: `/flyers/public?topic=${encodeURIComponent(b.themeGroup)}` });
        }
        return {
          themeGroup: b.themeGroup,
          href: `/briefings/${slug}`,
          title: (row && section(row, "khutbah")?.title) ?? null,
          parts,
        };
      }),
    fiqh: trackOf(byTheme.get(FIQH_GROUP), FIQH_ARTICLES),
    tafsir: trackOf(byTheme.get(TAFSIR_GROUP), TAFSIR_ARTICLES),
  };
}

/** The newest text of each group. The ids are found first, so only these texts are read. */
async function loadTexts(groups: string[]): Promise<HubRow[]> {
  const rows = (await db.execute(sql`
    SELECT theme_group, generated_at, summary_md, headline_stats->'hub_pick' AS hub_pick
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
  }>;
  return rows.map((r) => ({
    themeGroup: r.theme_group,
    generatedAt: new Date(r.generated_at),
    summaryMd: stripWordCountAnnotations(r.summary_md) ?? "",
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
