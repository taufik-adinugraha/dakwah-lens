/**
 * The platforms that have a page of their own under /radar/<platform>: where
 * each page takes its words from.
 *
 * Until 2026-12-28 this file also held example clusters, topics and outlets
 * with invented figures; a platform or region without posts showed them under
 * the names of real mosques and media. A page without posts now says so.
 */

export type PlatformKey =
  | "mainstream"
  | "youtube"
  | "tiktok"
  | "x"
  | "instagram"
  | "facebook";

export type DrilldownConfig = {
  /** i18n namespace for platform-specific copy. */
  namespace:
    | "Mainstream"
    | "Youtube"
    | "Tiktok"
    | "X"
    | "Instagram"
    | "Facebook";
};

export const DRILLDOWN_CONFIGS: Record<PlatformKey, DrilldownConfig> = {
  mainstream: { namespace: "Mainstream" },
  youtube: { namespace: "Youtube" },
  tiktok: { namespace: "Tiktok" },
  x: { namespace: "X" },
  instagram: { namespace: "Instagram" },
  facebook: { namespace: "Facebook" },
};

export const PLATFORM_SLUGS: readonly PlatformKey[] = [
  "mainstream",
  "youtube",
  "tiktok",
  "x",
  "instagram",
  "facebook",
];
