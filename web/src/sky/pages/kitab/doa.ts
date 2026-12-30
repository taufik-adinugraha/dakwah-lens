import { duasForTopic, PUBLISHED, TOPICS } from "@/lib/doa";

import type { KitabProps } from "./data";

/** The name of a topic below its lantern: the search phrase of its page without "Doa". */
const SHORT: Record<string, string> = {
  "wafat-kubur": "Orang meninggal",
  "sakit-syifa": "Orang sakit",
  "keluarga-anak": "Anak & keluarga",
  "pagi-petang": "Dzikir pagi & petang",
  safar: "Safar & kendaraan",
  fitnah: "Terhindar fitnah",
};

function shortName(slug: string, query: string): string {
  if (SHORT[slug]) return SHORT[slug];
  const [first, ...rest] = query.replace(/^Doa (?:untuk )?/, "").split(" ");
  return [first, ...rest.map((w) => w.toLowerCase())].join(" ");
}

/** The topics of the du'a library, the fullest first. Counted is what can be opened there, as on /doa itself. */
export function lanterns(): KitabProps["doa"] {
  return {
    total: PUBLISHED.length,
    topics: TOPICS.map(({ slug, query, lead }) => ({
      slug,
      name: query,
      short: shortName(slug, query),
      lead,
      count: duasForTopic(slug).length,
    })).sort((a, b) => b.count - a.count),
  };
}
