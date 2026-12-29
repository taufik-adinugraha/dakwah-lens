import "server-only";

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { BriefingOpened } from "@/components/BriefingOpened";
import { JsonLd } from "@/components/JsonLd";
import {
  BRIEFING_GROUPS,
  briefingName,
  briefingSlug,
  DELIVERABLE_HEADING_PATTERNS,
  extractDeliverableSection,
  FIQH_GROUP,
  getBriefingBySlug,
  TAFSIR_GROUP,
} from "@/lib/briefing-data";
import { isBriefingListed } from "@/lib/briefing-listing";
import { partLine } from "@/lib/briefing-metadata";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { localeAwareFormat } from "@/lib/date-id";
import { leadParagraph, scriptMetaDescription, sectionTitle } from "@/lib/khutbah-kultum";
import { getWeekKhutbah } from "@/lib/landing-khutbah";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { articleSchema, breadcrumbSchema, deliverableMetaDescription, faqSchemaFromSection } from "@/lib/seo-schema";
import { shared } from "@/lib/share";

import { DeliverableView } from "./View";

/**
 * One piece of a briefing (khutbah, kajian, an article of the week's fiqh …). It has two addresses, `/d/{briefing}/{part}`,
 * which people share, and `/briefings/{briefing}/{part}`, from the days when that opened a window on the briefing. Both
 * show the same page and name the first as the one address.
 */
type Part = keyof typeof DELIVERABLE_HEADING_PATTERNS;
const PARTS = Object.keys(DELIVERABLE_HEADING_PATTERNS) as Part[];
const isPart = (s: string): s is Part => s in DELIVERABLE_HEADING_PATTERNS;

const inLocale = (row: { summaryMd: string; summaryMdEn: string | null }, locale: string) =>
  locale === "en" && row.summaryMdEn ? row.summaryMdEn : row.summaryMd;

/** The object of a briefing's theme (sky/themes.ts); an occasion has none and gets the scroll. */
const themeSlug = (group: string | null) =>
  group === FIQH_GROUP ? "fiqh" : group === TAFSIR_GROUP ? "tafsir" : group ? slugifyGroup(group) : "";

export async function deliverableMetadata(locale: string, briefing: string, part: string): Promise<Metadata> {
  if (!isPart(part)) return { title: "Dakwah-Lens" };
  const row = await getBriefingBySlug(briefing);
  if (!row) return { title: "Dakwah-Lens" };
  const section = extractDeliverableSection(inLocale(row, locale), part);
  // The layout's title template adds " · Dakwah-Lens".
  const title = section ? section.heading : "Dakwah-Lens";
  // For search: the opening paragraph of a khutbah or kultum as its library card has it, otherwise the text itself
  // without cue labels and Arabic, about 155 characters.
  const description = section
    ? ((part === "khutbah" || part === "kultum" ? scriptMetaDescription(section.body, part) : null) ??
      deliverableMetaDescription(section.body))
    : undefined;
  // The canonical address carries the briefing's date, also when it was opened as "the newest of this theme".
  const slug = briefingSlug(row.generatedAt, row.themeGroup, row.occasionSlug);
  const address = part === "genz" ? `/m/${slug}` : `/d/${slug}/${part}`;
  return {
    title,
    description,
    // Unlisted after BRIEFING_LISTED_DAYS: still reachable, not indexed.
    robots: isBriefingListed(row) ? undefined : { index: false, follow: true },
    alternates: localeAlternates({ locale, canonicalPath: address, hasEn: Boolean(row.summaryMdEn) }),
    // Under a shared link the search line above would be half a sentence.
    openGraph: shared({
      locale,
      picture: address,
      title,
      description: await partLine(locale, part, row.generatedAt),
      publishedTime: row.generatedAt,
    }),
  };
}

export async function DeliverablePage({ locale, briefing, part, paper, twin }: {
  locale: string;
  briefing: string;
  part: string;
  /** `?print=1`: the page the PDF is made of. */
  paper?: boolean;
  /** At `/briefings/…`, where a piece that isn't there leads to its briefing. */
  twin?: boolean;
}) {
  if (!isPart(part)) notFound();
  // The article for students has a page of its own, with its discussion.
  if (part === "genz") redirect(`/${locale}/m/${briefing}`);
  setRequestLocale(locale);

  const row = await getBriefingBySlug(briefing);
  const section = row && extractDeliverableSection(inLocale(row, locale), part);
  if (!row || !section) {
    if (twin) redirect(`/${locale}/briefings/${briefing}`);
    notFound();
  }
  const slug = briefingSlug(row.generatedAt, row.themeGroup, row.occasionSlug);
  const text = inLocale(row, locale);
  const name = briefingName(row);
  const here = `/d/${slug}/${part}`;
  const url = `${SITE_URL}/${locale}${here}`;
  const pieces = PARTS.flatMap((p) => {
    const found = extractDeliverableSection(text, p);
    return found ? [{ part: p, title: sectionTitle(found.heading) ?? found.heading }] : [];
  });
  // Kept for an hour by landing-khutbah.ts, for the home page too: no question to the database for this view.
  const khutbah = part === "khutbah" ? await getWeekKhutbah() : [];
  const older = !isBriefingListed(row);

  return (
    <>
      <JsonLd
        data={
          [
            articleSchema({
              url,
              headline: section.heading,
              bodyMarkdown: section.body,
              datePublished: row.generatedAt,
              locale,
              section: row.themeGroup,
            }),
            breadcrumbSchema([
              { name: "Home", url: `${SITE_URL}/${locale}` },
              { name: "Briefing", url: `${SITE_URL}/${locale}/briefings` },
              { name, url: `${SITE_URL}/${locale}/d/${slug}` },
              { name: section.heading, url },
            ]),
            faqSchemaFromSection(section.body),
          ].filter((s) => s !== null)
        }
      />
      <BriefingOpened slug={slug} name={name} part={part} />
      <DeliverableView
        part={part}
        briefing={slug}
        theme={{ slug: themeSlug(row.themeGroup), name }}
        title={sectionTitle(section.heading) ?? section.heading}
        body={section.body}
        opening={leadParagraph(section.body, { max: 260 }) ?? ""}
        date={localeAwareFormat(row.generatedAt, locale, {
          weekday: "long",
          year: "numeric",
          month: "long",
          day: "numeric",
          timeZone: "Asia/Jakarta",
        })}
        older={older}
        url={url}
        pdf={`/api${here}/pdf?lang=${locale}`}
        pieces={pieces}
        khutbah={khutbah
          .filter((k) => k.href !== here)
          .slice(0, 4)
          .map((k) => ({ href: k.href, title: k.title, theme: { slug: slugifyGroup(k.themeGroup), name: k.themeGroup } }))}
        sameWeek={!older}
        flyers={BRIEFING_GROUPS.includes(row.themeGroup ?? "")}
        paper={paper}
      />
    </>
  );
}
