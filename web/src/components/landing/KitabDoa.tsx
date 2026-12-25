import { Search } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { TOPICS } from "@/lib/doa";
import { HubSection } from "./primitives";
import { Reveal } from "./Reveal";

type LandingT = Awaited<ReturnType<typeof getTranslations<"Landing">>>;

/**
 * Kitab & Doa on the home page: search the kitab from here, or go straight to the du'a for an
 * occasion. No links to ready-made searches: every search is a paid lookup, and robots follow links.
 * The du'a pages are written in Indonesian only, hence lang="id" on their names.
 */
export function KitabDoa({ t, locale }: { t: LandingT; locale: string }) {
  return (
    <HubSection title={t("kitab_title")} lede={t("kitab_lede")} more={{ href: "/doa", label: t("kitab_all") }} className="pb-16 sm:pb-24">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-8">
        <Reveal className="rounded-2xl bg-[#8a3d24] p-5 text-white sm:p-7">
          <form action={`/${locale}/kitab`} role="search" className="flex h-full flex-col justify-center">
            <label htmlFor="cari-kitab" className="font-display text-xl font-semibold leading-snug sm:text-2xl">
              {t("kitab_search_label")}
            </label>
            <div className="mt-4 flex items-center gap-2 rounded-full bg-white p-1.5 pl-5 focus-within:ring-2 focus-within:ring-[#ffe3c9]">
              <input
                id="cari-kitab"
                type="search"
                name="q"
                required
                maxLength={200}
                placeholder={t("kitab_search_placeholder")}
                className="h-11 min-w-0 flex-1 bg-transparent text-base text-ink placeholder:text-ink-faint focus:outline-none"
              />
              <button
                type="submit"
                aria-label={t("kitab_search_submit")}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#8a3d24] text-white transition hover:bg-[#6f2f1a]"
              >
                <Search aria-hidden className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-4 text-pretty text-[15px] leading-relaxed text-[#f6d9c8]">{t("kitab_search_note")}</p>
          </form>
        </Reveal>
        <Reveal as="ul" delay={80} className="flex flex-wrap content-center gap-2">
          {TOPICS.map((topic) => (
            <li key={topic.slug} lang="id">
              <Link
                href={`/doa/${topic.slug}`}
                className="inline-flex min-h-11 items-center rounded-full border border-hairline bg-white px-4 text-[15px] text-ink transition hover:border-forest hover:text-forest"
              >
                {topic.query}
              </Link>
            </li>
          ))}
        </Reveal>
      </div>
    </HubSection>
  );
}
