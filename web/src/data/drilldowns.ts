/**
 * The platforms that have a page of their own under /radar/<platform>: where
 * each page takes its words from and how many stories it lists.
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
  /** Number of stories rendered in the "Top stories" section. */
  storyCount: number;
};

export const DRILLDOWN_CONFIGS: Record<PlatformKey, DrilldownConfig> = {
  mainstream: { namespace: "Mainstream", storyCount: 6 },
  youtube: { namespace: "Youtube", storyCount: 5 },
  tiktok: { namespace: "Tiktok", storyCount: 5 },
  x: { namespace: "X", storyCount: 5 },
  instagram: { namespace: "Instagram", storyCount: 5 },
  facebook: { namespace: "Facebook", storyCount: 5 },
};

export const PLATFORM_SLUGS: readonly PlatformKey[] = [
  "mainstream",
  "youtube",
  "tiktok",
  "x",
  "instagram",
  "facebook",
];
