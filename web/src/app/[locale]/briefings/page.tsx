import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ForestWash } from "@/components/ForestWash";
import { Link } from "@/i18n/navigation";
import {
  BRIEFING_GROUPS,
  briefingSlug,
  FIQH_GROUP,
  getSpecialBriefings,
  getThemeBriefings,
  TAFSIR_GROUP,
} from "@/lib/briefing-data";
import { getBriefingHub, type HubTheme, type HubTrack } from "@/lib/briefing-hub";
import { BRIEFING_LISTED_DAYS } from "@/lib/briefing-listing";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { localeAwareFormat } from "@/lib/date-id";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { HubHeading } from "./HubHeading";
import { WatchedRoomsNudge } from "./WatchedRoomsNudge";
import { WeekPicks } from "./WeekPicks";

// Rendered on demand: the build has no database.
export const dynamic = "force-dynamic";

const WRAP = "mx-auto max-w-[73.75rem] px-4 sm:px-6 lg:px-8";

export async function generateMetadata({ params }: PageProps<"/[locale]/briefings">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Briefing" });
  const title = t("page_title");
  const description = t("page_description");
  return {
    title,
    description,
    alternates: localeAlternates({ locale, canonicalPath: "/briefings" }),
    openGraph: shared({ locale, picture: "/briefings", title, description }),
  };
}

/**
 * /briefings: the week's da'wah material (owner 2026-12-26: faster, simpler themes, and a khutbah
 * and kultum to start with).
 *
 *   1. the picks of the week: a khutbah, a kultum and a short story;
 *   2. every theme of the newest edition, by its khutbah's title, with a link to each part;
 *   3. the Fiqh and Tafsir articles by title;
 *   4. the themes not covered this week, with their last date.
 *
 * No counts of posts here: they are on /radar. The two queries behind the lists read no text; the
 * texts come from memory (lib/briefing-hub.ts).
 */
export default async function BriefingsPage({ params }: PageProps<"/[locale]/briefings">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, tScripts, { edition, latest }, special] = await Promise.all([
    getTranslations("Briefing"),
    getTranslations("KhutbahKultum"),
    getThemeBriefings(),
    getSpecialBriefings(),
  ]);
  const hub = await getBriefingHub([...edition.values()], special);

  const occasions = special.filter((b) => b.themeGroup !== FIQH_GROUP && b.themeGroup !== TAFSIR_GROUP);
  const others = BRIEFING_GROUPS.filter((theme) => !edition.has(theme));
  const day = (d: Date, options: Intl.DateTimeFormatOptions) =>
    localeAwareFormat(d, locale, { timeZone: "Asia/Jakarta", ...options });
  // The day the batch began: it can finish after midnight.
  const published = [...edition.values()].map((b) => b.generatedAt).sort((a, b) => a.getTime() - b.getTime())[0];

  return (
    <div className="relative isolate overflow-hidden bg-paper font-body text-ink">
      <ForestWash />
      <header className={`${WRAP} pb-7 pt-14 sm:pb-9 sm:pt-16`}>
        <h1 className="text-balance font-display text-[clamp(2.1rem,5vw,3.25rem)] font-semibold leading-[1.05] tracking-[-0.018em]">
          {t("page_title")}
        </h1>
        <p className="mt-3 max-w-[60ch] text-pretty text-[17px] leading-relaxed text-ink-muted">
          {published
            ? t("hub_published", {
                date: day(published, { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
              })
            : t("hub_edition_empty", { days: BRIEFING_LISTED_DAYS })}
        </p>
      </header>

      <WatchedRoomsNudge />

      <div className={WRAP}>
        {occasions.map((b) => (
          <Link
            key={b.slug}
            href={`/briefings/${b.slug}`}
            className="group mb-6 flex flex-wrap items-center gap-x-7 gap-y-1 rounded-2xl border border-[#e3c989] bg-[#fbf3df] px-5 py-5 sm:px-8"
          >
            <span className="text-[15px] font-semibold text-[#7a5510]">{t("hub_special")}</span>
            <span lang="id" className="min-w-0 flex-1 basis-64 font-display text-[1.35rem] font-semibold leading-tight">
              {b.name}
              {b.gregorianDate && !Number.isNaN(Date.parse(b.gregorianDate)) && (
                <span className="ml-3 font-body text-[15px] font-normal text-ink-muted">
                  {day(new Date(b.gregorianDate), { day: "numeric", month: "long", year: "numeric" })}
                </span>
              )}
            </span>
            <span className="inline-flex min-h-11 items-center text-[15px] font-semibold text-[#7a5510] group-hover:underline group-hover:underline-offset-4">
              {t("hub_open")}
            </span>
          </Link>
        ))}

        <WeekPicks t={t} hub={hub} />

        {hub.themes.length > 0 && (
          <section data-zone="themes" className="py-6 sm:py-9">
            <HubHeading title={t("hub_themes", { count: hub.themes.length })} />
            <ul className="border-b border-hairline">
              {hub.themes.map((theme) => (
                <li
                  key={theme.themeGroup}
                  className="grid items-center gap-x-8 gap-y-3 border-t border-hairline py-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,40rem)]"
                >
                  <Link href={theme.href} lang="id" className="group">
                    <span className="block text-[15px] text-ink-muted">{theme.themeGroup}</span>
                    <span className="block text-balance font-display text-[clamp(1.25rem,2.1vw,1.5rem)] font-semibold leading-tight tracking-[-0.01em] transition group-hover:text-forest">
                      {theme.title ?? t("hub_card_cta")}
                    </span>
                  </Link>
                  <PartLinks t={t} theme={theme} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {(hub.fiqh || hub.tafsir) && (
          <section className="grid gap-x-12 gap-y-8 py-6 sm:py-9 md:grid-cols-2">
            {hub.fiqh && <Track title={t("hub_fiqh")} track={hub.fiqh} />}
            {hub.tafsir && <Track title={t("hub_tafsir")} track={hub.tafsir} />}
          </section>
        )}
      </div>

      <section className="mt-6 bg-paper-deep py-9 sm:py-12">
        <div className={WRAP}>
          {others.length > 0 && (
            <div className="mb-8">
              <HubHeading title={t("hub_other_themes_title")} />
              <p className="-mt-2 text-ink-muted">{t("hub_other_themes_body")}</p>
              <ul className="mt-3 flex flex-wrap gap-x-7">
                {others.map((theme) => {
                  const last = latest.get(theme);
                  return (
                    <li key={theme}>
                      <Link
                        href={last ? `/briefings/${briefingSlug(last.generatedAt, theme)}` : `/groups/${slugifyGroup(theme)}`}
                        prefetch={false}
                        className="inline-flex min-h-11 items-center gap-2 transition hover:text-forest"
                      >
                        <span lang="id">{theme}</span>
                        {last && (
                          <span className="text-sm text-ink-muted">
                            {day(last.generatedAt, { day: "numeric", month: "short" })}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <p className="max-w-[70ch] text-pretty text-ink-muted">
            {t("hub_how")}{" "}
            <Link href="/radar" className="font-semibold text-forest underline underline-offset-4 hover:text-forest-hover">
              {t("hub_how_link")}
            </Link>
          </p>
          <p className="mt-3 max-w-[70ch] text-pretty text-sm text-ink-muted">{tScripts("disclaimer")}</p>
        </div>
      </section>
    </div>
  );
}

/** One link per part of a theme's briefing: two rows of equal width (owner 2026-12-26), and on a phone,
 *  where five do not fit beside each other, one block three wide. */
function PartLinks({ t, theme }: { t: Awaited<ReturnType<typeof getTranslations<"Briefing">>>; theme: HubTheme }) {
  const half = Math.ceil(theme.parts.length / 2);
  return (
    <div
      role="group"
      aria-label={t("hub_parts_label", { theme: theme.themeGroup })}
      className="grid grid-cols-3 gap-1.5 sm:grid-cols-1"
    >
      {[theme.parts.slice(0, half), theme.parts.slice(half)].map((row, i) => (
        <div key={i} className="contents sm:grid sm:auto-cols-fr sm:grid-flow-col sm:gap-1.5">
          {row.map(({ part, href }) => (
            <Link
              key={part}
              href={href}
              prefetch={false}
              className="flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-forest-tint px-1 text-[13px] font-medium text-forest-hover transition hover:bg-forest hover:text-paper lg:text-sm"
            >
              {part === "home" || part === "genz" ? (
                <>
                  <span className="sm:hidden">{t(`hub_part_${part}_short`)}</span>
                  <span className="hidden sm:inline">{t(`hub_part_${part}`)}</span>
                </>
              ) : (
                t(`hub_part_${part}`)
              )}
            </Link>
          ))}
        </div>
      ))}
    </div>
  );
}

/** The week's Fiqh or Tafsir articles, by title. */
function Track({ title, track }: { title: string; track: HubTrack }) {
  return (
    <div>
      <h2 className="mb-2.5 font-display text-[1.4rem] font-semibold tracking-[-0.01em]">
        <Link href={track.href} className="transition hover:text-forest">
          {title}
        </Link>
      </h2>
      <ul lang="id" className="border-b border-hairline">
        {track.articles.map((a) => (
          <li key={a.href} className="border-t border-hairline">
            <Link href={a.href} prefetch={false} className="flex min-h-12 items-center py-2.5 leading-snug transition hover:text-forest">
              {a.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
