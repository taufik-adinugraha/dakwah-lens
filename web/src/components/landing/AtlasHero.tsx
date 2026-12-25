import { ArrowRight, DoorOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { ATLAS_ROOMS_URL, ATLAS_URL } from "@/lib/atlas";
import { AtlasGlobe } from "./AtlasGlobe";
import facts from "./globe/atlas-facts.json";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;

/**
 * The home page opens on "Atlas Dunia Islam" (owner 2026-12-25: "i want to publish our atlas,
 * as 'Atlas Dunia Islam', not as a small feature ... the globe should appear as hero in main
 * page"). The atlas itself is a separate static app under /atlas/ (Caddy serves it from disk),
 * so its links are plain <a> with a full page load, like Belajar's.
 */
export function AtlasHero({ t, locale }: { t: LandingT; locale: string }) {
  const nf = new Intl.NumberFormat(locale);
  return (
    <section
      data-atlas-hero=""
      className="relative isolate overflow-hidden bg-[radial-gradient(60rem_44rem_at_68%_42%,#ffffff,transparent_70%),linear-gradient(#f5f3ec,#fbfaf6)] font-body"
    >
      <AtlasGlobe
        labels={{
          picture: t("atlas_picture"),
          play: t("atlas_play"),
          pause: t("atlas_pause"),
          year: t("atlas_year"),
        }}
        text={
          <>
            <h1 className="font-display text-[clamp(2.5rem,5.6vw,4.75rem)] font-semibold leading-[0.98] tracking-[-0.025em] text-ink lg:text-balance">
              Atlas Dunia Islam
            </h1>
            <p className="mt-3 max-w-md text-pretty text-base leading-[1.6] text-ink-muted sm:text-lg lg:mt-5">
              {t("atlas_lede")}
            </p>
          </>
        }
        actions={
          <>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <a
                href={ATLAS_URL}
                className="group inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-forest px-7 text-[15px] font-semibold text-paper transition hover:bg-forest-hover"
              >
                {t("atlas_cta")}
                <ArrowRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </a>
              <a
                href={ATLAS_ROOMS_URL}
                className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border-[1.5px] border-forest px-6 text-[15px] font-semibold text-forest transition hover:bg-forest-tint"
              >
                <DoorOpen aria-hidden className="h-4 w-4" />
                {t("atlas_cta_rooms")}
              </a>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-ink-muted tabular-nums">
              {t("atlas_facts", {
                places: nf.format(facts.places),
                stories: nf.format(facts.stories),
                rooms: nf.format(facts.rooms),
              })}
            </p>
          </>
        }
      />
    </section>
  );
}
