/**
 * Structured data (schema.org JSON-LD) for the Kosakata pages, so a search engine reads a word page as
 * a term with a definition and the list as the set those terms belong to: DefinedTerm and
 * DefinedTermSet. Descriptive only, like the main app's (web/src/lib/seo-schema.ts): it labels what the
 * page already shows, the meanings the list holds, and adds no text of its own. Pure, so it is tested
 * without a server (jsonld.test.ts).
 */
import { kosakataHref, kosakataWordHref, lexemeHref } from "./routes";
import { pageUrl } from "./share";

export type Json = Record<string, unknown>;

/** The JSON for a `<script type="application/ld+json">`, with `<` escaped so no text can close the tag. */
export function jsonLdHtml(data: Json | Json[]): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** The list as a set: its address is the list's first page (the bare address redirects, src/proxy.ts). */
export function kosakataSetRef(locale: string, name: string): Json {
  return { "@type": "DefinedTermSet", name, url: `${pageUrl(locale, kosakataHref())}?hal=1` };
}

type Term = { ar: string; translit: string; meaning: string };

function term(t: Term, url: string, set: Json): Json {
  return {
    "@type": "DefinedTerm",
    name: t.ar,
    alternateName: t.translit,
    description: t.meaning,
    url,
    inDefinedTermSet: set,
  };
}

/** A word page of the frequency list (/kosakata/kata/{rank}). */
export function wordTermLd(locale: string, setName: string, row: Term & { rank: number }): Json {
  return {
    "@context": "https://schema.org",
    ...term(row, pageUrl(locale, kosakataWordHref(row.rank)), kosakataSetRef(locale, setName)),
    termCode: String(row.rank),
  };
}

/** A lesson word's entry (/kosakata/{id}). */
export function lexemeTermLd(locale: string, setName: string, lexeme: Term & { id: string }): Json {
  return { "@context": "https://schema.org", ...term(lexeme, pageUrl(locale, lexemeHref(lexeme.id)), kosakataSetRef(locale, setName)) };
}

/** One page of the list (`?hal=N`): the set, with the terms this page shows. */
export function listSetLd(locale: string, setName: string, page: number, rows: ReadonlyArray<Term & { rank: number }>): Json {
  return {
    "@context": "https://schema.org",
    ...kosakataSetRef(locale, setName),
    "@id": `${pageUrl(locale, kosakataHref())}?hal=1#kosakata`,
    mainEntityOfPage: `${pageUrl(locale, kosakataHref())}?hal=${page}`,
    hasDefinedTerm: rows.map((r) => ({
      "@type": "DefinedTerm",
      name: r.ar,
      alternateName: r.translit,
      description: r.meaning,
      url: pageUrl(locale, kosakataWordHref(r.rank)),
      termCode: String(r.rank),
    })),
  };
}
