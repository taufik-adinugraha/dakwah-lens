"use server";

import { GROUP_BY_SLUG } from "@/lib/dashboard-metrics";
import type { Post } from "@/sky/pages/topic/data";
import { TONES } from "@/sky/pages/radar-source/tone-lines";

import { PAGE_SIZE, readPosts, scopeOf, topicsOf } from "./posts";

export type LoadGroupPostsInput = {
  groupSlug: string;
  topicId: string | null;
  tone: Post["tone"];
  offset: number;
  locale: string;
};

/** Anything beyond this many posts is almost certainly accidental. */
const MAX_OFFSET = 5000;

/** The next page of a theme's posts. What comes from the reader's browser is checked here again. */
export async function loadGroupPosts(input: LoadGroupPostsInput): Promise<{ posts: Post[]; more: boolean }> {
  const group = Object.hasOwn(GROUP_BY_SLUG, input.groupSlug) ? GROUP_BY_SLUG[input.groupSlug] : null;
  if (!group) return { posts: [], more: false };
  const topicIds = (await topicsOf(group)).map((topic) => topic.id);
  return readPosts(scopeOf(group, topicIds, input.topicId), {
    tone: TONES.find((tone) => tone === input.tone) ?? null,
    offset: Math.min(Math.max(0, Math.floor(input.offset) || 0), MAX_OFFSET),
    limit: PAGE_SIZE,
    locale: input.locale === "en" ? "en" : "id",
  });
}
