import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import type { MediaVideo } from "@/lib/media-videos";
import { coverUrl, videoPath } from "@/lib/video";
import { HubSection } from "./primitives";
import { Reveal } from "./Reveal";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;

/**
 * The newest videos of the channel, as their covers: the cover carries the title, so it is not
 * repeated under it. Each opens its own page here, where the visitor's browser remembers what was
 * watched. This page loads nothing from YouTube but the pictures. On a phone the row is swiped
 * sideways.
 */
export function NewVideos({ t, videos }: { t: LandingT; videos: MediaVideo[] }) {
  if (videos.length === 0) return null;
  return (
    <HubSection title={t("videos_title")} more={{ href: "/media/video", label: t("videos_all") }}>
      <Reveal
        as="ul"
        className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-5 lg:overflow-visible lg:p-0"
      >
        {videos.map((v) => (
          <li key={v.youtubeId} className="shrink-0 grow-0 basis-[44%] snap-center sm:basis-[28%]">
            <Link
              href={videoPath(v.youtubeId)}
              prefetch={false}
              className="group block overflow-hidden rounded-[14px] bg-paper-deep"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- YouTube's own copy of the cover */}
              <img
                src={coverUrl(v, "large")}
                alt={v.title}
                loading="lazy"
                decoding="async"
                className="aspect-[5/9] w-full object-cover transition duration-500 group-hover:scale-[1.02]"
              />
            </Link>
          </li>
        ))}
      </Reveal>
    </HubSection>
  );
}
