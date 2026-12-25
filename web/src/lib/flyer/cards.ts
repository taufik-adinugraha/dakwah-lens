/**
 * The flyer cards of one briefing. Plain data, safe to import in the browser;
 * `flyerVariantsIn` (content.ts) reads which cards a briefing has.
 *
 * A card is found by the number in its heading (`### Pesan Flyer N`), never by
 * its position, and each number has its own picture address
 * (`/api/briefings/{slug}/flyer?variant=…`). Briefings up to 24 December 2026
 * carry the numbers 1 to 6; from 31 December 2026 a briefing carries two, still
 * numbered 1 and 6, so every shared picture link stays valid.
 */

/** The variant of each number, 1 to 6. */
export const FLYER_VARIANTS = [
  "general-a",
  "general-b",
  "genz-a",
  "genz-b",
  "sunnah-a",
  "sunnah-b",
] as const;

export type FlyerVariant = (typeof FLYER_VARIANTS)[number];

/** True for the two-card set (numbers 1 and 6): card 1 is then "Pesan Pekan
 *  Ini", where the six-card set has the khutbah's message in that place. */
export function isTwoCardSet(variants: readonly FlyerVariant[]): boolean {
  return variants.every((v) => v === "general-a" || v === "sunnah-b");
}
