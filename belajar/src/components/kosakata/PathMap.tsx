"use client";

import clsx from "clsx";
import { Check, ChevronDown, Lock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { coverageLine } from "@/components/kosakata/coverage-line";
import { MixedText } from "@/components/library/MixedText";
import { useKosakataProgress } from "@/hooks/useKosakataProgress";
import { Link } from "@/i18n/navigation";
import { percent } from "@/lib/kosakata-core";
import { batchId, batchOrder, cardAt, coveredPercent, goOnKey, isOpen, nextBatch, NO_PROGRESS, parseBatchId } from "@/lib/kosakata-path-core";
import type { MapLevel } from "@/lib/kosakata-path-data";
import { kosakataBatchHref, kosakataLevelTestHref } from "@/lib/routes";

/**
 * The map of the learning path (operator 2026-11-03): each level's batches, what is open, and how much
 * of the Qur'an's words the learner's passed batches cover. The band is to scale: a level's width is
 * the share of the Qur'an's words it adds, so it shows at a glance why the first levels come first.
 * Only the level the learner is in shows its batches open; a level of 100 batches would bury the rest.
 */
export function PathMap({ levels, partCount, attachedShare, totalTokens, passPercent }: { levels: MapLevel[]; partCount: number; attachedShare: number; totalTokens: number; passPercent: number }) {
  const t = useTranslations("KosakataPath");
  const locale = useLocale();
  const nf = new Intl.NumberFormat(locale);
  const pct = (x: number) => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(x);
  const { progress, clear } = useKosakataProgress();
  const [armed, setArmed] = useState(false);
  const p = progress ?? NO_PROGRESS;
  const order = batchOrder(levels);
  const next = nextBatch(p, order);
  const nextLevel = next ? parseBatchId(next).level : null;
  const covered = coveredPercent(p, levels, totalTokens);
  const line = coverageLine(p.passed, levels);
  const words = levels.filter((l) => l.n > 0);
  const first = words[0];
  const allPassed = (l: MapLevel) => Array.from({ length: l.batches }, (_, i) => batchId(l.n, i + 1)).every((id) => id in p.passed);

  return (
    <>
      <div className="mt-6">
        <div
          role="img"
          aria-label={t("band_label", { levels: words.map((l) => t("band_level", { n: l.n, pct: pct(percent(l.cum ?? 0)) })).join(", ") })}
          data-path-band=""
          className="tabung flex h-10"
        >
          {words.map((l, i) => {
            const before = i === 0 ? 0 : (words[i - 1].cum ?? 0);
            return (
              <span
                key={l.n}
                style={{ width: `${((l.cum ?? 0) - before) / 100}%` }}
                data-full={allPassed(l) ? "" : undefined}
                className="flex min-w-0 items-center justify-center overflow-hidden text-sm text-ink"
              >
                L{l.n}
              </span>
            );
          })}
        </div>
        <p className="mt-3 text-base text-ink-muted" data-path-covered={Math.round(covered)}>
          {line.kind === "none"
            ? t("cov_none", { pct: pct(percent(first.cum ?? 0)) })
            : line.kind === "first"
              ? t("cov_first", { pct: pct(percent(first.cum ?? 0)) })
              : line.kind === "level"
                ? t("cov_level", { n: line.n, pct: pct(covered) })
                : line.kind === "levels"
                  ? t("cov_levels", { from: line.from, to: line.to, pct: pct(covered) })
                  : t("cov", { pct: pct(covered) })}
        </p>
      </div>

      <div className="mt-5">
        {next ? (
          <Link href={kosakataBatchHref(parseBatchId(next).level, parseBatchId(next).batch)} data-path-continue={next} className="btn-primary">
            {t(goOnKey(p, next), { ...parseBatchId(next), n: cardAt(p, next) + 1 })}
          </Link>
        ) : (
          <p className="text-lg text-forest">{t("all_done")}</p>
        )}
      </div>

      <div className="mt-8 divide-y divide-hairline">
        {levels.map((l) => (
          <details key={l.n} open={l.n === (nextLevel ?? 0)} data-path-level={l.n}>
            <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-4 [&::-webkit-details-marker]:hidden">
              <span className="font-display text-xl text-ink">
                {l.n === 0 ? t("level0_title") : t("level_title", { n: l.n, from: l.from ?? 0, to: l.to ?? 0 })}
              </span>
              <ChevronDown aria-hidden className="chev row-span-2 size-5 transition-transform" />
              <span className="mt-0.5 text-base text-ink-muted">
                {l.n === 0
                  ? t("level0_sub", { parts: partCount, batches: l.batches, pct: pct(percent(attachedShare)) })
                  : t("level_sub", { batches: l.batches, pct: pct(percent(l.cum ?? 0)) })}
              </span>
            </summary>
            <ul className="mt-1 grid grid-cols-[repeat(auto-fill,minmax(3.25rem,1fr))] gap-2">
              {Array.from({ length: l.batches }, (_, i) => {
                const id = batchId(l.n, i + 1);
                const passed = id in p.passed;
                const open = isOpen(p, order, id);
                const state = passed ? "passed" : open ? "open" : "locked";
                const label = `${t("batch", { n: i + 1 })}, ${t(state)}`;
                return (
                  <li key={id}>
                    {open ? (
                      <Link
                        href={kosakataBatchHref(l.n, i + 1)}
                        aria-label={label}
                        data-path-tile={id}
                        data-state={state}
                        className={clsx(
                          "flex min-h-14 flex-col items-center justify-center rounded-2xl tabular-nums",
                          passed ? "tile text-ink" : "glass font-semibold",
                        )}
                      >
                        {nf.format(i + 1)}
                        {passed ? <Check aria-hidden className="size-4 text-good" strokeWidth={3} /> : null}
                      </Link>
                    ) : (
                      <span
                        role="img"
                        aria-label={label}
                        data-path-tile={id}
                        data-state={state}
                        className="flex min-h-14 flex-col items-center justify-center text-ink-soft tabular-nums"
                      >
                        {nf.format(i + 1)}
                        <Lock aria-hidden className="size-3.5" />
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="mt-3 mb-6">
              <Link href={kosakataLevelTestHref(l.n)} data-path-level-test={l.n} className="link-text inline-flex min-h-12 items-center text-base">
                {t("level_test")}
              </Link>
              <p className="text-sm text-ink-soft">{t("level_test_sub", { n: l.questions, pct: passPercent })}</p>
            </div>
          </details>
        ))}
      </div>

      <div className="mt-8 max-w-prose space-y-2 text-sm text-ink-soft">
        <p>
          <MixedText text={t("progress_note")} />
        </p>
        <p>
          <MixedText text={t("counts_note")} />
        </p>
        {Object.keys({ ...p.passed, ...p.seen }).length > 0 ? (
          <button
            type="button"
            data-path-reset=""
            className="link-text min-h-12 cursor-pointer text-base text-ink"
            onClick={() => {
              if (!armed) {
                setArmed(true);
                return;
              }
              setArmed(false);
              clear();
            }}
          >
            {t(armed ? "reset_sure" : "reset")}
          </button>
        ) : null}
      </div>
    </>
  );
}
