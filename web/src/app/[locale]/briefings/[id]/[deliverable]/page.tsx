import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { briefingMetadata } from "@/lib/briefing-metadata";
import {
  BriefDetailContent,
  type DeliverableSlug,
} from "../BriefDetailContent";

/**
 * Deep-link sub-route for a single Section-4 deliverable inside a brief.
 *
 *   /briefings/{slug}/khutbah   → opens the Khutbah Jumat modal
 *   /briefings/{slug}/kultum    → opens Kultum modal
 *   /briefings/{slug}/kajian    → opens Kajian Ibu-ibu modal
 *   /briefings/{slug}/kisah     → opens Kisah dari Hadits modal
 *   /briefings/{slug}/home      → opens Pengajaran di Rumah modal
 *   /briefings/{slug}/content   → opens Kreator Konten Digital modal
 *   /briefings/{slug}/genz      → opens Pendekatan Gen Z modal
 *   /briefings/{slug}/action    → opens Aksi Sosial & Khidmah Umat
 *
 * Renders the full brief page (so refresh + back-button work correctly)
 * and passes `initialDeliverable` down so `BriefDeliverableCards` opens
 * the matching modal on mount. Closing the modal client-side replaces
 * the URL with `/briefings/{slug}` — no page reload.
 *
 * An unknown deliverable slug 404s; that's enforced by the literal-union
 * narrowing on `DeliverableSlug` below.
 */

const VALID_SLUGS: ReadonlySet<DeliverableSlug> = new Set([
  "khutbah",
  "kultum",
  "kajian",
  "kisah",
  "home",
  "content",
  "genz",
  "action",
  "artikel-1",
  "artikel-2",
  "artikel-3",
  "artikel-4",
  "tafsir-1",
  "tafsir-2",
  "tafsir-3",
  "tafsir-4",
]);

function asDeliverable(raw: string): DeliverableSlug | null {
  return (VALID_SLUGS as ReadonlySet<string>).has(raw)
    ? (raw as DeliverableSlug)
    : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; id: string; deliverable: string }>;
}): Promise<Metadata> {
  const { locale, id, deliverable } = await params;
  const slug = asDeliverable(deliverable);
  if (!slug) return { title: "Not found" };

  return briefingMetadata(locale, id, slug);
}

export default async function BriefDeliverablePage({
  params,
}: {
  params: Promise<{ locale: string; id: string; deliverable: string }>;
}) {
  const { locale, id, deliverable } = await params;
  const slug = asDeliverable(deliverable);
  if (!slug) notFound();

  return (
    <BriefDetailContent locale={locale} id={id} initialDeliverable={slug} />
  );
}
