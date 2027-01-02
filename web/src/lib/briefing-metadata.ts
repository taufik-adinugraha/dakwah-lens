import "server-only";

import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { briefingSlug, getBriefingBySlug, type DELIVERABLE_HEADING_PATTERNS } from "@/lib/briefing-data";
import { isBriefingListed } from "@/lib/briefing-listing";
import { localeAwareFormat } from "@/lib/date-id";
import { clipWords, leadParagraph, openingSentences, sectionTitle } from "@/lib/khutbah-kultum";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";

type Part = keyof typeof DELIVERABLE_HEADING_PATTERNS;

/**
 * What a briefing is about, in its own words: the first theme of "Tema Utama",
 * its name and the sentence after it, whole. The fiqh, tafsir and occasion
 * briefings have no such section; there it is the opening of the summary.
 *
 * It used to be the first 220 characters of the briefing, which is a table of
 * figures on some and half a sentence on all.
 */
export function briefingDescription(markdown: string): string | null {
  for (const heading of ["(?:Tema Utama|Main Themes)", "(?:Ringkasan Eksekutif|Executive Summary)"]) {
    const section = new RegExp(`^##\\s+${heading}[^\\n]*\\n([\\s\\S]*?)(?=^##\\s|(?![\\s\\S]))`, "im").exec(
      markdown,
    )?.[1];
    const lead = section && leadParagraph(section, { max: 5000 });
    if (lead) return clipWords(openingSentences(lead, 200), 300);
  }
  return null;
}

/** The line under a shared link to one part: always the same words, with its date. */
export async function partLine(locale: string, part: Part, publishedAt: Date): Promise<string> {
  const t = await getTranslations({ locale, namespace: "Share" });
  const date = localeAwareFormat(publishedAt, locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  if (part.startsWith("artikel-")) return t("part_fiqh", { date });
  if (part.startsWith("tafsir-")) return t("part_tafsir", { date });
  return t(`part_${part as Exclude<Part, `artikel-${number}` | `tafsir-${number}`>}`, { date });
}

/**
 * The title of one part for search engines and shared links: what it is, in the words people search with, then
 * its own title ("Khutbah Jumat 1 Januari 2027: Empat Pertanyaan yang Menunggu Jawaban Kita"). The heading in the
 * briefing says "Artikel 1 — …" and "Tafsir 3 — …", which nobody types into Google. A heading without a title of its
 * own stays. `friday`: the Friday a khutbah is written for (fridayOf, sky/pages/home/data.ts); people look for the
 * khutbah of that day. An occasion's khutbah is saved long before its day, so it goes without.
 */
export async function partTitle(locale: string, part: Part, heading: string, friday?: Date | null): Promise<string> {
  const title = sectionTitle(heading);
  if (!title) return heading;
  const t = await getTranslations({ locale, namespace: "Share" });
  if (part === "khutbah" && friday) {
    const date = localeAwareFormat(friday, locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    return t("title_khutbah_on", { date, title });
  }
  if (part.startsWith("artikel-")) return t("title_fiqh", { title });
  if (part.startsWith("tafsir-")) return t("title_tafsir", { title });
  return t(`title_${part as Exclude<Part, `artikel-${number}` | `tafsir-${number}`>}`, { title });
}

/**
 * Metadata of a briefing at `/d/{slug}` and at `/briefings/{slug}`, the page the
 * app itself links to. Both name `/d/{slug}` as the one address (canonical), with
 * the briefing's date in it, also when `address` is only a theme ("its newest one").
 * With `part`: the same page opened at one part of it.
 */
export async function briefingMetadata(locale: string, address: string, part?: Part): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "Briefing" });
  const row = await getBriefingBySlug(address);
  if (!row) return { title: t("brief_not_found_title") };
  const slug = briefingSlug(row.generatedAt, row.themeGroup, row.occasionSlug);

  // Group labels ("Teknologi & AI") are readable Indonesian: used as they are.
  const title = t("brief_page_title", {
    scope: row.themeGroup ?? t("brief_scope_all"),
    date: localeAwareFormat(row.generatedAt, locale, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }),
  });
  const description = part
    ? await partLine(locale, part, row.generatedAt)
    : (briefingDescription(locale === "en" && row.summaryMdEn ? row.summaryMdEn : row.summaryMd) ??
      t("page_description"));
  // The students' part has its own page, /m.
  const path = part === "genz" ? `/m/${slug}` : part ? `/d/${slug}/${part}` : `/d/${slug}`;

  return {
    title,
    description,
    // Unlisted after BRIEFING_LISTED_DAYS: still reachable, not indexed.
    robots: isBriefingListed(row) ? undefined : { index: false, follow: true },
    alternates: localeAlternates({
      locale,
      canonicalPath: part ? `/d/${slug}/${part}` : path,
      hasEn: Boolean(row.summaryMdEn),
    }),
    openGraph: shared({ locale, picture: path, title, description, publishedTime: row.generatedAt }),
  };
}
