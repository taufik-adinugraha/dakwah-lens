import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { getSavedFlags } from "@/app/[locale]/(sky)/saved/actions";
import { auth } from "@/auth";
import { parseReference } from "@/lib/kitab-reference";
import { getKitabCounts, getPassage, lookupReference, searchKitabBrowse, type KitabSearch } from "@/lib/kitab-retrieval";
import { maySearchKitab } from "@/lib/kitab-search-limit";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { answerOf, askedOf, savedRefs, searchAddress } from "@/sky/pages/kitab/data";
import { lanterns } from "@/sky/pages/kitab/doa";
import { shelfOf } from "@/sky/pages/kitab/shelf";
import { KitabView } from "@/sky/pages/kitab/View";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { locale } = await params;
  const { query, writing, open } = askedOf(await searchParams);
  const t = await getTranslations({ locale, namespace: "Kitab" });
  // Search results (`?q=`) and single passages (`?buka=`) are views of this page: canonical stays /kitab.
  // The tab still says what was looked for: ten of them side by side are told apart.
  const title = t("meta_title");
  const description = t("meta_description");
  return {
    title: writing || open || !query ? title : `“${query}” · ${t("page_title")}`,
    description,
    alternates: localeAlternates({ locale, canonicalPath: "/kitab" }),
    openGraph: shared({ locale, picture: "/kitab", title, description }),
  };
}

export default async function KitabPage({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { query, kitab, open, writing } = askedOf(await searchParams);
  const lang = locale === "id" ? "id" : "en";
  // "Bukhari 1469", "QS 2:282": the passage itself, from our own database, whichever kitab were chosen.
  const reference = query && !writing && !open ? parseReference(query) : null;

  const [counts, found, session] = await Promise.all([
    getKitabCounts(),
    writing ? null : passages(),
    auth(),
  ]);
  async function passages(): Promise<KitabSearch> {
    if (open) return getPassage(open, lang);
    if (reference) return lookupReference(reference, lang);
    // "Terganggu, coba lagi sebentar": true, and the page has the button for it.
    if (!(await maySearchKitab())) return { hits: [], state: "broken" };
    return searchKitabBrowse(query, { corpora: kitab, locale: lang });
  }

  const signedIn = Boolean(session?.user?.id);
  const saved = signedIn && found ? await getSavedFlags("kitab", found.hits.flatMap(savedRefs)) : {};
  const asked = open ? "passage" : reference ? "number" : "words";
  const here = open
    ? `/kitab?${new URLSearchParams({ buka: open, ...(query ? { q: query } : {}) })}`
    : query
      ? searchAddress(query, kitab, writing ? "tulis" : "q")
      : "/kitab";

  return (
    <KitabView
      query={query}
      here={here}
      shelf={shelfOf(counts, kitab, lang)}
      answer={found && answerOf(found, { asked, locale: lang, saved })}
      doa={lanterns()}
      signedIn={signedIn}
    />
  );
}
