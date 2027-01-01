import "server-only";
import { assetToDataUrl } from "./load";
import { findAsset, type FlyerImageAsset } from "./registry";
import type { ResolvedAssets } from "../layouts/types";

const LOGO = { src: "/flyer-assets/logo.webp" };

/**
 * Resolve every asset a layout might need into a data URL — single
 * Promise.all so disk reads happen in parallel, results cached
 * module-scope by `assetToDataUrl`.
 *
 * The `primary` slot is the chosen image for THIS composition (photo or
 * ornament). The rest are shared decorative SVGs — layouts pick which
 * to use based on their design language.
 */
export async function resolveAssets(
  primaryAsset: FlyerImageAsset,
): Promise<ResolvedAssets> {
  const shared = [
    "stars-row",
    "dots",
    "arabesque",
    "arch",
    "star8",
    "lantern",
    "calligraphy-frame",
  ] as const;

  // Resolve all shared assets first (each `findAsset` is its own
  // async call but they share the same registry cache).
  const sharedAssets = await Promise.all(
    shared.map(async (id) => {
      const a = await findAsset(id);
      if (!a) throw new Error(`Missing shared flyer asset: ${id}`);
      return a;
    }),
  );

  // The du'a flyer background is chosen upstream (compose.ts
  // pickDuaBackground) and arrives as `primaryAsset`, so only ONE
  // background resolves to a data URL per render — no separate du'a
  // pool is inlined here anymore (was 3 photos on EVERY flyer render).
  const results = await Promise.all([
    assetToDataUrl(primaryAsset),
    assetToDataUrl(LOGO),
    ...sharedAssets.map((a) => assetToDataUrl(a)),
  ]);

  const [primary, logo] = results;
  const [starsRow, dotsPattern, arabesque, arch, star8, lantern, calligraphyFrame] =
    results.slice(2);

  return {
    primary,
    logo,
    starsRow,
    dotsPattern,
    arabesque,
    arch,
    star8,
    lantern,
    calligraphyFrame,
  };
}
