import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import QRCode from "qrcode";

import { auth } from "@/auth";
import { BriefingOpened } from "@/components/BriefingOpened";
import { JsonLd } from "@/components/JsonLd";
import { briefingName, briefingSlug, getBriefingBySlug, getOtherMahasiswaRooms } from "@/lib/briefing-data";
import { isBriefingListed } from "@/lib/briefing-listing";
import { issueCommentToken } from "@/lib/comment-token";
import { slugifyGroup } from "@/lib/dashboard-metrics";
import { localeAwareFormat } from "@/lib/date-id";
import { getRoomComments } from "@/lib/room-comments";
import { extractMahasiswaContent } from "@/lib/flyer/content";
import { leadParagraph } from "@/lib/khutbah-kultum";
import { localeAlternates, SITE_URL } from "@/lib/seo";
import { shared } from "@/lib/share";
import { RoomView } from "@/sky/pages/room/View";

/**
 * The page behind the QR code on a campus poster: one question, the article about it, and the room where people answer.
 * Its address is short, so it can be typed from paper.
 */
type Props = PageProps<"/[locale]/m/[id]">;

// Every visit gets a signed token to write with, and the newest comments.
export const dynamic = "force-dynamic";

/** Trim at a word boundary with an ellipsis; never mid-word. */
function trimAtWord(s: string, max: number): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max + 1);
  const at = cut.lastIndexOf(" ");
  return `${cut.slice(0, at > 40 ? at : max).trimEnd()}…`;
}

/**
 * For search engines. The question itself is a hook nobody types into Google; people look for "artikel dakwah tema
 * pekerja". So the title begins with what is searched for and keeps a trimmed hook, and the page's own title is the
 * whole question (Search Console, August 2026: 44 impressions a week before this).
 */
async function describe(row: { themeGroup: string | null; generatedAt: Date }, question: string, locale: string) {
  const t = await getTranslations({ locale, namespace: "Briefing" });
  const theme = row.themeGroup ?? "Dakwah";
  const date = localeAwareFormat(row.generatedAt, locale, { month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
  return {
    title: t("m_seo_title", { theme, hook: trimAtWord(question, 60) }),
    description: t("m_seo_description", { hook: trimAtWord(question, 110), theme, date }),
  };
}

const contentOf = (row: { summaryMd: string; summaryMdEn: string | null }, locale: string) =>
  extractMahasiswaContent(locale === "en" && row.summaryMdEn ? row.summaryMdEn : row.summaryMd);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id, locale } = await params;
  const row = await getBriefingBySlug(id);
  // `absolute`: the layout's title template would make it "Dakwah-Lens · Dakwah-Lens".
  if (!row) return { title: { absolute: "Dakwah-Lens" } };
  const { question } = contentOf(row, locale);
  if (!question) {
    // The weekly fiqh and tafsir have a room without a question: open to all, nothing to find for a search engine.
    const t = await getTranslations({ locale, namespace: "Room" });
    const theme = briefingName(row);
    return { title: theme, description: t("no_question_description", { theme }), robots: { index: false, follow: true } };
  }
  const { title, description } = await describe(row, question, locale);
  // One room per briefing, however its address was typed (/m/hukum-keadilan opens the newest one).
  const address = `/m/${briefingSlug(row.generatedAt, row.themeGroup, row.occasionSlug)}`;
  return {
    title,
    description,
    // Unlisted after BRIEFING_LISTED_DAYS: still reachable, not indexed.
    robots: isBriefingListed(row) ? undefined : { index: false, follow: true },
    alternates: localeAlternates({ locale, canonicalPath: address, hasEn: Boolean(row.summaryMdEn) }),
    openGraph: shared({ locale, picture: address, title, description, publishedTime: row.generatedAt }),
  };
}

/** The squares of the QR code, row after row, as one hexadecimal number behind a leading 1. */
function squares(address: string): [number, string] {
  const { size, data } = QRCode.create(address, { errorCorrectionLevel: "M" }).modules;
  return [size, BigInt(`0b1${Array.from(data, (on) => (on ? 1 : 0)).join("")}`).toString(16)];
}

/** "2 hari yang lalu" */
function ago(when: Date, locale: string): string {
  const say = new Intl.RelativeTimeFormat(locale);
  const minutes = Math.max(1, Math.round((Date.now() - when.getTime()) / 60_000));
  if (minutes < 60) return say.format(-minutes, "minute");
  if (minutes < 24 * 60) return say.format(-Math.round(minutes / 60), "hour");
  return say.format(-Math.round(minutes / 60 / 24), "day");
}

export default async function RoomPage({ params, searchParams }: Props) {
  const { id, locale } = await params;
  const { print } = await searchParams;
  setRequestLocale(locale);
  const row = await getBriefingBySlug(id);
  if (!row) notFound();

  const content = contentOf(row, locale);
  const room = briefingSlug(row.generatedAt, row.themeGroup, row.occasionSlug);
  const name = briefingName(row);
  const url = `${SITE_URL}/${locale}/m/${room}`;
  const paper = print === "1";
  const [session, comments, others, seo] = await Promise.all([
    auth(),
    getRoomComments(room),
    // At most 13, newest first: this week's other rooms lead, last week's follow while they are listed.
    paper ? [] : getOtherMahasiswaRooms(room, 13),
    content.question ? describe(row, content.question, locale) : null,
  ]);
  const short = { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" } as const;

  return (
    <>
      {seo && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Article",
            headline: trimAtWord(content.question, 110),
            description: seo.description,
            datePublished: row.generatedAt.toISOString(),
            dateModified: row.generatedAt.toISOString(),
            inLanguage: locale,
            ...(row.themeGroup ? { articleSection: row.themeGroup } : {}),
            isAccessibleForFree: true,
            mainEntityOfPage: { "@type": "WebPage", "@id": url },
            // Written with the help of AI by an organisation, as the transparency page says; not by a person.
            author: { "@type": "Organization", name: "Dakwah-Lens", url: SITE_URL },
            publisher: {
              "@type": "Organization",
              name: "Dakwah-Lens",
              url: SITE_URL,
              logo: { "@type": "ImageObject", url: `${SITE_URL}/apple-icon.png` },
            },
          }}
        />
      )}
      <BriefingOpened slug={room} name={name} part="genz" />
      <RoomView
        room={room}
        theme={{ slug: slugifyGroup(row.themeGroup ?? ""), name }}
        question={content.question}
        article={content.article}
        qa={content.qa}
        opening={leadParagraph(content.article.replace(/^\s*#+[^\n]*\n/, ""), { max: 260 }) ?? ""}
        date={localeAwareFormat(row.generatedAt, locale, short)}
        older={!isBriefingListed(row)}
        url={url}
        pdf={`/api/m/${room}/pdf?lang=${locale}`}
        qr={squares(`${SITE_URL}/m/${room}`)}
        discussion={{
          ...comments,
          token: issueCommentToken(room),
          moderator: session?.user?.role === "admin" || session?.user?.role === "superadmin",
        }}
        others={others.map((o) => ({
          room: o.slug,
          question: o.question,
          theme: { slug: slugifyGroup(o.themeGroup ?? ""), name: o.themeGroup ?? "Dakwah" },
          date: localeAwareFormat(o.generatedAt, locale, { day: "numeric", month: "long", timeZone: "Asia/Jakarta" }),
          comments: o.approvedTotal,
          last: o.lastActivityAt ? ago(o.lastActivityAt, locale) : undefined,
        }))}
        paper={paper}
      />
    </>
  );
}
