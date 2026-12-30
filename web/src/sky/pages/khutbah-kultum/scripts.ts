import {
  BRIEFING_GROUPS,
  briefingSlug,
  extractDeliverableSection,
  type KhutbahKultumBriefing,
} from "@/lib/briefing-data";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import {
  daleelPassages,
  firstSermon,
  khutbahSteps,
  leadParagraph,
  sectionTitle,
  splitCitation,
  WEEK_HOOK,
} from "@/lib/khutbah-kultum";
import { formatWeekLabel } from "@/lib/week-filter";

import type { Scroll } from "./asked";
import type { Script } from "./View";

/**
 * What the library shows of a briefing's khutbah or kultum, all of it taken from the text itself: its title, the steps
 * it asks for (or else its first paragraph) and its first passages. Null when the briefing hasn't that section, so
 * nothing here can lead to a page that doesn't exist.
 */
function toScript(b: KhutbahKultumBriefing, kind: Scroll, locale: string): Script | null {
  const section = extractDeliverableSection(locale === "en" && b.summaryMdEn ? b.summaryMdEn : b.summaryMd, kind);
  if (!section) return null;

  const special = !BRIEFING_GROUPS.includes(b.themeGroup);
  const occasion = b.headlineStats?.occasion_name;
  // The second sermon is liturgy with reflections of its own (see firstSermon).
  const scope = kind === "khutbah" ? firstSermon(section.body) : section.body;
  const steps = kind === "khutbah" ? khutbahSteps(section.body) : [];

  return {
    slug: b.occasionSlug ?? slugifyGroup(b.themeGroup),
    theme: slugifyGroup(b.themeGroup),
    name: special && typeof occasion === "string" && occasion ? occasion : b.themeGroup,
    special,
    href: `/d/${briefingSlug(b.generatedAt, b.themeGroup, b.occasionSlug)}/${kind}`,
    title: sectionTitle(section.heading),
    steps,
    // Before September 2026 a khutbah had no steps: its first words about the week, not its opening formula.
    lead: steps.length ? null : leadParagraph(scope, kind === "khutbah" ? { prefer: WEEK_HOOK } : {}),
    words: section.body.trim().split(/\s+/).length,
    passages: daleelPassages(scope).map(({ cite, arabic, translation }) => {
      const { name, locator } = splitCitation(cite);
      return { name, chapter: locator, arabic, translation };
    }),
  };
}

/** The scripts of one kind: special editions first, newest first, then the themes in their usual order. */
export function scriptsOf(briefings: KhutbahKultumBriefing[], kind: Scroll, locale: string): Script[] {
  const order = (b: KhutbahKultumBriefing) => BRIEFING_GROUPS.indexOf(b.themeGroup);
  return [...briefings]
    .sort((a, b) => order(a) - order(b) || b.generatedAt.getTime() - a.generatedAt.getTime())
    .flatMap((b) => toScript(b, kind, locale) ?? []);
}

/** "21–27 Des"; a week of long ago keeps its year. */
export function weekName(week: string, locale: string, now = Date.now()): string {
  const label = formatWeekLabel(week, locale);
  return Math.abs(now - Date.parse(`${week}T00:00:00Z`)) < 90 * 86_400_000 ? label.replace(/,?\s\d{4}/g, "") : label;
}
