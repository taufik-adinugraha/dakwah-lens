import "server-only";

import { getTranslations } from "next-intl/server";

import { DELIVERABLE_HEADING_PATTERNS, extractDeliverableSection, getBriefingBySlug } from "@/lib/briefing-data";
import { GROUP_BY_SLUG } from "@/lib/dashboard-metrics";
import { localeAwareFormat } from "@/lib/date-id";
import { getTopic } from "@/lib/doa";
import { TIMES } from "@/lib/dzikir";
import { extractMahasiswaContent } from "@/lib/flyer/content";
import { clipWords, sectionTitle, stripInlineMarkdown } from "@/lib/khutbah-kultum";
import type { PictureText } from "@/lib/share-picture";

/** The heading each main page opens with, as [namespace, key] in messages/. */
const HEADINGS = {
  home: ["Landing", "home_title"],
  briefings: ["Briefing", "page_title"],
  "khutbah-kultum": ["KhutbahKultum", "heading"],
  kitab: ["Kitab", "page_title"],
  doa: ["Share", "doa"],
  radar: ["Share", "radar"],
  media: ["Media", "heading"],
  "media/video": ["MediaVideo", "meta_title"],
  "flyers/public": ["Flyers", "page_title_public"],
  discussions: ["Discussion", "discussions_index_title"],
  about: ["About", "hero_title"],
  contact: ["Contact", "hero_title"],
  "how-it-works": ["Share", "how_it_works"],
  transparency: ["Transparency", "hero_title"],
  privacy: ["Privacy", "hero_title"],
  terms: ["Terms", "hero_title"],
} as const;

/** What stands on the picture of a page of ours; null for an address that is none. The words always
 *  come from the page itself, never from the address, so nobody can have us draw their own. */
export async function pictureText(locale: string, path: string): Promise<PictureText | null> {
  if (Object.hasOwn(HEADINGS, path)) {
    const [namespace, key] = HEADINGS[path as keyof typeof HEADINGS];
    const t = await getTranslations({ locale, namespace });
    return { title: t(key as never) };
  }

  const [kind, slug, part, more] = path.split("/");
  if (!slug || more) return null;
  if (kind === "groups" && !part) {
    return Object.hasOwn(GROUP_BY_SLUG, slug) ? { title: GROUP_BY_SLUG[slug] } : null;
  }
  if (kind === "doa" && !part) {
    const time = TIMES.find((t) => slug === `dzikir-${t}`);
    if (time) return { title: (await getTranslations({ locale, namespace: "Dzikir" }))(time) };
    const topic = getTopic(slug);
    return topic ? { title: topic.query } : null;
  }
  if (kind !== "d" && (kind !== "m" || part)) return null;
  if (part && !Object.hasOwn(DELIVERABLE_HEADING_PATTERNS, part)) return null;

  const row = await getBriefingBySlug(slug);
  if (!row) return null;
  const t = await getTranslations({ locale });
  const date = localeAwareFormat(row.generatedAt, locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  });
  const named = (what: string) => `${what}, ${date}`;
  const body = locale === "en" && row.summaryMdEn ? row.summaryMdEn : row.summaryMd;

  if (kind === "m") {
    const { question } = extractMahasiswaContent(body);
    return question ? { title: clipWords(question, 140), line: named(t("Briefing.hub_part_genz")) } : null;
  }
  if (!part) return { title: row.themeGroup ?? t("Briefing.brief_scope_all"), line: named(t("Share.briefing")) };

  const section = extractDeliverableSection(body, part as keyof typeof DELIVERABLE_HEADING_PATTERNS);
  if (!section) return null;
  const name = stripInlineMarkdown(section.heading.split(/\s[—–]\s/)[0]);
  const title = sectionTitle(section.heading);
  // The four articles of the fiqh and tafsir briefings are "Artikel 2", "Tafsir 3": say which track.
  const what = /^(?:artikel|tafsir)-/.test(part) ? (row.themeGroup ?? name) : name;
  return title ? { title: clipWords(title, 140), line: named(what) } : { title: name, line: date };
}
