import type { MetadataRoute } from "next";
import { sql } from "drizzle-orm";

import { db, schema } from "@/db";
import { briefingSlug } from "@/lib/briefing-data";
import { briefingListedSql } from "@/lib/briefing-listing";
import { atlasUrl } from "@/lib/atlas";
import { mediaVideos } from "@/lib/media-videos";
import { SITE_URL } from "@/lib/seo";
import { videoPath } from "@/lib/video";
import { DOA_LIBRARY_UPDATED, TOPICS } from "@/lib/doa";

// Render at request time against the live DB. (As a build-time static
// route the briefing query ran in the Docker build container, which has
// no DB reachability, so only the static routes were emitted.)
export const dynamic = "force-dynamic";

// Public, translated UI routes (localePrefix "always" -> both /id and /en).
const STATIC_PATHS = [
  "",
  "/briefings",
  "/kitab",
  "/about",
  "/how-it-works",
  "/transparency",
  "/privacy",
  "/terms",
  "/contact",
  "/discussions",
  "/flyers/public",
  "/media",
  "/media/video",
  "/khutbah-kultum",
] as const;

// Deliverable sub-page slugs by briefing type (keys of
// DELIVERABLE_HEADING_PATTERNS). Weekly + occasion briefings carry all 8
// sections (enforced by the save validators); Fiqh carries 4 articles.
const WEEKLY_DELIVERABLES = [
  "khutbah",
  "kultum",
  "kajian",
  "kisah",
  "home",
  "content",
  "action",
];
const FIQH_DELIVERABLES = ["artikel-1", "artikel-2", "artikel-3", "artikel-4"];
const TAFSIR_DELIVERABLES = ["tafsir-1", "tafsir-2", "tafsir-3", "tafsir-4"];

/** hreflang alternates. `en` is only asserted when an English body exists. */
function alternates(path: string, hasEn: boolean) {
  const languages: Record<string, string> = {
    id: `${SITE_URL}/id${path}`,
    "x-default": `${SITE_URL}/id${path}`,
  };
  if (hasEn) languages.en = `${SITE_URL}/en${path}`;
  return { languages };
}

// Pages whose content is the newest listed briefings: their lastmod is the
// newest briefing's date. The other static pages change rarely and get NO
// lastmod: until 2026-12-11 every entry said "modified now" on every fetch,
// a signal Google learns to ignore for the whole sitemap.
const BRIEFING_DRIVEN = new Set<string>([
  "",
  "/briefings",
  "/khutbah-kultum",
  "/flyers/public",
  "/discussions",
]);

type BriefingRow = {
  generatedAt: Date;
  themeGroup: string | null;
  occasionSlug: string | null;
  hasEn: boolean;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  let rows: BriefingRow[] = [];
  try {
    rows = await db
      .select({
        generatedAt: schema.briefings.generatedAt,
        themeGroup: schema.briefings.themeGroup,
        occasionSlug: schema.briefings.occasionSlug,
        hasEn: sql<boolean>`${schema.briefings.summaryMdEn} is not null`,
      })
      .from(schema.briefings)
      // Unlisted briefings (older than BRIEFING_LISTED_DAYS) stay
      // reachable but are noindexed, so they leave the sitemap too.
      .where(briefingListedSql());
  } catch {
    // Never let a DB hiccup 500 the whole sitemap — serve static routes.
  }
  const newest = rows.reduce<Date | undefined>(
    (m, r) => (!m || r.generatedAt > m ? r.generatedAt : m),
    undefined,
  );

  // 1) Static UI routes — bilingual.
  for (const path of STATIC_PATHS) {
    entries.push({
      url: `${SITE_URL}/id${path}`,
      ...(BRIEFING_DRIVEN.has(path) && newest ? { lastModified: newest } : {}),
      changeFrequency:
        path === "" || path === "/briefings"
          ? "daily"
          : path === "/khutbah-kultum"
            ? "weekly"
            : "monthly",
      priority: path === "" ? 1 : path === "/khutbah-kultum" ? 0.8 : 0.6,
      alternates: alternates(path, true),
    });
  }

  // 1a) Atlas Dunia Islam: a static page outside Next (deploy/Caddyfile), one address per language.
  const atlas = { id: `${SITE_URL}${atlasUrl("id")}`, en: `${SITE_URL}${atlasUrl("en")}` };
  for (const url of [atlas.id, atlas.en])
    entries.push({ url, changeFrequency: "weekly", priority: 0.9, alternates: { languages: { ...atlas, "x-default": atlas.id } } });

  // 1b) One page per video: Indonesian title and text, so no English alternate (as the du'a pages).
  for (const v of await mediaVideos()) {
    entries.push({
      url: `${SITE_URL}/id${videoPath(v.youtubeId)}`,
      lastModified: new Date(v.published),
      changeFrequency: "monthly",
      priority: 0.7,
      alternates: alternates(videoPath(v.youtubeId), false),
    });
  }

  // 1c) Du'a topic pages — evergreen, Indonesian-only, fully static.
  // `hasEn: false` so no English alternate is asserted; the pages also pin
  // their canonical to /id (see lib/seo `canonicalLocale`). lastmod is the
  // date the library last changed (lib/doa DOA_LIBRARY_UPDATED, pinned to
  // the data's hash by doa.test.ts).
  const doaUpdated = new Date(`${DOA_LIBRARY_UPDATED}T00:00:00+07:00`);
  entries.push({
    url: `${SITE_URL}/id/doa`,
    lastModified: doaUpdated,
    changeFrequency: "monthly",
    priority: 0.7,
    alternates: alternates("/doa", false),
  });
  for (const t of TOPICS) {
    entries.push({
      url: `${SITE_URL}/id/doa/${t.slug}`,
      lastModified: doaUpdated,
      changeFrequency: "monthly",
      priority: 0.8,
      alternates: alternates(`/doa/${t.slug}`, false),
    });
  }

  // 2) Every LISTED briefing's deliverable pages.
  for (const r of rows) {
    const slug = briefingSlug(r.generatedAt, r.themeGroup, r.occasionSlug);
    const hub = `/d/${slug}`;
    // The bare hub URL (`/d/<slug>`) is intentionally NOT emitted: it
    // renders a thin, noindexed card-grid, so submitting it in the sitemap
    // triggers a Google Search Console "Submitted URL marked noindex"
    // exclusion. Only the indexable deliverable pages below belong here.

    const isWeekly =
      r.themeGroup !== "Fiqh Pekan Ini" && r.themeGroup !== "Tafsir Pekan Ini";
    const deliverables = isWeekly
      ? WEEKLY_DELIVERABLES
      : r.themeGroup === "Fiqh Pekan Ini"
        ? FIQH_DELIVERABLES
        : TAFSIR_DELIVERABLES;

    for (const d of deliverables) {
      const path = `${hub}/${d}`;
      entries.push({
        url: `${SITE_URL}/id${path}`,
        lastModified: r.generatedAt,
        changeFrequency: "monthly",
        priority: 0.7,
        alternates: alternates(path, r.hasEn),
      });
    }

    // Mahasiswa pack's canonical home is `/m/{slug}`, not the
    // `/d/{slug}/genz` share URL (which now redirects there) —
    // submit the canonical page directly so it gets indexed.
    if (isWeekly) {
      entries.push({
        url: `${SITE_URL}/id/m/${slug}`,
        lastModified: r.generatedAt,
        changeFrequency: "monthly",
        priority: 0.7,
        alternates: alternates(`/m/${slug}`, r.hasEn),
      });
    }
  }

  return entries;
}
