import { anchorsOf, duasForTopic, TOPICS } from "@/lib/doa";
import { DZIKIR_TOPIC, OLD_PLACES, placeOfDzikir, standsUnder } from "@/lib/dzikir";

/**
 * Until January 2027 the du'a themselves stood on /doa/pagi-petang. Where each of them is now, by its old `#place`: in one
 * of the two lists, or under the other lantern it belongs to.
 */
export function oldPlaces(): Record<string, string> {
  const places = { ...OLD_PLACES };
  for (const d of duasForTopic(DZIKIR_TOPIC)) {
    const anchors = anchorsOf(d);
    const other = TOPICS.find((t) => d.tags.includes(t.slug) && standsUnder(t.slug, anchors[0]))?.slug;
    for (const anchor of anchors) places[anchor] ??= placeOfDzikir(anchors[0]) ?? `/doa/${other}#${anchor}`;
  }
  return places;
}
