import { and, inArray, sql } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { db, schema } from "@/db";
import { routing } from "@/i18n/routing";
import { briefingSlug, getThemeBriefings } from "@/lib/briefing-data";
import { GROUP_BY_SLUG } from "@/lib/dashboard-metrics";
import { localeAwareFormat } from "@/lib/date-id";
import { wibDateString } from "@/lib/discussions-data";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { topicData, type DayRow } from "@/sky/pages/topic/data";
import { TopicView } from "@/sky/pages/topic/View";

import { LAST_14_DAYS, PAGE_SIZE, readPosts, scopeOf, topicsOf } from "./posts";

/* The room of one of the 14 themes, also in the weeks it gets no briefing: how much is written about it day after day,
 * its topics, the tone, and the posts themselves. Five light questions to the database, no model. */

const themeOf = (slug: string) => (Object.hasOwn(GROUP_BY_SLUG, slug) ? GROUP_BY_SLUG[slug] : null);

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => Object.keys(GROUP_BY_SLUG).map((slug) => ({ locale, slug })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/groups/[slug]">): Promise<Metadata> {
  const { slug, locale } = await params;
  const group = themeOf(slug);
  if (!group) return {};
  const t = await getTranslations({ locale });
  return {
    title: t("Briefing.group_page_title", { group }),
    description: t("Share.group_line", { group }),
    openGraph: shared({ locale, picture: `/groups/${slug}` }),
    alternates: localeAlternates({ locale, canonicalPath: `/groups/${slug}` }),
  };
}

export default async function ThemePage({ params, searchParams }: PageProps<"/[locale]/groups/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const group = themeOf(slug);
  if (!group) notFound();

  const topics = await topicsOf(group);
  const topicIds = topics.map((topic) => topic.id);
  // ?topic=<id>: only that topic. An id that isn't one of this theme's changes nothing.
  const asked = (await searchParams).topic;
  const chosen = topics.find((topic) => topic.id === asked)?.id ?? null;
  const scope = scopeOf(group, topicIds, chosen);

  const posts = await readPosts(scope, { tone: null, offset: 0, limit: PAGE_SIZE, locale });
  // How many a day, from where and in which tone: the hill and the tone come from the same rows.
  const rows = await db
    .select({
      day: sql<string>`to_char(posted_at AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD')`,
      platform: schema.socialPosts.platform,
      tone: schema.socialPosts.sentimentLabel,
      posts: sql<number>`count(*)::int`,
    })
    .from(schema.socialPosts)
    .where(and(scope, LAST_14_DAYS))
    .groupBy(sql`1`, sql`2`, sql`3`);
  const counts = topicIds.length
    ? await db
        .select({ topic: schema.socialPosts.topicId, posts: sql<number>`count(*)::int` })
        .from(schema.socialPosts)
        .where(and(inArray(schema.socialPosts.topicId, topicIds), sql`posted_at >= now() - interval '7 days'`))
        .groupBy(schema.socialPosts.topicId)
    : [];
  // The briefing of this week, or else the theme's last one, however old.
  const { edition, latest } = await getThemeBriefings();
  const last = latest.get(group);

  return (
    <TopicView
      {...topicData({
        slug,
        theme: group,
        topics: topics.map((topic) => ({
          ...topic,
          posts: Number(counts.find((row) => row.topic === topic.id)?.posts ?? 0),
        })),
        chosen,
        rows: rows.map((row): DayRow => ({ ...row, posts: Number(row.posts) })),
        today: wibDateString(new Date()),
        briefing: last
          ? {
              href: `/briefings/${briefingSlug(last.generatedAt, group)}`,
              date: edition.has(group)
                ? null
                : localeAwareFormat(last.generatedAt, locale, {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "Asia/Jakarta",
                  }),
            }
          : null,
      })}
      {...posts}
    />
  );
}
