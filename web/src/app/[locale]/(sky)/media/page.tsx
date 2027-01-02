import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { mediaVideos } from "@/lib/media-videos";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { MediaView } from "@/sky/pages/media/View";

/**
 * Galeri Media (owner 2026-11-25: "replace galeri flyer with galeri media,
 * then show 2 options on the page: videos, flyers"): the videos
 * (/media/video) and the flyer gallery (/flyers/public).
 */

export async function generateMetadata({ params }: PageProps<"/[locale]/media">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Media" });
  const title = t("meta_title");
  const description = t("meta_description");
  return {
    title,
    description,
    // Two doors, to the videos and to the flyers: both are in the index themselves, this page has nothing of its own.
    robots: { index: false, follow: true },
    alternates: localeAlternates({ locale, canonicalPath: "/media" }),
    openGraph: shared({ locale, picture: "/media", title, description }),
  };
}

export default async function MediaPage({ params }: PageProps<"/[locale]/media">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const videos = await mediaVideos();
  return (
    <MediaView newest={videos.slice(0, 3).map(({ youtubeId, shape }) => ({ youtubeId, shape }))} count={videos.length} />
  );
}
