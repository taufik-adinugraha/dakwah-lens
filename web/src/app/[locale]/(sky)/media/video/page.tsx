import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { mediaVideos } from "@/lib/media-videos";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { VideosView } from "@/sky/pages/videos/View";

/**
 * The videos (owner 2026-11-25), as their covers; each opens a page of its own with the player.
 * The list is src/lib/media-videos.ts: the channel's YouTube feed (read at most once an hour), with
 * its curated entries on top.
 */

export async function generateMetadata({ params }: PageProps<"/[locale]/media/video">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "MediaVideo" });
  const title = t("meta_title");
  const description = t("meta_description");
  return {
    title,
    description,
    alternates: localeAlternates({ locale, canonicalPath: "/media/video" }),
    openGraph: shared({ locale, picture: "/media/video", title, description }),
  };
}

export default async function VideosPage({ params }: PageProps<"/[locale]/media/video">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <VideosView videos={await mediaVideos()} />;
}
