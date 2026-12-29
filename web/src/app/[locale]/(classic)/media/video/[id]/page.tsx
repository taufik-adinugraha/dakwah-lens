import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ForestWash } from "@/components/ForestWash";
import { JsonLd } from "@/components/JsonLd";
import { Link } from "@/i18n/navigation";
import { mediaVideos, videoCards } from "@/lib/media-videos";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { breadcrumbSchema, videoSchema } from "@/lib/seo-schema";
import { coverUrl, videoPath } from "@/lib/video";
import { VideoWatch } from "./VideoWatch";

type Props = PageProps<"/[locale]/media/video/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const video = (await mediaVideos()).find((v) => v.youtubeId === id);
  if (!video) return {};
  const { title } = video;
  const description = video.blurb || title;
  return {
    title,
    description,
    // The title and the blurb are Indonesian in both languages, so /en is not a page of its own to
    // a search engine (as the du'a pages; lib/seo.ts).
    alternates: localeAlternates({ locale, canonicalPath: videoPath(id), hasEn: false, canonicalLocale: "id" }),
    openGraph: {
      title,
      description,
      type: "video.other",
      images: [{ url: coverUrl(video, "large"), width: 1280, height: 720, alt: title }],
    },
  };
}

/** One video on a page of its own (owner 2026-12-26), so that this site can remember, in the
 *  visitor's browser, what was watched and offer the next one. */
export default async function VideoPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const [t, videos] = await Promise.all([getTranslations("MediaVideo"), mediaVideos()]);
  const at = videos.findIndex((v) => v.youtubeId === id);
  if (at < 0) notFound();
  const video = videos[at];
  const cards = videoCards(videos);
  const url = `${SITE_URL}/id${videoPath(id)}`;

  return (
    <div className="relative isolate overflow-hidden bg-paper font-body text-ink">
      <ForestWash />
      <JsonLd
        data={[
          videoSchema({
            url,
            name: video.title,
            description: video.blurb || video.title,
            thumbnailUrl: coverUrl(video, "large"),
            uploadDate: video.published,
            youtubeId: id,
          }),
          breadcrumbSchema([
            { name: "Dakwah-Lens", url: `${SITE_URL}/id` },
            { name: "Video", url: `${SITE_URL}/id/media/video` },
            { name: video.title, url },
          ]),
        ]}
      />
      <div className="mx-auto max-w-[77.5rem] px-4 pb-16 sm:px-6 md:pt-3">
        <Link
          href="/media/video"
          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-ink-muted transition hover:text-ink md:mb-2"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          {t("all_videos")}
        </Link>
        <VideoWatch video={cards[at]} blurb={video.blurb} videos={cards} />
        <p className="mt-10 text-xs leading-relaxed text-ink-muted">{t("ai_note")}</p>
      </div>
    </div>
  );
}
