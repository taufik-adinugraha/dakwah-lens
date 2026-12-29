"use client";

import { ArrowRight, Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";
import type { BriefingLink } from "@/lib/briefing-data";
import { openedBriefings } from "@/lib/briefing-record";
import { useBriefingRecord } from "@/lib/use-stored";

/** Older briefings shown by name. */
const EARLIER = 4;

const MORE = "group inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-forest hover:text-forest-hover";

/** This week's briefings, a tick on the ones opened in this browser, and the latest older ones. */
export function BriefingProgress({ week }: { week: BriefingLink[] }) {
  const t = useTranslations("Progress");
  const locale = useLocale();
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const rec = useBriefingRecord();

  const opened = week.filter((b) => rec[b.slug]).length;
  const now = new Set(week.map((b) => b.slug));
  const earlier = openedBriefings(rec)
    .filter((b) => !now.has(b.slug))
    .slice(0, EARLIER);

  return (
    <section
      aria-labelledby="briefing-title"
      className="mt-5 rounded-2xl border border-hairline bg-white p-5 sm:p-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
        <div>
          <h2 id="briefing-title" className="font-display text-xl font-semibold">
            {t("briefing_title")}
          </h2>
          <p className="mt-1 max-w-xl text-pretty text-ink-muted">
            {opened > 0 ? t("briefing_count", { count: opened, total: week.length }) : t("briefing_empty")}
          </p>
        </div>
        <div className="flex flex-wrap gap-x-6">
          <Link href="/khutbah-kultum" className={MORE}>
            {t("briefing_khutbah")}
          </Link>
          <Link href="/briefings" className={MORE}>
            {t("briefing_all")}
            <ArrowRight aria-hidden className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
      </div>

      {week.length > 0 && (
        <ul className="mt-5 grid gap-x-10 border-t border-hairline sm:grid-cols-2">
          {week.map((b) => {
            const mine = rec[b.slug];
            return (
              <li key={b.slug} className="border-b border-hairline">
                <Link
                  href={`/briefings/${b.slug}`}
                  prefetch={false}
                  className="group flex min-h-12 items-center gap-3 py-2"
                >
                  <span
                    aria-hidden
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                      mine ? "bg-forest text-paper" : "border border-ink-faint/50 group-hover:border-forest"
                    }`}
                  >
                    {mine && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span lang="id" className="min-w-0 flex-1 font-medium leading-snug group-hover:text-forest">
                    {b.name}
                  </span>
                  {mine && (
                    <span className="shrink-0 text-sm text-ink-faint">
                      {mine.parts.length > 0 ? t("briefing_parts", { count: mine.parts.length }) : t("briefing_opened")}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {earlier.length > 0 && (
        <>
          <h3 className="mb-3 mt-6 font-semibold">{t("briefing_before")}</h3>
          <ul className="flex flex-wrap gap-2">
            {earlier.map((b) => (
              <li key={b.slug}>
                <Link
                  href={`/briefings/${b.slug}`}
                  prefetch={false}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-hairline bg-paper px-3.5 py-1 text-sm transition hover:border-forest hover:text-forest"
                >
                  <span lang="id">{b.name}</span>
                  <span className="shrink-0 text-ink-faint">{day.format(new Date(b.slug.slice(0, 10)))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
