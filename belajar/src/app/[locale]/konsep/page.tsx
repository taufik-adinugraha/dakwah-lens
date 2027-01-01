import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { PageHead, Sheet } from "@/components/frame/PageHead";
import { MarkCircle } from "@/components/library/MarkCircle";
import { Headword, TermText } from "@/components/library/TermText";
import { Link } from "@/i18n/navigation";
import { LIBRARY, TERMS } from "@/lib/library";
import { conceptHref, conceptIndexHref } from "@/lib/routes";
import { alternatesFor } from "@/lib/share";
import { annotate, type HeadTerm, prepareSigns, Scope, titleParts, type Token } from "@/lib/terms";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/konsep">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Concept" });
  return {
    title: t("index_title"),
    description: t("index_intro"),
    alternates: alternatesFor(locale, conceptIndexHref()),
  };
}


/** A card's title (Latin, with any Qur'anic word in Arabic), its Arabic headword and summary,
 *  in one first-use scope per card (each card is read on its own). `hints: false` for the
 *  Harakat card: its summary IS the reminder, so no "(…, tanda bunyi …)" under its own name. */
function cardText(rec: { title: string; summary: string; marked?: { title: string; summary: string } }, hints = true) {
  const sc = new Scope(hints);
  if (!rec.marked) {
    return { title: [{ kind: "text", text: rec.title }] as Token[], head: [] as HeadTerm[], summary: [{ kind: "text", text: rec.summary }] as Token[] };
  }
  const { tokens, head } = titleParts(rec.marked.title, sc, TERMS);
  return { title: tokens, head, summary: annotate(rec.marked.summary, sc, TERMS) };
}

/**
 * All nahwu & sharaf concepts — each explained once, reused by every lesson. Design pass
 * (operator 2026-10-10: Arabic with every term, beginners first, less clutter, the module's
 * forest glow): ONE reading column; first "Mulai di sini", the Harakat page on the lesson
 * stage's card; then Nahwu and Sharaf, each concept one whole-card link with its Arabic
 * headword and the arrow every whole-card link in the module carries. A gloss quoted in a
 * title or a summary ("sandaran kata: “nama Allah”") is forest like every meaning (operator
 * 2026-10-13, plan L22); nothing else of a card is emphasised. Nothing inside a card is
 * a link (a harakah term's link lives on the concept page).
 */
export default async function ConceptIndex({ params }: PageProps<"/[locale]/konsep">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Concept");
  const groups = (["nahwu", "sharaf"] as const).map((kind) => ({
    kind,
    head: TERMS.terms.get(kind)?.ar ?? null,
    items: LIBRARY.concepts.filter((c) => c.kind === kind),
  }));
  const basics = LIBRARY.basics;

  return (
    <div className="[--kolom:44rem]">
      <PageHead title={t("index_title")}>
        <p className="mt-3 max-w-prose text-pretty text-lg">{t("index_intro")}</p>
      </PageHead>

      <Sheet>
        {basics.length > 0 && (
          <section aria-labelledby="kind-dasar">
            <h2 id="kind-dasar" className="font-display text-2xl font-medium">
              {t("start_here")}
            </h2>
            <ul>
              {basics.map((b) => {
                const c = cardText(b, false);
                const marks = prepareSigns(b.signs, TERMS).slice(0, 3);
                return (
                  <li key={b.id}>
                    <ConceptRow id={b.id} text={c}>
                      <span className="mt-4 flex gap-2">
                        {marks.map((m, i) => (
                          <MarkCircle key={i} mark={m.mark} size="sm" />
                        ))}
                      </span>
                    </ConceptRow>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {groups.map(({ kind, head, items }) =>
          items.length ? (
            <section key={kind} className="mt-14" aria-labelledby={`kind-${kind}`}>
              <h2 id={`kind-${kind}`} className="flex flex-wrap items-baseline gap-x-3 font-display text-2xl font-medium">
                <span>{t(kind)}</span>
                {head ? (
                  <bdi lang="ar" dir="rtl" className="arabic-inline text-ar-md font-normal text-forest">
                    {head}
                  </bdi>
                ) : null}
              </h2>
              <ul className="mt-2 divide-y divide-hairline">
                {items.map((concept) => (
                  <li key={concept.id}>
                    <ConceptRow id={concept.id} text={cardText(concept)} />
                  </li>
                ))}
              </ul>
            </section>
          ) : null,
        )}
      </Sheet>
    </div>
  );
}

/** One concept of the list: its name, its Arabic and what it is, all of it one link to its page. */
function ConceptRow({ id, text, children }: { id: string; text: ReturnType<typeof cardText>; children?: ReactNode }) {
  return (
    <Link href={conceptHref(id)} className="group block py-5">
      <span className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <span className="font-display text-xl text-ink underline decoration-ink-soft/50 decoration-1 underline-offset-[0.3em] group-hover:decoration-2">
          <TermText tokens={text.title} links={false} emphasis="meaning" />
        </span>
        <Headword head={text.head} className="text-ar-sm" />
      </span>
      <span className="mt-1 block max-w-prose text-pretty text-base text-ink-muted">
        <TermText tokens={text.summary} links={false} emphasis="meaning" />
      </span>
      {children}
    </Link>
  );
}
