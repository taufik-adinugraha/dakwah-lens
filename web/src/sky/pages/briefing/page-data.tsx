import "server-only";

import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { BriefingOpened } from "@/components/BriefingOpened";
import { JsonLd } from "@/components/JsonLd";
import {
  BRIEFING_GROUPS,
  briefingName,
  briefingSlug,
  getBriefingBySlug,
  getBriefingNavigation,
  getBriefingWeeks,
} from "@/lib/briefing-data";
import { isBriefingListed } from "@/lib/briefing-listing";
import { GROUP_BY_SLUG } from "@/lib/dashboard-metrics";
import { localeAwareFormat, localeAwareFormatDateTime } from "@/lib/date-id";
import { SITE_URL } from "@/lib/seo";
import { articleSchema, breadcrumbSchema } from "@/lib/seo-schema";
import { sharePicture } from "@/lib/share";

import { briefingProps } from "./data";
import { BriefingView } from "./View";

/** One briefing, at `/d/{briefing}` and at `/briefings/{briefing}`. `id` carries a date, or it is the bare name of a theme:
 *  then its newest briefing is shown, or a friendly word if it never had one. */
export async function BriefingPage({ locale, id }: { locale: string; id: string }) {
  setRequestLocale(locale);
  const row = await getBriefingBySlug(id);
  if (!row) {
    // With a date in it, the address meant one briefing, which isn't there.
    const group = /^\d{4}-\d{2}-\d{2}-/.test(id) ? undefined : GROUP_BY_SLUG[id];
    if (!group) notFound();
    return <BriefingView waiting={{ theme: id, group }} />;
  }
  const group = row.themeGroup ?? "Lainnya";
  const [navigation, weeks] = await Promise.all([
    getBriefingNavigation(group, row.generatedAt),
    // Without the weeks before, the page only lacks one graph.
    BRIEFING_GROUPS.includes(group) ? getBriefingWeeks(group, row.generatedAt).catch(() => []) : [],
  ]);
  const props = briefingProps({
    row,
    navigation,
    weeks,
    locale,
    site: SITE_URL,
    older: !isBriefingListed(row),
    day: (date, options) =>
      (options.hour ? localeAwareFormatDateTime : localeAwareFormat)(date, locale, {
        ...options,
        timeZone: "Asia/Jakarta",
      }),
  });
  const slug = briefingSlug(row.generatedAt, row.themeGroup, row.occasionSlug);
  const name = briefingName(row);
  const t = await getTranslations({ locale, namespace: "Share" });
  return (
    <>
      <JsonLd
        data={[
          articleSchema({
            url: props.url,
            headline: `${name}, ${props.period}`,
            bodyMarkdown: locale === "en" && row.summaryMdEn ? row.summaryMdEn : row.summaryMd,
            datePublished: row.generatedAt,
            locale,
            section: group,
            image: `${SITE_URL}${sharePicture(locale, `/d/${slug}`)}`,
          }),
          breadcrumbSchema([
            { name: "Dakwah-Lens", url: `${SITE_URL}/${locale}` },
            { name: t("briefing"), url: `${SITE_URL}/${locale}/briefings` },
            { name, url: props.url },
          ]),
        ]}
      />
      <BriefingOpened slug={slug} name={name} part={null} />
      <BriefingView {...props} />
    </>
  );
}
