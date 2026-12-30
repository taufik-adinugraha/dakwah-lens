import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHead, Sheet } from "@/components/frame/PageHead";
import { JsonLd } from "@/components/JsonLd";
import { MixedText } from "@/components/library/MixedText";
import { SharafPanel, sharafTokens } from "@/components/library/SharafPanel";
import { SourcesDisclosure } from "@/components/library/SourceList";
import { Prose } from "@/components/library/TermText";
import { Link } from "@/i18n/navigation";
import { SURAHS } from "@/lib/content";
import { publishedSurahs, visibleSurahs } from "@/lib/features";
import { getLexeme, LIBRARY, parseLoc, rootFor, TERMS } from "@/lib/library";
import { ayahHref, kosakataHref, lexemeHref } from "@/lib/routes";
import { lexemeIndexable } from "@/lib/indexing";
import { lexemeTermLd } from "@/lib/jsonld";
import { lexemeSurahsOf } from "@/lib/lexemes";
import { NOINDEX, shorten } from "@/lib/seo";
import { alternatesFor } from "@/lib/share";
import { markedTokens, Scope } from "@/lib/terms";

export const dynamicParams = false;

export function generateStaticParams() {
  return LIBRARY.lexicon.map((l) => ({ id: l.id }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/kosakata/[id]">): Promise<Metadata> {
  const { locale, id } = await params;
  const l = getLexeme(id);
  if (!l) return { title: "—" };
  const ts = await getTranslations({ locale, namespace: "Seo" });
  return {
    // Was the bare `translit (ar)`; now says what the page answers ("arti … dalam Al-Qur'an"), and still
    // differs from the same word's page of the frequency list (Seo.kosakata_word_title carries the rank).
    title: ts("lexeme_title", { translit: l.translit, ar: l.lemma_ar }),
    // The entry opens with the lemma's core meaning, which differs from one entry to the next.
    description: shorten(`${l.translit} (${l.lemma_ar}): ${l.meaning}`),
    alternates: alternatesFor(locale, lexemeHref(l.id)),
    // Indexable only while a published surah's lesson uses the word (lib/indexing.ts lexemeIndexable): an
    // entry used only by a hidden or unlisted surah would put that surah's vocabulary in the index. The
    // page renders per request, so BELAJAR_SURAHS is read now, and publishing the surah needs no rebuild;
    // the sitemap asks the same question. The key is left out, not set to undefined (Next would read that
    // as "none" and drop the locale layout's noindex for English).
    ...(lexemeIndexable(lexemeSurahsOf(l.id), new Set(publishedSurahs())) ? {} : { robots: NOINDEX }),
  };
}

/**
 * One lemma, shared by every lesson it appears in (Kosakata library). A place
 * in a surah BELAJAR_SURAHS does not publish (operator, 2026-10-10: Al-Fatihah
 * first) is listed as plain text, not a link; the switch is read per request,
 * so this page renders at request time.
 *
 * Its prose is drawn from the marked twins (2026-10-12: terms and Qur'anic words in Arabic, "check
 * also other parts"): the meaning, the word class, the root's meaning, the tashrif bab, labels and
 * i'lal rules, one first-use scope for the page in reading order. The lemma's own Arabic is the
 * headword; mentions of the lemma by its bare citation form stay Latin beside it.
 */
export default async function LexemePage({ params }: PageProps<"/[locale]/kosakata/[id]">) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const lex = getLexeme(id);
  if (!lex) notFound();
  const t = await getTranslations("Lexeme");
  const tw = await getTranslations("Word");
  const root = rootFor(lex.root);
  const published = new Set(await visibleSurahs());
  // The page's prose in reading order, one first-use scope.
  const sc = new Scope();
  const meaning = markedTokens(lex.marked?.meaning, sc, TERMS);
  const pos = markedTokens(lex.marked?.pos, sc, TERMS);
  const rootMeaning = root ? markedTokens(root.marked?.meaning, sc, TERMS) : null;
  const sharaf = sharafTokens(lex, sc, TERMS);
  const appearances = SURAHS.flatMap((s) =>
    s.ayat.flatMap((a) =>
      a.words.filter((w) => w.lemma_id === lex.id).map((w) => ({ s, a, w })),
    ),
  );

  const tk = await getTranslations("Kosakata");

  return (
    <div className="[--kolom:44rem]">
      <JsonLd
        data={lexemeTermLd(locale, tk("title"), {
          id: lex.id,
          ar: lex.lemma_ar,
          translit: lex.translit,
          meaning: shorten(lex.meaning, 300),
        })}
      />
      <PageHead
        up={{ href: kosakataHref(), label: t("eyebrow") }}
        title={
          <span className="flex flex-wrap items-center justify-between gap-x-6">
            <span>{lex.translit}</span>
            <span lang="ar" dir="rtl" className="arabic-inline ar-clear text-ar-xl">
              {lex.lemma_ar}
            </span>
          </span>
        }
      >
        {/* The headword is QAC's lemma form (e.g. the mudhari' for some
            verbs), not always the madhi a textbook would list first. */}
        <p className="text-right text-sm">{t("lemma_caption")}</p>
        <p className="mt-2 max-w-prose text-lg">
          {/* The core meaning it opens with, in green (operator 2026-10-11), and every gloss
              quoted after it (operator 2026-10-13, plan L22: a meaning is always green). */}
          <Prose tokens={meaning} plain={lex.meaning} emphasis="lead" />
        </p>
      </PageHead>

      <Sheet>
      <dl className="space-y-4">
        <div>
          <dt className="text-sm text-ink-muted">{t("pos")}</dt>
          <dd className="text-base text-ink">
            <Prose tokens={pos} plain={lex.pos} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">{t("root")}</dt>
          {/* One line of text, not a wrapping flex row: the meaning follows
              the root and wraps under it, instead of its "(" dropping to a row
              of its own; the parentheses inside the text (line breaks,
              operator 2026-10-10). */}
          <dd className="text-base text-ink">
            {lex.root ? (
              <bdi lang="ar" dir="rtl" className="arabic-inline mr-2 text-ar-sm">
                {lex.root.join(" ")}
              </bdi>
            ) : (
              <span className="mr-2 text-ink-muted">{tw("no_root")}</span>
            )}{" "}
            {root ? (
              <span className="text-ink-muted">
                <Prose
                  tokens={rootMeaning ? [{ kind: "text", text: "(" }, ...rootMeaning, { kind: "text", text: ")" }] : null}
                  plain={`(${root.meaning})`}
                  emphasis="meaning"
                />
              </span>
            ) : null}
          </dd>
        </div>
        {lex.occurrences && (
          <div>
            <dt className="text-sm font-semibold text-ink-muted">
            <MixedText text={t("occurrences")} />
          </dt>
            <dd className="text-base text-ink">
              {t("occurrences_value", { count: lex.occurrences.count, ayat: lex.occurrences.ayat })}
            </dd>
          </div>
        )}
      </dl>

      <SharafPanel
        lexeme={lex}
        tokens={sharaf}
        defaultOpen
        labels={{
          heading: tw("sharaf_heading"),
          forms_note: tw("sharaf_forms_note"),
          ilal: tw("ilal"),
          ilal_from: tw("ilal_from"),
          ilal_to: tw("ilal_to"),
        }}
      />

      {appearances.length > 0 && (
        <section className="mt-10" aria-labelledby="in-lessons">
          <h2 id="in-lessons" className="font-display text-2xl font-medium">
            {t("in_lessons")}
          </h2>
          <ul className="mt-2 divide-y divide-hairline">
            {appearances.map(({ s, a, w }) => {
              const { word } = parseLoc(w.loc);
              const open = published.has(s.slug);
              const row = (
                <>
                  <span className={open ? "link-text text-base" : "text-base text-ink-muted"}>
                    <MixedText text={t("loc_label", { surah: s.name_id, ayah: a.ayah, word })} />
                  </span>
                  <span lang="ar" dir="rtl" className="quran ar-clear text-ar-md text-ink">
                    {w.ar}
                  </span>
                  <span className="text-base text-ink-muted">
                    <MixedText text={w.gloss} />
                  </span>
                </>
              );
              return (
                <li key={w.loc}>
                  {open ? (
                    <Link
                      href={ayahHref(s.slug, a.ayah, w.loc)}
                      className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 py-2"
                    >
                      {row}
                    </Link>
                  ) : (
                    <span className="flex min-h-12 flex-wrap items-center gap-x-4 gap-y-1 py-2">{row}</span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <SourcesDisclosure sources={lex.sources} label={tw("sources")} className="mt-8" />
      </Sheet>
    </div>
  );
}
