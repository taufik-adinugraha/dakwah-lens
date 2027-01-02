import { PUBLISHED, TOPICS } from "@/lib/doa";
import { countOfTopic, lanternName } from "@/sky/pages/doa/topics";

import type { KitabProps } from "./data";

/** The topics of the du'a library, the fullest first. Counted is what can be opened there, as on /doa itself. */
export function lanterns(): KitabProps["doa"] {
  return {
    total: PUBLISHED.length,
    topics: TOPICS.map(({ slug, query, lead }) => ({
      slug,
      name: query,
      short: lanternName(slug),
      lead,
      count: countOfTopic(slug),
    })).sort((a, b) => b.count - a.count),
  };
}
