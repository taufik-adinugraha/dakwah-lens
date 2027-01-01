import { slugifyGroup } from "@/lib/dashboard-metrics";
import { FLYER_VARIANTS, isTwoCardSet, type FlyerVariant } from "@/lib/flyer/cards";
import { extractDedicatedFlyerBlock, flyerVariantsIn, type FlyerMessageSlot } from "@/lib/flyer/content";

export type Flyer = {
  /** The message on it: "Pegang Tali yang Amat Kuat" */
  name: string;
  kind: string;
  topic: string;
  /** Which object belongs to it (sky/themes.ts). */
  theme: string;
  day: string;
  /** The rest of what stands on it, for those who can't see the picture. */
  text: string[];
  full: string;
  small: string;
  /** Under this name it is downloaded. */
  file: string;
};

/** What a card is about. Not the A4 poster for a campus: that one hangs in its room (/m/…). */
const KINDS: Record<FlyerVariant, string> = {
  "general-a": "Khutbah",
  "general-b": "Aksi Sosial",
  "genz-a": "Hook Konten",
  "genz-b": "Refleksi Gen Z",
  "sunnah-a": "Ajakan Sunnah",
  "sunnah-b": "Doa Pekan Ini",
};
/** The first of the two cards a briefing has from 31 December 2026 on. */
const FIRST_OF_TWO = "Pesan Pekan Ini";
const TOPICS: Record<string, string> = { "Acara Kalender Islam": "Acara", "Acara Nasional": "Nasional" };

/**
 * The cards each briefing really has: six, two from 31 December 2026 on, none in the weekly fiqh and tafsir. A card that
 * isn't there must never be listed, its picture would be missing.
 */
export function flyersOf(
  briefings: readonly {
    slug: string;
    theme: string | null;
    occasion: string | null;
    day: string;
    text: string;
  }[],
  locale: string,
): Flyer[] {
  return briefings.flatMap(({ slug, theme, occasion, day, text }) => {
    const cards = flyerVariantsIn(text);
    const two = isTwoCardSet(cards);
    const topic = occasion || (theme ? (TOPICS[theme] ?? theme) : "Umum");
    return cards.map((card): Flyer => {
      const { headline, body, daleelCitation } = extractDedicatedFlyerBlock(
        text,
        FLYER_VARIANTS.indexOf(card) as FlyerMessageSlot,
      )!;
      const kind = two && card === "general-a" ? FIRST_OF_TWO : KINDS[card];
      const full = `/api/briefings/${slug}/flyer?variant=${card}&lang=${locale === "en" ? "en" : "id"}`;
      return {
        name: headline ?? kind,
        kind,
        topic,
        theme: slugifyGroup(theme ?? "umum"),
        day,
        // A citation can be left out on purpose, with a dash in its place; a chapter's Arabic title would be read out in
        // the wrong language.
        text: [body, (daleelCitation ?? "").replace(/\s*—?\s*\p{Script=Arabic}.*$/u, "")].filter((words) =>
          /\p{L}/u.test(words),
        ),
        full,
        small: `${full}&size=small`,
        file: `dakwah-lens-flyer-${slug}-${card}.png`,
      };
    });
  });
}
