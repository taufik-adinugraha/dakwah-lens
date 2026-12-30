"use server";

import { GROUP_BY_SLUG } from "@/lib/dashboard-metrics";
import type { Post } from "@/sky/pages/topic/data";
import { TONES } from "@/sky/pages/radar-source/tone-lines";

import { PAGE_SIZE, readPosts, scopeOf, topicsOf } from "./posts";

export type LoadGroupPostsInput = {
  groupSlug: string;
  topicId: string | null;
  /** The first day the page shows, "2026-12-23". */
  since: string;
  tone: Post["tone"];
  offset: number;
  locale: string;
};

/** Anything beyond this many posts is almost certainly accidental. */
const MAX_OFFSET = 5000;

/** The next page of a theme's posts. What comes from the reader's browser is checked here again. */
export async function loadGroupPosts(input: LoadGroupPostsInput): Promise<{ posts: Post[]; more: boolean; next: number }> {
  const group = Object.hasOwn(GROUP_BY_SLUG, input.groupSlug) ? GROUP_BY_SLUG[input.groupSlug] : null;
  // A day that isn't one ends here too, before the database is asked.
  if (!group || !/^\d{4}-\d{2}-\d{2}$/.test(input.since) || Number.isNaN(Date.parse(input.since)))
    return { posts: [], more: false, next: 0 };
  const topicIds = (await topicsOf(group)).map((topic) => topic.id);
  return readPosts(scopeOf(group, topicIds, input.topicId), {
    since: input.since,
    tone: TONES.find((tone) => tone === input.tone) ?? null,
    offset: Math.min(Math.max(0, Math.floor(input.offset) || 0), MAX_OFFSET),
    limit: PAGE_SIZE,
    locale: input.locale === "en" ? "en" : "id",
  });
}
