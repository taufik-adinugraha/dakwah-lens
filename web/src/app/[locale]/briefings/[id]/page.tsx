import type { Metadata } from "next";

import { briefingMetadata } from "@/lib/briefing-metadata";
import { BriefDetailContent } from "./BriefDetailContent";

/**
 * Public full-view page for an AI-generated weekly briefing.
 *
 *   URL: /briefings/{YYYY-MM-DD}-{segment-or-all}
 *   e.g. /briefings/2026-05-21-all
 *        /briefings/2026-05-21-family
 *
 * The slug is human-readable for sharing (WhatsApp, Telegram, etc).
 * The server resolves it to the latest briefing matching that WIB date
 * + segment combination. Multiple briefings on the same day (e.g.
 * test re-runs) collapse — only the freshest is reachable.
 *
 * Public — no auth, no PII exposed. insights_summaries holds only
 * aggregated conversation stats + LLM narrative; we want this URL to
 * be shareable to anyone the da'i wants to send it to.
 *
 * Layout: 2-column on desktop (sticky TOC sidebar + long-form body),
 * single-column stack on mobile (TOC becomes a floating "Jump to
 * section" anchor list inline). Print mode hides chrome + share/
 * download buttons (see globals.css @media print).
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}): Promise<Metadata> {
  const { locale, id } = await params;
  return briefingMetadata(locale, id);
}

export default async function BriefDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  return (
    <BriefDetailContent locale={locale} id={id} initialDeliverable={null} />
  );
}
