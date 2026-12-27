import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { ATLAS_URL } from "@/lib/atlas";
import type { WeekKhutbah } from "@/lib/landing-khutbah";
import type { MediaVideo } from "@/lib/media-videos";
import { AtlasGlobe } from "./AtlasGlobe";
import { Doors } from "./Doors";
import { SocialLinks } from "./SocialLinks";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;
type NavT = Awaited<ReturnType<typeof getTranslations<"Nav">>>;

/**
 * The home page's first screen (owner 2026-12-26): the globe of Atlas Dunia Islam with one button
 * into it, and the site's four parts as doors along the lower edge. Header (65px) and first screen
 * together are exactly one screen high, on a laptop of 665px as on a phone of 640px: nothing the
 * visitor can choose from is below the fold. The globe takes whatever height the rest leaves.
 *
 * The atlas itself is a separate static app under /atlas/ (Caddy serves it from disk), so its
 * links are plain <a> with a full page load, like Belajar's.
 */
export function FirstScreen({
  t,
  tNav,
  locale,
  videos,
  khutbah,
}: {
  t: LandingT;
  tNav: NavT;
  locale: string;
  videos: MediaVideo[];
  khutbah?: WeekKhutbah;
}) {
  const wide = (chunks: React.ReactNode) => <span className="hidden lg:inline">{chunks}</span>;
  return (
    <section className="grid h-[calc(100svh-65px)] max-h-[860px] min-h-[570px] grid-rows-[minmax(0,1fr)_auto] bg-[radial-gradient(56rem_40rem_at_70%_38%,#ffffff,transparent_70%),linear-gradient(#f5f3ec,#fbfaf6)] lg:max-h-[1040px] lg:min-h-[560px]">
      <div className="mx-auto grid min-h-0 w-full max-w-[92.5rem] grid-cols-1 grid-rows-[auto_minmax(0,1fr)] px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:grid-rows-1 lg:gap-x-6 lg:px-[clamp(1.5rem,3.2vw,3rem)]">
        <div className="pt-4 max-lg:[@media(max-height:700px)]:pt-3 lg:self-center lg:py-4">
          <h1 className="font-display text-[clamp(2rem,9.6vw,3.2rem)] font-semibold leading-none tracking-[-0.018em] text-ink lg:text-[clamp(2.6rem,5.1vw,5rem)] lg:leading-[0.98]">
            {t("home_title")}
          </h1>
          <p className="mt-2 text-pretty text-[15px] leading-[1.45] text-ink-muted lg:mt-[1.125rem] lg:max-w-[31em] lg:text-[clamp(1rem,1.25vw,1.1875rem)] lg:leading-[1.55] lg:[@media(max-height:760px)]:mt-3">
            {t.rich("home_lede", { wide })}
          </p>
          <a
            href={ATLAS_URL}
            className="group mt-6 hidden h-[50px] items-center gap-2.5 whitespace-nowrap rounded-full bg-forest px-[1.625rem] font-semibold text-paper transition hover:bg-forest-hover lg:inline-flex lg:[@media(max-height:760px)]:mt-4 lg:[@media(max-height:760px)]:h-[46px]"
          >
            {t("home_atlas_cta")}
            <ArrowRight aria-hidden className="h-[18px] w-[18px] transition group-hover:translate-x-0.5" />
          </a>
          <SocialLinks className="-ml-3 mt-4 hidden lg:flex lg:[@media(max-height:760px)]:mt-2" />
        </div>
        <AtlasGlobe
          labels={{ picture: t("atlas_picture"), play: t("atlas_play"), pause: t("atlas_pause"), era: t("atlas_era") }}
        >
          {/* On a phone the button is a small one beside the globe. */}
          <a
            href={ATLAS_URL}
            aria-label={t("home_atlas_cta")}
            className="absolute -right-[4.25rem] bottom-1 inline-flex h-11 items-center gap-1.5 rounded-full bg-forest px-[0.8125rem] text-[15px] font-semibold text-paper transition hover:bg-forest-hover lg:hidden"
          >
            Atlas
            <ArrowRight aria-hidden className="h-[15px] w-[15px]" />
          </a>
          {/* The logos stand in the free strip right of the globe, above that button. They share the
              globe's height, so on a short phone they stand closer instead of on the text above. */}
          <SocialLinks className="absolute -right-[3.75rem] bottom-[3.375rem] flex-col lg:hidden [&_a]:h-[clamp(1.875rem,calc((100cqh-3.5rem)/4),2.75rem)]" />
        </AtlasGlobe>
      </div>
      <Doors t={t} tNav={tNav} locale={locale} videos={videos} khutbah={khutbah} />
    </section>
  );
}
