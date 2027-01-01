import type { Metadata } from "next";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHead, Sheet } from "@/components/frame/PageHead";
import { JsonLd } from "@/components/JsonLd";
import { KosakataTabs } from "@/components/kosakata/KosakataTabs";
import { ClipButton, ClipPageStatus, ClipPlayerProvider } from "@/components/library/ClipButton";
import { MixedText } from "@/components/library/MixedText";
import { Link } from "@/i18n/navigation";
import { kosakataPathListed } from "@/lib/features";
import { listSetLd } from "@/lib/jsonld";
import { kosakataIndex } from "@/lib/kosakata";
import { listAddress, MILESTONES, PAGE_SIZE, pageCount, pageOfRank, pageRows, parsePage, percent, rowVoice } from "@/lib/kosakata-core";
import { searchRows } from "@/lib/kosakata-search";
import { kosakataHref, kosakataWordHref } from "@/lib/routes";
import { NOINDEX } from "@/lib/seo";
import { alternatesFor } from "@/lib/share";

/** A query value as a list: absent, one value, or repeated. */
const all = (value: string | string[] | undefined): string[] => (value === undefined ? [] : Array.isArray(value) ? value : [value]);

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]/kosakata">): Promise<Metadata> {
  const { locale } = await params;
  const { hal, q } = await searchParams;
  const t = await getTranslations({ locale, namespace: "Kosakata" });
  const ts = await getTranslations({ locale, namespace: "Seo" });
  const total = kosakataIndex().rows.length;
  // Search engines (lib/kosakata-core.ts listAddress, docs/belajar-plan.md L42): a real page of the list
  // (`?hal=N`, or the bare address, which is the first page) is indexable and its canonical is `?hal=N`;
  // a search, and any other address that is only the first page again (`?hal=0`, `?hal=999`, a repeated
  // `hal`, the form's empty `?q=`), is `noindex` and has no canonical.
  const address = listAddress(all(hal), all(q), pageCount(total));
  if (!address) return { title: t("title"), robots: NOINDEX };
  const from = (address.page - 1) * PAGE_SIZE + 1;
  const to = Math.min(address.page * PAGE_SIZE, total);
  return {
    // One title per page of the list: the same title on 49 pages is what a crawler files as duplicates.
    // The first page names what people search for ("kata yang paling sering muncul dalam Al-Qur'an"); before
    // 2026-12-11 it was the bare heading, "Kosakata Al-Qur'an".
    title: address.page === 1 ? ts("kosakata_list_title_first", { to }) : ts("kosakata_list_title", { from, to }),
    description: ts("kosakata_list", { from, to, total }),
    alternates: alternatesFor(locale, `${kosakataHref()}?hal=${address.page}`),
  };
}

/**
 * The Qur'an vocabulary list (operator 2026-11-03: every word of the Qur'an, ranked by frequency
 * only, meanings in Indonesian and English). A page of 100 words at a time (`?hal=`) or the search
 * (`?q=`), both answered on the server from the light index, with a plain GET form: nothing of the
 * 4,832 rows reaches the browser but the ones shown. Each row plays its word (operator 2026-11-03:
 * "we should also provide the audio of each word so user can listen how it's read"); nothing is
 * fetched ahead here, because a page holds a hundred words and a press loads one small file.
 * While the learning path is listed, the bare address opens the path (src/proxy.ts), so links to this
 * list always name a page (`?hal=1`) or a search.
 */
export default async function KosakataPage({ params, searchParams }: PageProps<"/[locale]/kosakata">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Kosakata");
  const { hal, q } = await searchParams;
  const { rows, total_tokens: tokens } = kosakataIndex();
  const total = rows.length;
  const query = typeof q === "string" ? q.trim().slice(0, 60) : "";
  const page = parsePage(hal, total);
  const pages = pageCount(total);
  const found = query ? searchRows(rows, query, locale === "en" ? "en" : "id") : null;
  const shown = found ? found.rows : pageRows(rows, page);
  const nf = new Intl.NumberFormat(locale);

  return (
    <div className="[--kolom:44rem]">
      {/* A page of the list is a set of terms; a search is not a page to describe (it is noindex). */}
      {found ? null : (
        <JsonLd
          data={listSetLd(
            locale,
            t("title"),
            page,
            shown.map((r) => ({ rank: r.rank, ar: r.ar, translit: r.translit, meaning: locale === "en" ? r.en : r.id })),
          )}
        />
      )}
      <PageHead title={<MixedText text={t("title")} />}>
        {kosakataPathListed() ? <KosakataTabs current="all" /> : null}
        <p className="mt-2 max-w-prose text-pretty text-lg">
          <MixedText text={t("intro", { total })} />
        </p>
      </PageHead>

      <div className="kolom-h">
        {/* On a search the results come first: the figures would push them below the fold. */}
        {found ? null : (
          <section className="mt-8" aria-labelledby="reach">
            <h2 id="reach" className="text-base text-ink-muted">
              {t("reach_heading")}
            </h2>
            <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-5">
              {MILESTONES.map((n) => (
                <li key={n}>
                  <Link href={`${kosakataHref()}?hal=${pageOfRank(n)}#daftar`} className="group block py-1">
                    <span className="block font-display text-3xl text-good tabular-nums">{t("reach_percent", { pct: nf.format(percent(rows[n - 1].cum)) })}</span>
                    <span className="block text-sm underline decoration-1 underline-offset-4 group-hover:decoration-2">{t("reach_words", { n })}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-3 max-w-prose text-sm text-ink-soft">
              <MixedText text={t("reach_note", { tokens })} />
            </p>
          </section>
        )}

        <form role="search" action={`/belajar/${locale}/kosakata`} className="mt-8">
          <label htmlFor="kosakata-q" className="text-base">
            {t("search_label")}
          </label>
          <div className="mt-2 flex flex-wrap gap-3">
            <input
              id="kosakata-q"
              name="q"
              type="search"
              defaultValue={query}
              maxLength={60}
              placeholder={t("search_placeholder")}
              className="min-h-14 min-w-0 flex-[1_1_14rem] rounded-xl white-card px-4 text-base text-ink"
            />
            <button type="submit" className="btn-primary">
              {t("search_button")}
            </button>
          </div>
        </form>
      </div>

      <Sheet>
        <section id="daftar" className="scroll-mt-4" aria-live="polite">
          <p className="text-base text-ink-muted">
            {found
              ? found.total === 0
                ? t("search_none", { q: query })
                : found.total > found.rows.length
                  ? t("search_capped", { shown: found.rows.length, count: found.total, q: query })
                  : t("search_results", { count: found.total, q: query })
              : t("list_status", { from: (page - 1) * 100 + 1, to: Math.min(page * 100, total), total })}
          </p>
          {found ? (
            <p className="text-base">
              <Link href={`${kosakataHref()}?hal=1`} className="link-text inline-flex min-h-12 items-center">
                {t("search_clear")}
              </Link>
            </p>
          ) : null}

          {shown.length > 0 ? (
            <ClipPlayerProvider card>
              <ol className="mt-3 divide-y divide-hairline">
                {shown.map((r) => {
                  const voice = rowVoice(r.v);
                  return (
                    <li key={r.rank} className="grid grid-cols-[minmax(0,1fr)_auto] items-center">
                      <Link
                        href={kosakataWordHref(r.rank)}
                        className="group grid min-w-0 grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-2 py-2 pe-3 sm:grid-cols-[3rem_minmax(0,1fr)_auto] sm:gap-3 sm:pe-5"
                      >
                        <span className="text-sm text-ink-soft tabular-nums">{nf.format(r.rank)}</span>
                        <span className="min-w-0">
                          <span className="block text-base font-semibold text-ink group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{r.translit}</span>
                          <span className="block text-base text-forest">{locale === "en" ? r.en : r.id}</span>
                          <span className="block text-sm text-ink-soft">{t("row_count", { count: r.count })}</span>
                        </span>
                        <span lang="ar" dir="rtl" className="arabic-inline text-ar-md text-ink">
                          {r.ar}
                        </span>
                      </Link>
                      <ClipButton compact loc={voice.loc} clip={voice.clip} word={r.translit} />
                    </li>
                  );
                })}
              </ol>
              <ClipPageStatus />
            </ClipPlayerProvider>
          ) : null}
        </section>

        {found ? null : (
          <nav aria-label={t("pager_label")} className="mt-6 flex flex-wrap items-center justify-between gap-x-3">
            {page > 1 ? (
              <Link href={`${kosakataHref()}?hal=${page - 1}`} rel="prev" className="btn-nav -ml-3">
                <ChevronLeft aria-hidden className="size-5" />
                {t("prev")}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-sm text-ink-muted tabular-nums">{t("pager_status", { page, pages })}</span>
            {page < pages ? (
              <Link href={`${kosakataHref()}?hal=${page + 1}`} rel="next" className="btn-nav -mr-3">
                {t("next")}
                <ChevronRight aria-hidden className="size-5" />
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}

        <p className="mt-8 max-w-prose text-sm text-ink-soft">
          <MixedText text={t("source_note")} />
        </p>
      </Sheet>
    </div>
  );
}
