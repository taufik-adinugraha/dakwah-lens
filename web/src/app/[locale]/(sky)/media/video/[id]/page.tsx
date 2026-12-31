import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/JsonLd";
import { mediaVideos } from "@/lib/media-videos";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { breadcrumbSchema, videoSchema } from "@/lib/seo-schema";
import { coverUrl, videoPath } from "@/lib/video";
import { videoText } from "@/lib/video-texts";
import { VideoView } from "@/sky/pages/video/View";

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
  const videos = await mediaVideos();
  const video = videos.find((v) => v.youtubeId === id);
  if (!video) notFound();
  const url = `${SITE_URL}/id${videoPath(id)}`;

  return (
    <>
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
      <VideoView video={video} videos={videos} text={videoText(video)} />
    </>
  );
}
