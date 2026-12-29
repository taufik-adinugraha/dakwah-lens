import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { localeAwareFormat } from "@/lib/date-id";
import { listPublicRoomOverviews, wibDateString } from "@/lib/discussions-data";
import { localeAlternates } from "@/lib/seo";
import { shared } from "@/lib/share";
import { DiscussionsView, type Room } from "@/sky/pages/discussions/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/discussions">): Promise<Metadata> {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Discussion");
  return {
    title: t("discussions_index_title"),
    description: t("discussions_index_subtitle"),
    openGraph: shared({ locale, picture: "/discussions" }),
    alternates: localeAlternates({ locale, canonicalPath: "/discussions" }),
  };
}

export default async function DiscussionsPage({ params }: PageProps<"/[locale]/discussions">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const day = (date: Date, more: Intl.DateTimeFormatOptions = {}) =>
    localeAwareFormat(date, locale, { day: "numeric", month: "long", timeZone: "Asia/Jakarta", ...more });

  // The weekly fiqh and tafsir have a room, but no question to put in the sky. Theirs stand here once somebody has written
  // in them, under their own name.
  const rooms = (await listPublicRoomOverviews()).flatMap((room): Room[] =>
    room.title || (room.segment && room.totalApproved > 0)
      ? [
          {
            slug: room.slug,
            question: room.title ?? room.segment!,
            topic: room.title ? (room.segment ?? "") : "",
            week: wibDateString(room.generatedAt),
            weekName: day(room.generatedAt, { year: "numeric" }),
            comments: room.totalApproved,
            lively: room.approved7d > 0 && !room.muted,
            last: room.lastActivityAt && day(room.lastActivityAt),
            closed: room.muted,
          },
        ]
      : [],
  );
  return <DiscussionsView rooms={rooms} />;
}
