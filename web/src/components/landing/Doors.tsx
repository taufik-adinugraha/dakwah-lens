import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";

import { SiteLink } from "@/components/SiteLink";
import { KOSAKATA_FIRST, KOSAKATA_WORDS } from "@/lib/belajar";
import { DUAS, hrCitation } from "@/lib/doa";
import { KITAB_COUNT } from "@/lib/kitab-retrieval";
import type { WeekKhutbah } from "@/lib/landing-khutbah";
import type { MediaVideo } from "@/lib/media-videos";
import { coverUrl } from "@/lib/video";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;
type NavT = Awaited<ReturnType<typeof getTranslations<"Nav">>>;

/** "Ya Allah, jadikanlah di hatiku cahaya …": the du'a of the Kitab & Doa door, from the site's own
 *  du'a data. The door shows its first clause, as it stands there. */
const LIGHT = DUAS.find((d) => d.citation === "Sahih Muslim 763a");

/** The upper part of a door: a taste of what is behind it. */
const TASTE =
  "absolute inset-x-0 top-0 px-3.5 pt-3 lg:pl-[clamp(1rem,1.7vw,1.75rem)] lg:pr-[4.125rem] lg:pt-[1.125rem]";

/**
 * The four parts of the site, with the same names as in the header. Each door shows a piece of what
 * is behind it; without the piece (no video feed, no khutbah this week) the door itself stays.
 */
export function Doors({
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
  const nf = new Intl.NumberFormat(locale);
  return (
    <div data-zone="doors" className="grid h-[clamp(256px,42svh,330px)] auto-rows-[minmax(0,1fr)] grid-cols-2 max-lg:[@media(max-height:700px)]:h-[clamp(212px,37svh,256px)] lg:h-[clamp(178px,29svh,270px)] lg:grid-cols-4">
      <Door
        href="/media/video"
        name={tNav("video")}
        line={t("door_video")}
        className="bg-[#17252b] text-white"
        arrow="bg-white text-[#17252b]"
      >
        <div className="absolute inset-0 -z-20 flex justify-center gap-[7px] px-[9px] pt-[9px] transition-transform duration-500 group-hover:-translate-y-1.5 motion-reduce:transition-none lg:gap-2.5 lg:px-3.5 lg:pt-3.5">
          {videos.slice(0, 3).map((v, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- YouTube's own copy of the cover, already small
            <img
              key={v.youtubeId}
              src={coverUrl(v, "small")}
              alt=""
              decoding="async"
              className={`aspect-[5/9] w-0 flex-1 self-start rounded-t-[9px] object-cover shadow-[0_6px_18px_rgb(0_0_0/0.35)] ${["", "mt-2 lg:mt-3.5", "mt-4 lg:mt-7"][i]}`}
            />
          ))}
        </div>
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(rgb(23_37_43/0)_34%,rgb(23_37_43/0.93)_72%)]" />
      </Door>

      <Door href="/briefings" name={tNav("dakwah_kit")} line={t("door_kit")} className="bg-forest text-white">
        {khutbah && (
          <div className={TASTE}>
            <p className="text-[13px] leading-[1.55] text-[#a9cfba] lg:mb-1 lg:text-sm">{t("khutbah_title")}</p>
            <p
              lang="id"
              className="line-clamp-2 font-display text-[0.95rem] font-medium leading-[1.2] tracking-[-0.018em] text-[#cfe6d8] lg:text-[clamp(1rem,1.3vw,1.28rem)] lg:leading-tight"
            >
              {khutbah.title}
            </p>
          </div>
        )}
      </Door>

      <Door
        href={`/belajar/${locale}`}
        name={tNav("belajar")}
        line={t("door_belajar", { words: nf.format(KOSAKATA_WORDS) })}
        className="bg-[#ecc878] text-[#3d2a06]"
        arrow="bg-[#3d2a06]/12 group-hover:bg-[#3d2a06]/22"
      >
        <div className={`${TASTE} flex items-baseline gap-2.5 lg:gap-3.5`}>
          <span
            lang="ar"
            dir="rtl"
            className="font-arabic text-[2.5rem] font-bold leading-none max-[376px]:text-[2.2rem] lg:text-[clamp(3rem,5.2vw,5rem)] lg:[@media(max-height:760px)]:text-[3.1rem]"
          >
            {KOSAKATA_FIRST.ar}
          </span>
          <span className="text-sm lg:text-base">{KOSAKATA_FIRST[locale === "en" ? "en" : "id"]}</span>
        </div>
      </Door>

      <Door
        href="/kitab"
        name={tNav("kitab_doa")}
        line={t("door_kitab", { duas: nf.format(DUAS.length), kitab: nf.format(KITAB_COUNT) })}
        className="bg-[#8a3d24] text-white"
      >
        {LIGHT && (
          <div className={TASTE}>
            <p
              lang="ar"
              dir="rtl"
              className="w-fit whitespace-nowrap font-arabic text-[1.18rem] leading-[1.55] text-[#ffe3c9] max-[376px]:text-[1.1rem] lg:text-[clamp(1.35rem,1.95vw,2rem)] lg:leading-[1.6] lg:[@media(max-height:760px)]:text-[1.35rem]"
            >
              {LIGHT.arabic.split(" وَ")[0]}
            </p>
            <p className="text-[13px] leading-[1.55] text-[#efc3a8] lg:text-sm">{locale === "en" ? LIGHT.citation : hrCitation(LIGHT)}</p>
          </div>
        )}
      </Door>
    </div>
  );
}

function Door({
  href,
  name,
  line,
  className,
  arrow = "bg-white/16 group-hover:bg-white/30",
  children,
}: {
  href: string;
  name: string;
  line: string;
  className: string;
  arrow?: string;
  children?: ReactNode;
}) {
  // The name comes first for a screen reader, the taste of what is inside after it.
  return (
    <SiteLink
      href={href}
      className={`group relative isolate flex flex-col justify-end overflow-hidden px-3.5 pt-3 pb-[0.8125rem] focus-visible:rounded-none focus-visible:outline-3 focus-visible:-outline-offset-6 focus-visible:outline-current lg:px-[clamp(1rem,1.7vw,1.75rem)] lg:pb-5 ${className}`}
    >
      <h2 className="whitespace-nowrap font-display text-[1.2rem] font-semibold leading-[1.08] tracking-[-0.018em] max-[376px]:text-[1.08rem] lg:text-[clamp(1.3rem,1.95vw,1.95rem)]">
        {name}
      </h2>
      <p className="mt-[3px] text-[13.5px] leading-[1.35] opacity-[0.92] max-lg:[@media(max-height:700px)]:hidden lg:mt-[5px] lg:text-[15px]">
        {line}
      </p>
      {children}
      <span
        aria-hidden
        className={`absolute right-4 top-4 hidden h-[38px] w-[38px] place-items-center rounded-full transition duration-200 group-hover:translate-x-1 motion-reduce:transition-none lg:grid ${arrow}`}
      >
        <ArrowRight className="h-[18px] w-[18px]" />
      </span>
    </SiteLink>
  );
}
