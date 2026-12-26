import { getTranslations } from "next-intl/server";

import { ATLAS_ROOMS, atlasUrl } from "@/lib/atlas";
import { HubSection } from "./primitives";
import { Reveal } from "./Reveal";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;

/** One city through time and four buildings; each opens the atlas right there. The pictures
 *  are taken from the atlas itself (no photo). */
const DOORS = [
  { id: "baghdad", at: "baghdad-3d", wide: true },
  { id: "haram", at: "ruang-haram", wide: false },
  { id: "qibli", at: "ruang-qibli", wide: false },
  { id: "kordoba", at: "ruang-kordoba", wide: false },
  { id: "kapal", at: "ruang-kapal", wide: false },
] as const;

/**
 * What waits inside the atlas: the globe on the first screen doesn't tell a visitor that one can
 * stand in a street or a mosque.
 */
export function AtlasRooms({ t, locale }: { t: LandingT; locale: string }) {
  return (
    <HubSection
      title={t("atlas_rooms_title")}
      lede={t("atlas_rooms_lede")}
      more={{ href: atlasUrl(locale, ATLAS_ROOMS), label: t("atlas_rooms_all") }}
    >
      <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-6">
        {DOORS.map((d, i) => (
          <Reveal
            key={d.id}
            delay={i * 60}
            className={d.wide ? "col-span-2 lg:col-span-4" : "lg:col-span-2"}
          >
            <a href={atlasUrl(locale, d.at)} className="group flex h-full flex-col">
              <span className={`relative block w-full flex-1 overflow-hidden rounded-xl bg-paper-deep ${d.wide ? "min-h-52 sm:min-h-72" : "aspect-[4/3] lg:aspect-auto lg:min-h-60"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- small files made for this spot, cached for a day */}
                <img
                  src={`/atlas-globe/${d.id}.webp`}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              </span>
              <span className="mt-3 block font-display text-lg font-semibold leading-snug text-ink transition group-hover:text-forest">
                {t(`atlas_door_${d.id}`)}
              </span>
              <span className="mt-0.5 block text-sm leading-snug text-ink-muted">{t(`atlas_door_${d.id}_when`)}</span>
            </a>
          </Reveal>
        ))}
      </div>
    </HubSection>
  );
}
