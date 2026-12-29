import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ForestWash } from "@/components/ForestWash";
import { Link } from "@/i18n/navigation";
import { mediaVideos, videoCards } from "@/lib/media-videos";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { VideoGallery } from "./VideoGallery";

/**
 * The videos (owner 2026-11-25), as their covers; each opens a page of its own with the player.
 * The list is src/lib/media-videos.ts: the channel's YouTube feed (read at most once an hour), with
 * its curated entries on top.
 */

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/media/video">): Promise<Metadata> {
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

export default async function MediaVideoPage({
  params,
}: PageProps<"/[locale]/media/video">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("MediaVideo");
  const videos = await mediaVideos();

  return (
    <div className="relative isolate overflow-hidden bg-paper font-body">
      <ForestWash />
      <div className="mx-auto max-w-[77.5rem] px-4 pb-16 pt-3 sm:px-6 sm:pt-6">
        <Link
          href="/media"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {t("back")}
        </Link>
        <header className="mt-4 max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-forest">
            {t("eyebrow")}
          </p>
          <h1 className="mt-2 text-balance font-display text-3xl font-medium tracking-[-0.015em] text-ink sm:text-4xl">
            {t("heading")}
          </h1>
          <p className="mt-3 text-pretty text-sm leading-[1.7] text-ink-muted sm:text-base">
            {t("intro")}
          </p>
        </header>

        {videos.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-dashed border-hairline bg-white/70 p-8 text-center text-sm text-ink-muted">
            {t("empty")}
          </p>
        ) : (
          <VideoGallery videos={videoCards(videos)} />
        )}

        <p className="mt-10 text-xs leading-relaxed text-ink-muted">
          {t("ai_note")}
        </p>
      </div>
    </div>
  );
}
