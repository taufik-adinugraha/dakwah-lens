import { getTranslations } from "next-intl/server";
import {
  ArrowRight,
  Banknote,
  Boxes,
  BookOpenCheck,
  BookOpenText,
  CalendarHeart,
  Clock,
  Cpu,
  Flag,
  Globe2,
  GraduationCap,
  HandHeart,
  Heart,
  HeartPulse,
  Landmark,
  LandPlot,
  Leaf,
  Minus,
  Scale,
  Smartphone,
  TrendingDown,
  TrendingUp,
  Users2,
  Wheat,
} from "lucide-react";

import { Link } from "@/i18n/navigation";
import { localeAwareFormat } from "@/lib/date-id";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import {
  briefingSlug,
  themesByVolume,
  type GroupVolume,
  type LatestBriefing,
  type ThemeBriefing,
} from "@/lib/briefing-data";
import { BRIEFING_LISTED_DAYS } from "@/lib/briefing-listing";

/**
 * Per-group visual tone — tailwind classes for the card bg gradient,
 * the icon chip background, and the icon glyph. One-stop styling so a
 * group always reads the same color across the app. Each tone is
 * deliberately distinct enough to survive at thumbnail size; saturation
 * sits at the 50/100 band so cards stay readable, not loud.
 *
 * Icon picks: each glyph should evoke the bucket's tema (Scale for
 * justice, Heart for family/social, Mosque for ibadah, Globe2 for
 * geopolitik, etc.) — abstract enough that an unfamiliar reader can
 * still pattern-match the row.
 */
const GROUP_THEME: Record<
  string,
  { tone: string; iconBg: string; iconText: string; Icon: typeof Scale }
> = {
  "Hukum & Keadilan": {
    tone: "from-rose-50/80 to-white border-rose-200 hover:border-rose-500",
    iconBg: "bg-rose-100",
    iconText: "text-rose-700",
    Icon: Scale,
  },
  "Sosial & Keluarga": {
    tone: "from-pink-50/80 to-white border-pink-200 hover:border-pink-500",
    iconBg: "bg-pink-100",
    iconText: "text-pink-700",
    Icon: Users2,
  },
  "Ekonomi & Bisnis": {
    tone: "from-amber-50/80 to-white border-amber-200 hover:border-amber-500",
    iconBg: "bg-amber-100",
    iconText: "text-amber-700",
    Icon: Banknote,
  },
  "Aqidah & Ibadah": {
    tone:
      "from-emerald-50/80 to-white border-emerald-200 hover:border-emerald-500",
    iconBg: "bg-emerald-100",
    iconText: "text-emerald-700",
    Icon: Landmark, // mosque-ish silhouette; lucide doesn't ship a mosque glyph
  },
  "Kesehatan & Kehidupan": {
    tone: "from-teal-50/80 to-white border-teal-200 hover:border-teal-500",
    iconBg: "bg-teal-100",
    iconText: "text-teal-700",
    Icon: HeartPulse,
  },
  "Pendidikan & SDM": {
    tone: "from-sky-50/80 to-white border-sky-200 hover:border-sky-500",
    iconBg: "bg-sky-100",
    iconText: "text-sky-700",
    Icon: GraduationCap,
  },
  "Lingkungan & Bencana": {
    tone: "from-lime-50/80 to-white border-lime-200 hover:border-lime-500",
    iconBg: "bg-lime-100",
    iconText: "text-lime-700",
    Icon: Leaf,
  },
  "Pemerintahan & Kebijakan": {
    tone:
      "from-indigo-50/80 to-white border-indigo-200 hover:border-indigo-500",
    iconBg: "bg-indigo-100",
    iconText: "text-indigo-700",
    Icon: LandPlot,
  },
  "Patologi Sosial Digital": {
    tone:
      "from-orange-50/80 to-white border-orange-200 hover:border-orange-500",
    iconBg: "bg-orange-100",
    iconText: "text-orange-700",
    Icon: Smartphone,
  },
  "Teknologi & AI": {
    tone:
      "from-violet-50/80 to-white border-violet-200 hover:border-violet-500",
    iconBg: "bg-violet-100",
    iconText: "text-violet-700",
    Icon: Cpu,
  },
  "Pekerja & Pertanian Rakyat": {
    tone:
      "from-yellow-50/80 to-white border-yellow-200 hover:border-yellow-500",
    iconBg: "bg-yellow-100",
    iconText: "text-yellow-700",
    Icon: Wheat,
  },
  "Konflik & Geopolitik": {
    tone: "from-red-50/80 to-white border-red-200 hover:border-red-500",
    iconBg: "bg-red-100",
    iconText: "text-red-700",
    Icon: Globe2,
  },
  "Inspirasi & Kisah Pribadi": {
    tone:
      "from-fuchsia-50/80 to-white border-fuchsia-200 hover:border-fuchsia-500",
    iconBg: "bg-fuchsia-100",
    iconText: "text-fuchsia-700",
    Icon: Heart,
  },
  "Toleransi & Lintas-Iman": {
    tone: "from-cyan-50/80 to-white border-cyan-200 hover:border-cyan-500",
    iconBg: "bg-cyan-100",
    iconText: "text-cyan-700",
    Icon: HandHeart,
  },
  Lainnya: {
    tone: "from-slate-50/80 to-white border-slate-200 hover:border-slate-500",
    iconBg: "bg-slate-100",
    iconText: "text-slate-600",
    Icon: Boxes,
  },
};

const DEFAULT_THEME = GROUP_THEME["Lainnya"];

// Cards whose briefing is older than this many days adopt a neutral
// grey tone so readers see at a glance that the content is stale. Set
// by user request 2026-06-07 — operators ship a fresh briefing on
// Sunday, so anything past ~5 days has missed at least one weekly
// cycle and should look "needs refresh" rather than "this week's read".
const STALE_DAYS = 5;

/**
 * The /briefings hub's focal element: the newest weekly edition as colorful
 * cards sorted by 7d post volume, then every monitored theme without a
 * briefing in that edition as one line of numbers.
 *
 * Card content: per-group color tone + glyph, group label, 7d post
 * count, and a trend chip showing +/- vs the prior 7d window. A line has
 * the same numbers plus the date of the theme's last briefing, linked by
 * its dated address, which keeps opening after the listing window. Cards
 * and that link go to the briefing; only the theme name on a line goes to
 * /groups/[slug], the room with the theme's topics and posts. While the
 * newest edition holds all 14 themes there are no lines.
 *
 * Redesign log:
 *   2026-12-26 — five briefings a week from 31 December: cards for the
 *     newest edition only, the other themes as number lines.
 *   2026-06-08 — uniform compact grid sorted by volume, replaced 5-card
 *     preview text layout.
 *   2026-06-06 — per-group tones + glyphs + 7d-delta chip; every card
 *     now points at the briefing route (no more statistic-page detour).
 */
export async function BriefingsGrid({
  edition,
  latest,
  volumes,
  occasion,
  fiqh,
  tafsir,
  national,
  locale,
}: {
  /** The newest weekly edition, by theme (getThemeBriefings). */
  edition: Map<string, ThemeBriefing>;
  /** Every theme's last briefing, whatever its age. */
  latest: Map<string, ThemeBriefing>;
  volumes: Map<string, GroupVolume>;
  /** Latest 15th-track Islamic-calendar occasion briefing
   *  (theme_group = 'Acara Kalender Islam'). When non-null, rendered
   *  in the "Edisi Khusus" row above the theme grid with the
   *  yellow gold-tone palette. NULL when no (fresh) occasion briefing
   *  exists — the card simply doesn't render. */
  occasion: LatestBriefing | null;
  /** Latest 16th-track fiqh briefing (theme_group = 'Fiqh Pekan Ini'
   *  — top-4 fiqh issues of the week as 4 articles). Rendered next to
   *  the occasion card in the "Edisi Khusus" row, emerald-toned. NULL
   *  until the first edition is saved. */
  fiqh: LatestBriefing | null;
  /** Latest 17th-track tafsir briefing (theme_group = 'Tafsir Pekan
   *  Ini' — 4 news-anchored tadabbur articles over a picked anchor
   *  ayat each). Rendered next to the fiqh card in the "Edisi Khusus"
   *  row, sky-toned. NULL until the first edition is saved. */
  tafsir: LatestBriefing | null;
  /** Latest 18th-track national/civic-occasion briefing (theme_group
   *  = 'Acara Nasional' — Kemerdekaan RI, Hari Pahlawan, Hari
   *  Kesaktian Pancasila, etc. Produces the full weekly deliverable
   *  set, same as Islamic-calendar occasions). Rendered next to the
   *  tafsir card in the "Edisi Khusus" row, red/rose "merah-putih"
   *  toned. NULL until the first edition is saved. */
  national: LatestBriefing | null;
  locale: string;
}) {
  const t = await getTranslations("Briefing");
  const nf = new Intl.NumberFormat(locale);
  // Server component, one evaluation per request — the react-hooks
  // purity rule flags Date.now() as impure (correct for client
  // components, overly strict here). The request-time `now` is
  // exactly what we want to compute briefing age against.
  // eslint-disable-next-line react-hooks/purity
  const nowMs = Date.now();

  const themes = themesByVolume(volumes);
  const editionThemes = themes.filter((theme) => edition.has(theme));
  const otherThemes = themes.filter((theme) => !edition.has(theme));

  const fullDate = (d: Date) =>
    localeAwareFormat(d, locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    });
  // The day the batch began: it can finish after midnight.
  const editionStart = [...edition.values()].reduce<Date | null>(
    (first, b) => (first && first <= b.generatedAt ? first : b.generatedAt),
    null,
  );

  return (
    <section className="pb-10 sm:pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-forest-tint px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-forest">
              {otherThemes.length > 0 && editionStart
                ? t("hub_edition_label", { date: fullDate(editionStart) })
                : t("hub_briefings_eyebrow")}
            </span>
            <h2 className="mt-2 text-balance text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {t("hub_briefings_title")}
            </h2>
            <p className="mt-2 max-w-2xl text-pretty text-sm leading-relaxed text-ink-muted sm:text-base">
              {t("hub_briefings_body")}
            </p>
          </div>
        </div>

        <p className="mb-5 max-w-3xl rounded-2xl border border-hairline bg-paper-deep/60 px-4 py-2.5 text-xs leading-relaxed text-ink-muted">
          {t("hub_top_n_note")}
        </p>

        {/* ── Edisi Khusus — the four non-weekly tracks (Acara
            Kalender Islam + Fiqh Pekan Ini + Tafsir Pekan Ini + Acara
            Nasional), lightly separated from the news themes below.
            The whole row disappears when no card exists. */}
        {(occasion || fiqh || tafsir || national) && (
          <div className="mb-8">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-faint">
              Edisi Khusus
            </p>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {occasion && (() => {
                // 15th-track Islamic-calendar occasion card. Yellow /
                // gold tone signals "event-driven, not weekly news
                // theme". Headline pulled from headlineStats (manual
                // save writes occasion_name there); falls back to
                // theme_group label.
                const stats = occasion.headlineStats as Record<string, unknown>;
                const occasionName =
                  (typeof stats.occasion_name === "string"
                    ? stats.occasion_name
                    : null) ||
                  occasion.themeGroup ||
                  "Acara Kalender Islam";
                const hijriDate =
                  typeof stats.hijri_date === "string"
                    ? stats.hijri_date
                    : null;
                const gregorianDate =
                  typeof stats.gregorian_date === "string"
                    ? stats.gregorian_date
                    : null;
                const occasionHref = `/briefings/${briefingSlug(
                  occasion.generatedAt,
                  occasion.themeGroup,
                  occasion.occasionSlug,
                )}`;
                const ageDays = Math.max(
                  0,
                  Math.floor(
                    (nowMs - occasion.generatedAt.getTime()) / 86_400_000,
                  ),
                );
                return (
                  <li key={`__occasion-${occasion.occasionSlug ?? "latest"}`}>
                    <Link
                      href={occasionHref}
                      className="group relative flex h-full flex-col rounded-xl border bg-gradient-to-br p-4 transition hover:-translate-y-0.5 hover:shadow-sm from-yellow-50/90 to-white border-yellow-300 hover:border-yellow-500"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-yellow-100 text-yellow-700">
                          <CalendarHeart className="h-4 w-4" />
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-yellow-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-yellow-800"
                            title="Acara kalender Hijriah"
                          >
                            Acara
                          </span>
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-paper-deep px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-ink-muted"
                            title={t("hub_card_age_tooltip", { n: ageDays })}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            {ageDays}d
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-ink">
                        {occasionName}
                      </h3>
                      {(hijriDate || gregorianDate) && (
                        <div className="mt-2 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                          {hijriDate}
                          {hijriDate && gregorianDate && (
                            <span className="text-ink-faint"> · </span>
                          )}
                          {gregorianDate}
                        </div>
                      )}
                      <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-yellow-800 transition group-hover:gap-1.5">
                        Baca briefing acara
                        <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  </li>
                );
              })()}
              {fiqh && (() => {
                // 16th-track fiqh card — emerald tone (scholarly green,
                // distinct from the occasion yellow). Subtitle lists the
                // week's 4 issues from headlineStats.fiqh_issues (the
                // manual save writes the issue titles there).
                const stats = fiqh.headlineStats as Record<string, unknown>;
                const issues = Array.isArray(stats.fiqh_issues)
                  ? (stats.fiqh_issues as unknown[]).filter(
                      (x): x is string => typeof x === "string",
                    )
                  : [];
                const fiqhHref = `/briefings/${briefingSlug(
                  fiqh.generatedAt,
                  fiqh.themeGroup,
                )}`;
                const ageDays = Math.max(
                  0,
                  Math.floor(
                    (nowMs - fiqh.generatedAt.getTime()) / 86_400_000,
                  ),
                );
                return (
                  <li key="__fiqh-latest">
                    <Link
                      href={fiqhHref}
                      className="group relative flex h-full flex-col rounded-xl border bg-gradient-to-br p-4 transition hover:-translate-y-0.5 hover:shadow-sm from-emerald-50/90 to-white border-emerald-300 hover:border-emerald-500"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                          <BookOpenCheck className="h-4 w-4" />
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-emerald-800"
                            title="4 isu fiqh terhangat pekan ini"
                          >
                            Fiqh
                          </span>
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-paper-deep px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-ink-muted"
                            title={t("hub_card_age_tooltip", { n: ageDays })}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            {ageDays}d
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-ink">
                        Fiqh Pekan Ini
                      </h3>
                      {issues.length > 0 && (
                        <div className="mt-2 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                          {issues.join(" · ")}
                        </div>
                      )}
                      <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 transition group-hover:gap-1.5">
                        Baca 4 artikel fiqh
                        <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  </li>
                );
              })()}
              {tafsir && (() => {
                // 17th-track tafsir card — sky tone (distinct from the
                // occasion yellow + fiqh emerald). Subtitle lists the
                // week's 4 themes from headlineStats.tafsir_topics (the
                // manual save writes the theme titles there).
                const stats = tafsir.headlineStats as Record<string, unknown>;
                const topics = Array.isArray(stats.tafsir_topics)
                  ? (stats.tafsir_topics as unknown[]).filter(
                      (x): x is string => typeof x === "string",
                    )
                  : [];
                const tafsirHref = `/briefings/${briefingSlug(
                  tafsir.generatedAt,
                  tafsir.themeGroup,
                )}`;
                const ageDays = Math.max(
                  0,
                  Math.floor(
                    (nowMs - tafsir.generatedAt.getTime()) / 86_400_000,
                  ),
                );
                return (
                  <li key="__tafsir-latest">
                    <Link
                      href={tafsirHref}
                      className="group relative flex h-full flex-col rounded-xl border bg-gradient-to-br p-4 transition hover:-translate-y-0.5 hover:shadow-sm from-sky-50/90 to-white border-sky-300 hover:border-sky-500"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-sky-700">
                          <BookOpenText className="h-4 w-4" />
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-sky-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-sky-800"
                            title="4 tadabbur ayat pilihan pekan ini"
                          >
                            Tafsir
                          </span>
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-paper-deep px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-ink-muted"
                            title={t("hub_card_age_tooltip", { n: ageDays })}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            {ageDays}d
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-ink">
                        Tafsir Pekan Ini
                      </h3>
                      {topics.length > 0 && (
                        <div className="mt-2 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                          {topics.join(" · ")}
                        </div>
                      )}
                      <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-sky-800 transition group-hover:gap-1.5">
                        Baca 4 tadabbur ayat
                        <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  </li>
                );
              })()}
              {national && (() => {
                // 18th-track national/civic-occasion card — red/rose
                // "merah-putih" tone (distinct from the occasion gold,
                // fiqh emerald, tafsir sky). Headline pulled from
                // headlineStats.occasion_name; falls back to
                // theme_group label. Only gregorian_date exists on
                // this track (no hijri_date), formatted readable.
                const stats = national.headlineStats as Record<string, unknown>;
                const occasionName =
                  (typeof stats.occasion_name === "string"
                    ? stats.occasion_name
                    : null) ||
                  national.themeGroup ||
                  "Acara Nasional";
                const gregorianDateRaw =
                  typeof stats.gregorian_date === "string"
                    ? stats.gregorian_date
                    : null;
                const gregorianDate = gregorianDateRaw
                  ? (() => {
                      const d = new Date(gregorianDateRaw);
                      return Number.isNaN(d.getTime())
                        ? gregorianDateRaw
                        : localeAwareFormat(d, locale, {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          });
                    })()
                  : null;
                const nationalHref = `/briefings/${briefingSlug(
                  national.generatedAt,
                  national.themeGroup,
                  national.occasionSlug,
                )}`;
                const ageDays = Math.max(
                  0,
                  Math.floor(
                    (nowMs - national.generatedAt.getTime()) / 86_400_000,
                  ),
                );
                return (
                  <li key={`__national-${national.occasionSlug ?? "latest"}`}>
                    <Link
                      href={nationalHref}
                      className="group relative flex h-full flex-col rounded-xl border bg-gradient-to-br p-4 transition hover:-translate-y-0.5 hover:shadow-sm from-red-50/90 to-white border-red-300 hover:border-red-500"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-700">
                          <Flag className="h-4 w-4" />
                        </span>
                        <div className="flex flex-wrap items-center justify-end gap-1">
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-red-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-red-800"
                            title="Acara kalender nasional"
                          >
                            Nasional
                          </span>
                          <span
                            className="inline-flex items-center gap-0.5 rounded-full bg-paper-deep px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-ink-muted"
                            title={t("hub_card_age_tooltip", { n: ageDays })}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            {ageDays}d
                          </span>
                        </div>
                      </div>
                      <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-ink">
                        {occasionName}
                      </h3>
                      {gregorianDate && (
                        <div className="mt-2 line-clamp-2 text-[11px] leading-snug text-ink-muted">
                          {gregorianDate}
                        </div>
                      )}
                      <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-red-800 transition group-hover:gap-1.5">
                        Baca briefing nasional
                        <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  </li>
                );
              })()}
            </ul>
          </div>
        )}

        {editionThemes.length === 0 && (
          <p className="rounded-xl border border-dashed border-hairline bg-paper-deep/60 px-4 py-5 text-sm text-ink-muted">
            {t("hub_edition_empty", { days: BRIEFING_LISTED_DAYS })}
          </p>
        )}

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {editionThemes.map((group) => {
            const brief = edition.get(group)!;
            const vol = volumes.get(group);
            const current = vol?.current ?? 0;
            const href = `/briefings/${briefingSlug(brief.generatedAt, group)}`;
            const ageDays = Math.max(
              0,
              Math.floor((nowMs - brief.generatedAt.getTime()) / 86_400_000),
            );
            const isStale = ageDays > STALE_DAYS;
            const theme = isStale
              ? DEFAULT_THEME
              : (GROUP_THEME[group] ?? DEFAULT_THEME);
            const Icon = theme.Icon;
            return (
              <li key={group}>
                <Link
                  href={href}
                  className={`group relative flex h-full flex-col rounded-xl border bg-gradient-to-br p-3 transition hover:-translate-y-0.5 hover:shadow-sm ${theme.tone}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${theme.iconBg} ${theme.iconText}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="flex flex-wrap items-center justify-end gap-1">
                      {/* Age badge — "3d" / "1d" / "0d". Slate when fresh,
                          amber when stale (>STALE_DAYS) so readers spot
                          weeks that missed their Sunday refresh. */}
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold tabular-nums ${
                          isStale
                            ? "bg-amber-100 text-amber-800"
                            : "bg-paper-deep text-ink-muted"
                        }`}
                        title={t("hub_card_age_tooltip", { n: ageDays })}
                      >
                        <Clock className="h-2.5 w-2.5" />
                        {ageDays}d
                      </span>
                      <TrendChip
                        volume={vol}
                        tooltip={t("hub_card_delta_tooltip")}
                        newLabel={t("hub_card_delta_new")}
                      />
                    </div>
                  </div>
                  <h3 className="mt-3 line-clamp-2 text-sm font-bold leading-snug text-ink">
                    {group}
                  </h3>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-base font-bold tabular-nums text-ink">
                      {nf.format(current)}
                    </span>
                    <span className="text-[10px] text-ink-faint">
                      {t("hub_card_volume_unit")}
                    </span>
                  </div>
                  <div
                    className={`mt-3 inline-flex items-center gap-1 text-[11px] font-semibold transition group-hover:gap-1.5 ${theme.iconText}`}
                  >
                    {t("hub_card_cta")}
                    <ArrowRight className="h-3 w-3 transition group-hover:translate-x-0.5" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>

        {/* ── The monitored themes without a briefing in this edition:
            one line of numbers each, busiest first. */}
        {otherThemes.length > 0 && (
          <div className="mt-10">
            <h3 className="font-display text-lg font-medium tracking-[-0.015em] text-ink sm:text-xl">
              {t("hub_other_themes_title")}
            </h3>
            <p className="mt-1 max-w-2xl text-pretty text-sm leading-relaxed text-ink-muted">
              {t("hub_other_themes_body")}
            </p>
            <ul className="mt-4 divide-y divide-hairline border-y border-hairline">
              {otherThemes.map((group) => {
                const vol = volumes.get(group);
                const last = latest.get(group);
                const theme = GROUP_THEME[group] ?? DEFAULT_THEME;
                const Icon = theme.Icon;
                return (
                  <li
                    key={group}
                    className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-3 sm:grid-cols-[auto_minmax(0,1fr)_13rem_17rem]"
                  >
                    <span
                      className={`row-span-3 inline-flex h-8 w-8 items-center justify-center self-start rounded-full sm:row-span-1 sm:self-center ${theme.iconBg} ${theme.iconText}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <Link
                      href={`/groups/${slugifyGroup(group)}`}
                      className="text-sm font-semibold text-ink underline-offset-4 transition hover:text-forest hover:underline"
                    >
                      {group}
                    </Link>
                    <p className="flex items-center gap-1.5">
                      <span className="text-sm font-bold tabular-nums text-ink">
                        {nf.format(vol?.current ?? 0)}
                      </span>
                      <span className="text-[11px] text-ink-faint">
                        {t("hub_card_volume_unit")}
                      </span>
                      <TrendChip
                        volume={vol}
                        tooltip={t("hub_card_delta_tooltip")}
                        newLabel={t("hub_card_delta_new")}
                      />
                    </p>
                    {last ? (
                      <Link
                        href={`/briefings/${briefingSlug(last.generatedAt, group)}`}
                        className="group inline-flex items-center gap-1 text-xs font-semibold text-forest transition hover:text-forest-hover sm:justify-self-end"
                      >
                        {t("last_briefing", { date: fullDate(last.generatedAt) })}
                        <ArrowRight className="h-3 w-3 shrink-0 transition group-hover:translate-x-0.5" />
                      </Link>
                    ) : (
                      <span className="text-xs text-ink-faint sm:justify-self-end">
                        {t("hub_card_no_briefing_yet")}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/** +N% / -N% vs the prior 7 days. "Baru" when the theme went from zero
 *  baseline to current activity (deltaPct === null with current > 0). Nothing
 *  at all when neither window has a post, so we never show a meaningless
 *  "—". */
function TrendChip({
  volume,
  tooltip,
  newLabel,
}: {
  volume: GroupVolume | undefined;
  tooltip: string;
  newLabel: string;
}) {
  if (!volume || (volume.current === 0 && volume.previous === 0)) return null;
  const { deltaPct } = volume;
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${
        deltaPct === null || deltaPct > 0
          ? "bg-forest-tint text-forest"
          : deltaPct < 0
            ? "bg-rose-100 text-rose-800"
            : "bg-paper-deep text-ink-muted"
      }`}
      title={tooltip}
    >
      {deltaPct === null ? (
        newLabel
      ) : deltaPct > 0 ? (
        <>
          <TrendingUp className="h-2.5 w-2.5" />+{deltaPct}%
        </>
      ) : deltaPct < 0 ? (
        <>
          <TrendingDown className="h-2.5 w-2.5" />
          {deltaPct}%
        </>
      ) : (
        <>
          <Minus className="h-2.5 w-2.5" />
          0%
        </>
      )}
    </span>
  );
}
