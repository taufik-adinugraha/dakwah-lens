import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { parseReference } from "@/lib/kitab-reference";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getSiteSearch, GROUPS, MAX_QUERY } from "@/lib/site-search";
import { newestVideos } from "@/lib/media-videos";
import { localeAlternates } from "@/lib/seo";
import { ALL, EACH, inTheBooks, type Shown } from "@/sky/pages/search/asked";
import { SearchView } from "@/sky/pages/search/View";

/** The search of the whole site: `?q=words`, and `&jenis=doa` for all of one kind. */

export async function generateMetadata({ params }: PageProps<"/[locale]/cari">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Search" });
  // Results are no pages of their own for a search engine; the pages they lead to are.
  return { title: t("meta_title"), alternates: localeAlternates({ locale, canonicalPath: "/cari" }), robots: { index: false, follow: true } };
}

export default async function SearchPage({ params, searchParams }: PageProps<"/[locale]/cari">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { q, jenis } = await searchParams;
  const query = String([q ?? ""].flat()[0]).trim().replace(/\s+/g, " ").slice(0, MAX_QUERY);
  const only = GROUPS.find((group) => group === jenis) ?? null;
  // "Bukhari 1469", "2:282": the passage itself.
  if (parseReference(query)) redirect(`/${locale}${inTheBooks(query)}`);
  const [shown, [newest]] = await Promise.all([found({ query, only }), newestVideos(1)]);
  return <SearchView {...shown} video={newest && { youtubeId: newest.youtubeId, shape: newest.shape }} />;
}

async function found(asked: Pick<Shown, "query" | "only">): Promise<Shown> {
  if (!asked.query) return { ...asked, only: null, answer: null };
  const ip = await getClientIp();
  if (ip && !checkRateLimit(`cari:${ip}`, 240, 60_000).ok) return { ...asked, only: null, answer: null, trouble: "busy" };
  const search = await getSiteSearch();
  const answer = search.answer(asked.query, { only: asked.only ?? undefined, each: asked.only ? ALL : EACH });
  return { ...asked, answer };
}
