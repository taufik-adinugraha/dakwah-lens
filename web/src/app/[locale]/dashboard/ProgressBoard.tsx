"use client";

import { ArrowRight, Check } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useSyncExternalStore, type ReactNode } from "react";

import { ATLAS_URL } from "@/lib/atlas";
import { atlasVisits, ayahsDone, FIRST_LEVEL, PROGRESS_KEYS, wordProgress } from "@/lib/progress";

/** The surah whose lessons are open to everyone. */
const SURAH = { slug: "al-fatihah", name: "Al-Fatihah", ayahs: 7 };
/** The latest places shown by name. */
const PLACES_SHOWN = 6;

function subscribe(changed: () => void) {
  window.addEventListener("storage", changed);
  // Back from Belajar or the atlas in the same tab: the page may come out of the browser's memory.
  window.addEventListener("pageshow", changed);
  return () => {
    window.removeEventListener("storage", changed);
    window.removeEventListener("pageshow", changed);
  };
}

/** One localStorage value: undefined on the server and in the first render, when it isn't known yet. */
function useStored(key: string): string | null | undefined {
  return useSyncExternalStore<string | null | undefined>(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key);
      } catch {
        return null; // blocked storage
      }
    },
    () => undefined,
  );
}

const CARD = "rounded-2xl border border-hairline bg-white p-5 sm:p-7";
const BUTTON =
  "group inline-flex min-h-11 items-center gap-2 rounded-3xl py-2 leading-snug bg-forest px-5 text-[15px] font-semibold text-paper transition hover:bg-forest-hover";

/** Belajar and the atlas are apps of their own on this address: plain links, a full page load. */
function Go({ href, className = BUTTON, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <a href={href} className={className}>
      {children}
      <ArrowRight aria-hidden className="h-4 w-4 shrink-0 transition group-hover:translate-x-0.5" />
    </a>
  );
}

export function ProgressBoard() {
  const t = useTranslations("Progress");
  const locale = useLocale();
  const nf = new Intl.NumberFormat(locale);
  const pct = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });

  const rawWords = useStored(PROGRESS_KEYS.words);
  const rawLessons = useStored(PROGRESS_KEYS.lessons);
  const rawAtlas = useStored(PROGRESS_KEYS.atlas);
  const known = rawWords !== undefined;

  const words = useMemo(() => wordProgress(rawWords ?? null), [rawWords]);
  const ayahs = useMemo(() => ayahsDone(rawLessons ?? null, SURAH.slug, SURAH.ayahs), [rawLessons]);
  const places = useMemo(() => atlasVisits(rawAtlas ?? null), [rawAtlas]);
  const nextAyah = Array.from({ length: SURAH.ayahs }, (_, i) => i + 1).find((n) => !ayahs.includes(n));

  // The learning path exists in Indonesian only: its English address answers 404.
  const path = "/belajar/id/kosakata/bertahap";

  return (
    <div className="mt-8" aria-busy={!known}>
      <section className="rounded-2xl bg-forest p-5 text-paper sm:p-8">
        <h2 className="font-display text-xl font-semibold">{t("words_title")}</h2>
        <div className="mt-4 grid gap-x-12 gap-y-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:items-center">
          <div>
            <p className="font-display text-[clamp(3rem,9vw,4.75rem)] font-semibold leading-none tracking-[-0.02em] tabular-nums">
              {known ? nf.format(words.words) : "–"}
              <span className="ml-2 text-[0.36em] font-medium tracking-normal">{t("words_unit")}</span>
            </p>
            <p className="mt-3 max-w-sm text-pretty leading-relaxed text-[#cfe6d8]">
              {words.words > 0
                ? t("words_covered", { pct: pct.format(words.covered) })
                : t("words_start", { words: nf.format(FIRST_LEVEL.words), pct: pct.format(FIRST_LEVEL.covered) })}
            </p>
          </div>
          <ul className="space-y-3">
            {words.levels.map((l) => (
              <li key={l.n}>
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{t("level", { n: l.n })}</span>
                  <span className="tabular-nums text-[#cfe6d8]">
                    {t("level_words", { done: nf.format(l.words), total: nf.format(l.total) })}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full rounded-full bg-[#ecc878]" style={{ width: `${(l.words * 100) / l.total}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-7">
          {words.next ? (
            <Go
              href={`${path}/${words.next.level}/${words.next.batch}`}
              className="group inline-flex min-h-11 items-center gap-2 rounded-3xl py-2 leading-snug bg-paper px-5 text-[15px] font-semibold text-forest transition hover:bg-white"
            >
              {words.started ? t("words_continue", words.next) : t("words_begin")}
            </Go>
          ) : (
            <p className="font-semibold text-[#ecc878]">{t("words_done")}</p>
          )}
        </div>
      </section>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section className={`${CARD} flex flex-col`}>
          <h2 className="font-display text-xl font-semibold">{t("lessons_title", { surah: SURAH.name })}</h2>
          <p className="mt-1 text-ink-muted">
            {t("lessons_count", { done: known ? ayahs.length : 0, total: SURAH.ayahs })}
          </p>
          <ol className="mb-6 mt-4 flex flex-wrap gap-2">
            {Array.from({ length: SURAH.ayahs }, (_, i) => i + 1).map((n) => {
              const done = ayahs.includes(n);
              return (
                <li key={n}>
                  <a
                    href={`/belajar/${locale}/quran/${SURAH.slug}/${n}`}
                    aria-label={t(done ? "ayah_done" : "ayah_open", { n })}
                    className={`grid h-11 w-11 place-items-center rounded-full text-[15px] font-semibold tabular-nums transition ${
                      done ? "bg-forest text-paper hover:bg-forest-hover" : "border border-hairline bg-paper hover:border-forest hover:text-forest"
                    }`}
                  >
                    {done ? <Check aria-hidden className="h-[18px] w-[18px]" /> : n}
                  </a>
                </li>
              );
            })}
          </ol>
          <div className="mt-auto">
            <Go href={`/belajar/${locale}/quran/${SURAH.slug}${nextAyah ? `/${nextAyah}` : ""}`}>
              {nextAyah ? t("lessons_next", { n: nextAyah }) : t("lessons_again")}
            </Go>
          </div>
        </section>

        <section className={`${CARD} flex flex-col`}>
          <h2 className="font-display text-xl font-semibold">{t("atlas_title")}</h2>
          <p className="mt-1 text-ink-muted">
            {places.length > 0 ? t("atlas_count", { count: places.length }) : t("atlas_empty")}
          </p>
          {places.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {places.slice(0, PLACES_SHOWN).map((p) => (
                <li key={p.at}>
                  <a
                    href={`${ATLAS_URL}#${p.at}`}
                    className="inline-flex min-h-9 items-center rounded-full border border-hairline bg-paper px-3.5 text-sm transition hover:border-forest hover:text-forest"
                  >
                    {p.name}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto pt-6">
            <Go href={ATLAS_URL}>{t("atlas_open")}</Go>
          </div>
        </section>
      </div>
    </div>
  );
}
