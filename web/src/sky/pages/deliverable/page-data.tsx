import "server-only";

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BriefingOpened } from "@/components/BriefingOpened";
import { JsonLd } from "@/components/JsonLd";
import {
  BRIEFING_GROUPS,
  briefingName,
  briefingSlug,
  DELIVERABLE_HEADING_PATTERNS,
  extractDeliverableSection,
  getBriefingBySlug,
} from "@/lib/briefing-data";
import { isBriefingListed, isKeptInSearch } from "@/lib/briefing-listing";
import { partLine, partTitle } from "@/lib/briefing-metadata";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { localeAwareFormat } from "@/lib/date-id";
import { clipWords, leadParagraph, scriptMetaDescription, sectionTitle } from "@/lib/khutbah-kultum";
import { getWeekKhutbah } from "@/lib/landing-khutbah";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { articleSchema, breadcrumbSchema, deliverableMetaDescription, faqSchemaFromSection } from "@/lib/seo-schema";
import { shared, sharePicture } from "@/lib/share";

import { fridayOf } from "../home/data";
import { DeliverableView } from "./View";

/**
 * One piece of a briefing (khutbah, kajian, an article of the week's fiqh …). It has two addresses, `/d/{briefing}/{part}`,
 * which people share, and `/briefings/{briefing}/{part}`, from the days when that opened a window on the briefing. Both
 * show the same page and name the first as the one address.
 */
type Part = keyof typeof DELIVERABLE_HEADING_PATTERNS;
const PARTS = Object.keys(DELIVERABLE_HEADING_PATTERNS) as Part[];
const isPart = (s: string): s is Part => s in DELIVERABLE_HEADING_PATTERNS;

/** The Friday of a weekly khutbah, as the home page names it; none for an occasion, which is saved long before its day. */
const fridayFor = (row: { occasionSlug: string | null }, slug: string) =>
  row.occasionSlug ? null : fridayOf({ href: `/d/${slug}/khutbah` });

const inLocale = (row: { summaryMd: string; summaryMdEn: string | null }, locale: string) =>
  locale === "en" && row.summaryMdEn ? row.summaryMdEn : row.summaryMd;

export async function deliverableMetadata(locale: string, briefing: string, part: string): Promise<Metadata> {
  if (!isPart(part)) return { title: "Dakwah-Lens" };
  const row = await getBriefingBySlug(briefing);
  if (!row) return { title: "Dakwah-Lens" };
  const section = extractDeliverableSection(inLocale(row, locale), part);
  // The layout's title template adds " · Dakwah-Lens".
  // The canonical address carries the briefing's date, also when it was opened as "the newest of this theme".
  const slug = briefingSlug(row.generatedAt, row.themeGroup, row.occasionSlug);
  const title = section ? await partTitle(locale, part, section.heading, fridayFor(row, slug)) : "Dakwah-Lens";
  // For search: what it is and its date, as under a shared link, then how it begins: the opening paragraph of a khutbah
  // or kultum as its library card has it, otherwise the text itself without cue labels and Arabic.
  const line = await partLine(locale, part, row.generatedAt);
  const opening =
    section &&
    ((part === "khutbah" || part === "kultum" ? scriptMetaDescription(section.body, part) : null) ??
      deliverableMetaDescription(section.body));
  const description = section ? clipWords([line, opening].filter(Boolean).join(" "), 170) : undefined;
  const address = part === "genz" ? `/m/${slug}` : `/d/${slug}/${part}`;
  return {
    title,
    description,
    // Unlisted after BRIEFING_LISTED_DAYS: still reachable, and out of the index unless it is one of those that stay.
    robots: isBriefingListed(row) || isKeptInSearch(row, part) ? undefined : { index: false, follow: true },
    alternates: localeAlternates({ locale, canonicalPath: address, hasEn: Boolean(row.summaryMdEn) }),
    // Under a shared link the search line above would be half a sentence.
    openGraph: shared({
      locale,
      picture: address,
      title,
      description: line,
      publishedTime: row.generatedAt,
    }),
  };
}

export async function DeliverablePage({
  locale,
  briefing,
  part,
  paper,
  twin,
}: {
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
  const [headline, kit] = await Promise.all([
    partTitle(locale, part, section.heading, fridayFor(row, slug)),
    getTranslations({ locale, namespace: "Share" }).then((t) => t("briefing")),
  ]);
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
        data={[
          articleSchema({
            url,
            headline,
            bodyMarkdown: section.body,
            datePublished: row.generatedAt,
            locale,
            section: row.themeGroup,
            image: `${SITE_URL}${sharePicture(locale, here)}`,
          }),
          breadcrumbSchema([
            { name: "Dakwah-Lens", url: `${SITE_URL}/${locale}` },
            { name: kit, url: `${SITE_URL}/${locale}/briefings` },
            { name, url: `${SITE_URL}/${locale}/d/${slug}` },
            { name: headline, url },
          ]),
          faqSchemaFromSection(section.body),
        ].filter((s) => s !== null)}
      />
      <BriefingOpened slug={slug} name={name} part={part} />
      <DeliverableView
        part={part}
        briefing={slug}
        theme={{ slug: slugifyGroup(row.themeGroup ?? ""), name }}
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
          .map((k) => ({
            href: k.href,
            title: k.title,
            theme: { slug: slugifyGroup(k.themeGroup), name: k.themeGroup },
          }))}
        sameWeek={!older}
        flyers={BRIEFING_GROUPS.includes(row.themeGroup ?? "")}
        paper={paper}
      />
    </>
  );
}
