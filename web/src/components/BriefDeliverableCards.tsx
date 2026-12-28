"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import {
  BookOpen,
  BookOpenText,
  Check,
  Copy,
  Download,
  ExternalLink,
  HandHeart,
  Home,
  MessageSquareText,
  Mic,
  Printer,
  Quote,
  Scroll,
  Share2,
  Smartphone,
  Users,
  X,
  Scale,
} from "lucide-react";
import ReactMarkdown, { type Components } from "react-markdown";

import { fileKind } from "@/lib/activity";
import { wrapInlineArabic } from "@/lib/inline-arabic";
import { track } from "@/lib/track";

/**
 * Section 4 of the briefing ("Strategi & Aksi Dakwah") is no longer rendered
 * as one long markdown scroll — it's now a card grid where each ### h3
 * sub-section becomes a focus-mode modal. The brief itself stays a 5-section
 * markdown doc, so the LLM prompt + the briefing slug + download routes
 * don't change; this is purely a presentation-layer split.
 *
 * Why: Section 4 now contains a full khutbah (~1500 words), kajian outline,
 * video script, etc. — collectively 3000-4500 words. Inline rendering made
 * the brief page brutal to scroll, and someone reading the khutbah doesn't
 * want competing content on the same page. Modal-per-deliverable lets each
 * surface get its own focus mode with its own copy / download / print
 * actions.
 */

type CardKind =
  | "khutbah"
  | "kultum"
  | "kajian"
  | "kisah"
  | "home"
  | "content"
  | "genz"
  | "action"
  // Fiqh Pekan Ini (16th track): the 4 per-issue articles. Slug-shaped
  // kinds so routing (/briefings/{slug}/artikel-N), share (/d/…) and
  // PDF URLs fall out of the existing kind-keyed plumbing unchanged.
  | "artikel-1"
  | "artikel-2"
  | "artikel-3"
  | "artikel-4"
  // Tafsir Pekan Ini (17th track): the 4 per-ayat tadabbur articles.
  // Same slug-shaped kinds so routing (/briefings/{slug}/tafsir-N),
  // share (/d/…) and PDF URLs fall out of the existing kind-keyed
  // plumbing unchanged.
  | "tafsir-1"
  | "tafsir-2"
  | "tafsir-3"
  | "tafsir-4";

type DeliverableCard = {
  kind: CardKind | null;
  heading: string;
  body: string;
};

type Labels = {
  /** Card CTA: "Baca selengkapnya" / "Read full content". */
  open: string;
  /** Modal toolbar: "Copy" (both locales). */
  copy: string;
  /** Modal toolbar: confirmation after copy: "Copied!". */
  copied: string;
  /** Modal toolbar: "Download PDF" (both locales). */
  download: string;
  /** Modal toolbar: "Print" (both locales). */
  print: string;
  /** Modal toolbar: "Download Flyer" (both locales). */
  flyer: string;
  /** Modal toolbar: "Kunjungi halaman" / "Visit page" — opens the
   *  standalone /d/{slug}/{kind} share page in a new tab. */
  visit: string;
  /** Modal close (aria). */
  close: string;
};

/** Cards rendered in this order regardless of the order in the markdown.
 *  Kultum sits next to Khutbah (mosque-context twins). Kisah sits next
 *  to Kajian (narrative/story format pairs with classroom format). */
const KIND_ORDER: CardKind[] = [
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
];

const KIND_ICON: Record<CardKind, typeof BookOpen> = {
  khutbah: BookOpen,
  kultum: MessageSquareText,
  kajian: Users,
  kisah: Scroll,
  home: Home,
  content: Smartphone,
  genz: Mic,
  action: HandHeart,
  "artikel-1": Scale,
  "artikel-2": Scale,
  "artikel-3": Scale,
  "artikel-4": Scale,
  "tafsir-1": BookOpenText,
  "tafsir-2": BookOpenText,
  "tafsir-3": BookOpenText,
  "tafsir-4": BookOpenText,
};

/** Light accent tint per card so the grid scans quickly. */
const KIND_TONE: Record<CardKind, string> = {
  khutbah: "from-emerald-50 to-white ring-emerald-200/60",
  kultum: "from-orange-50 to-white ring-orange-200/60",
  kajian: "from-rose-50 to-white ring-rose-200/60",
  kisah: "from-indigo-50 to-white ring-indigo-200/60",
  home: "from-amber-50 to-white ring-amber-200/60",
  content: "from-sky-50 to-white ring-sky-200/60",
  genz: "from-violet-50 to-white ring-violet-200/60",
  action: "from-teal-50 to-white ring-teal-200/60",
  "artikel-1": "from-emerald-50 to-white ring-emerald-200/60",
  "artikel-2": "from-emerald-50 to-white ring-emerald-200/60",
  "artikel-3": "from-emerald-50 to-white ring-emerald-200/60",
  "artikel-4": "from-emerald-50 to-white ring-emerald-200/60",
  "tafsir-1": "from-sky-50 to-white ring-sky-200/60",
  "tafsir-2": "from-sky-50 to-white ring-sky-200/60",
  "tafsir-3": "from-sky-50 to-white ring-sky-200/60",
  "tafsir-4": "from-sky-50 to-white ring-sky-200/60",
};

const KIND_ICON_TONE: Record<CardKind, string> = {
  khutbah: "bg-emerald-100 text-emerald-700",
  kultum: "bg-orange-100 text-orange-700",
  kajian: "bg-rose-100 text-rose-700",
  kisah: "bg-indigo-100 text-indigo-700",
  home: "bg-amber-100 text-amber-700",
  content: "bg-sky-100 text-sky-700",
  genz: "bg-violet-100 text-violet-700",
  action: "bg-teal-100 text-teal-700",
  "artikel-1": "bg-emerald-100 text-emerald-700",
  "artikel-2": "bg-emerald-100 text-emerald-700",
  "artikel-3": "bg-emerald-100 text-emerald-700",
  "artikel-4": "bg-emerald-100 text-emerald-700",
  "tafsir-1": "bg-sky-100 text-sky-700",
  "tafsir-2": "bg-sky-100 text-sky-700",
  "tafsir-3": "bg-sky-100 text-sky-700",
  "tafsir-4": "bg-sky-100 text-sky-700",
};

/** Modal header bar tint per card kind — the colored strip across the
 *  top of the focus modal echoes the card's accent so the user keeps
 *  visual continuity between clicking and reading. */
const KIND_HEADER_BG: Record<CardKind, string> = {
  khutbah: "bg-gradient-to-r from-emerald-50 via-white to-emerald-50",
  kultum: "bg-gradient-to-r from-orange-50 via-white to-orange-50",
  kajian: "bg-gradient-to-r from-rose-50 via-white to-rose-50",
  kisah: "bg-gradient-to-r from-indigo-50 via-white to-indigo-50",
  home: "bg-gradient-to-r from-amber-50 via-white to-amber-50",
  content: "bg-gradient-to-r from-sky-50 via-white to-sky-50",
  genz: "bg-gradient-to-r from-violet-50 via-white to-violet-50",
  action: "bg-gradient-to-r from-teal-50 via-white to-teal-50",
  "artikel-1": "bg-gradient-to-r from-emerald-50 via-white to-emerald-50",
  "artikel-2": "bg-gradient-to-r from-emerald-50 via-white to-emerald-50",
  "artikel-3": "bg-gradient-to-r from-emerald-50 via-white to-emerald-50",
  "artikel-4": "bg-gradient-to-r from-emerald-50 via-white to-emerald-50",
  "tafsir-1": "bg-gradient-to-r from-sky-50 via-white to-sky-50",
  "tafsir-2": "bg-gradient-to-r from-sky-50 via-white to-sky-50",
  "tafsir-3": "bg-gradient-to-r from-sky-50 via-white to-sky-50",
  "tafsir-4": "bg-gradient-to-r from-sky-50 via-white to-sky-50",
};

/** Modal scrollable-body backdrop per card kind — a soft tinted
 *  gradient that frames the white "paper" article surface so the
 *  content feels presented, not dumped as plain markdown. */
const KIND_BODY_BG: Record<CardKind, string> = {
  khutbah:
    "bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50",
  kultum: "bg-gradient-to-br from-orange-50/70 via-white to-amber-50/50",
  kajian: "bg-gradient-to-br from-rose-50/70 via-white to-pink-50/50",
  kisah: "bg-gradient-to-br from-indigo-50/70 via-white to-blue-50/50",
  home: "bg-gradient-to-br from-amber-50/70 via-white to-yellow-50/50",
  content: "bg-gradient-to-br from-sky-50/70 via-white to-blue-50/50",
  genz: "bg-gradient-to-br from-violet-50/70 via-white to-fuchsia-50/50",
  action: "bg-gradient-to-br from-teal-50/70 via-white to-cyan-50/50",
  "artikel-1": "bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50",
  "artikel-2": "bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50",
  "artikel-3": "bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50",
  "artikel-4": "bg-gradient-to-br from-emerald-50/70 via-white to-teal-50/50",
  "tafsir-1": "bg-gradient-to-br from-sky-50/70 via-white to-blue-50/50",
  "tafsir-2": "bg-gradient-to-br from-sky-50/70 via-white to-blue-50/50",
  "tafsir-3": "bg-gradient-to-br from-sky-50/70 via-white to-blue-50/50",
  "tafsir-4": "bg-gradient-to-br from-sky-50/70 via-white to-blue-50/50",
};

/** Accent border-bottom for the header, drives the section h3 underline
 *  inside the modal body as well. */
const KIND_ACCENT_BORDER: Record<CardKind, string> = {
  khutbah: "border-emerald-200",
  kultum: "border-orange-200",
  kajian: "border-rose-200",
  kisah: "border-indigo-200",
  home: "border-amber-200",
  content: "border-sky-200",
  genz: "border-violet-200",
  action: "border-teal-200",
  "artikel-1": "border-emerald-200",
  "artikel-2": "border-emerald-200",
  "artikel-3": "border-emerald-200",
  "artikel-4": "border-emerald-200",
  "tafsir-1": "border-sky-200",
  "tafsir-2": "border-sky-200",
  "tafsir-3": "border-sky-200",
  "tafsir-4": "border-sky-200",
};

/** Blockquote palette per card kind — matches the section accent so a
 *  hadith inside the khutbah modal reads emerald, inside a Gen Z guide
 *  reads violet, etc. */
const KIND_QUOTE: Record<CardKind, { bg: string; border: string; icon: string }> = {
  khutbah: { bg: "bg-emerald-50/70", border: "border-emerald-400", icon: "text-emerald-500" },
  kultum: { bg: "bg-orange-50/70", border: "border-orange-400", icon: "text-orange-500" },
  kajian: { bg: "bg-rose-50/70", border: "border-rose-400", icon: "text-rose-500" },
  kisah: { bg: "bg-indigo-50/70", border: "border-indigo-400", icon: "text-indigo-500" },
  home: { bg: "bg-amber-50/70", border: "border-amber-400", icon: "text-amber-500" },
  content: { bg: "bg-sky-50/70", border: "border-sky-400", icon: "text-sky-500" },
  genz: { bg: "bg-violet-50/70", border: "border-violet-400", icon: "text-violet-500" },
  action: { bg: "bg-teal-50/70", border: "border-teal-400", icon: "text-teal-500" },
  "artikel-1": { bg: "bg-emerald-50/70", border: "border-emerald-400", icon: "text-emerald-500" },
  "artikel-2": { bg: "bg-emerald-50/70", border: "border-emerald-400", icon: "text-emerald-500" },
  "artikel-3": { bg: "bg-emerald-50/70", border: "border-emerald-400", icon: "text-emerald-500" },
  "artikel-4": { bg: "bg-emerald-50/70", border: "border-emerald-400", icon: "text-emerald-500" },
  "tafsir-1": { bg: "bg-sky-50/70", border: "border-sky-400", icon: "text-sky-500" },
  "tafsir-2": { bg: "bg-sky-50/70", border: "border-sky-400", icon: "text-sky-500" },
  "tafsir-3": { bg: "bg-sky-50/70", border: "border-sky-400", icon: "text-sky-500" },
  "tafsir-4": { bg: "bg-sky-50/70", border: "border-sky-400", icon: "text-sky-500" },
};

/**
 * Strip the optional `— "Specific Topic Title"` suffix from a deliverable
 * H3 heading, leaving just the category label. The card grid shows only
 * the category ("Khutbah Jumat", "Kajian Majelis Taklim", "Aksi Sosial
 * & Khidmah Umat") because the per-edition topic title is shown in the
 * modal + the dedicated page header below. Older briefings (no suffix)
 * round-trip unchanged.
 *
 * Examples:
 *   `Khutbah Jumat — "Adil dan Ihsan: Dua Sayap..."` → `Khutbah Jumat`
 *   `Kajian Majelis Taklim — "Nabi Syu'aib..."` → `Kajian Majelis Taklim`
 *   `Kisah Pendek` → `Kisah Pendek` (no suffix, unchanged)
 *   `Aksi Sosial & Khidmah Umat` → `Aksi Sosial & Khidmah Umat`
 *
 * Handles both em-dash (—) and en-dash (–) separators; tolerates straight
 * vs curly quotes around the topic title.
 */
function cardLabelFor(heading: string): string {
  // Split on " — " or " – " (with surrounding spaces so a name like
  // "Aksi Sosial & Khidmah Umat" — which has no separator — passes
  // through untouched).
  const idx = heading.search(/\s+[—–]\s+/);
  if (idx === -1) return heading.trim();
  const prefix = heading.slice(0, idx).trim();
  // Fiqh / Tafsir articles: "Artikel 2" / "Tafsir 2" alone says nothing
  // — surface the punchy per-issue title on the card instead (quotes
  // stripped); the "Artikel N" / "Tafsir N" category still shows via
  // the numbered icon + modal header.
  if (/^(?:artikel|tafsir)\s*[1-4]$/i.test(prefix)) {
    const title = heading.slice(idx).replace(/^\s+[—–]\s+/, "").trim();
    return title.replace(/^["\u201C]|["\u201D]$/g, "").trim() || prefix;
  }
  return prefix;
}

/**
 * Pattern-match a markdown ### heading to one of the 6 known card kinds.
 * Tolerant of language (id/en) and minor wording variation so the prompt
 * doesn't have to land the exact text every time. Returns null when no
 * pattern matches — in that case we still render the card, just without
 * an icon/meta override.
 */
function classifyHeading(heading: string): CardKind | null {
  // Strip the quote-title part ("Kultum — 'Allah Pengajar, Rumah
  // Madrasah Pertama'" → "Kultum") so a section's thematic title
  // can't accidentally match another section's keyword. Real bug
  // 2026-06-19 in the parallel matcher (briefing-data.ts
  // extractDeliverableSection): the Kultum H3 above contained
  // "Rumah" in the title and was matched as the "home" deliverable
  // when /d/{slug}/home was resolved. classifyHeading wasn't bitten
  // in that exact case (kultum check is first), but the same class
  // of bug threatens every later matcher, so strip here too.
  const sectionName = (() => {
    const m = heading.match(/^(.+?)\s+[—–-]\s+/);
    return (m ? m[1] : heading).trim();
  })();
  const lower = sectionName.toLowerCase();
  // Fiqh articles first: "Artikel N — \"…\"" → slug-shaped kind so the
  // deep-link/share/PDF URLs carry the article number.
  const artikelMatch = lower.match(/^artikel\s*([1-4])\b/);
  if (artikelMatch) return `artikel-${artikelMatch[1]}` as CardKind;
  // Tafsir articles: "Tafsir N — \"…\"" → slug-shaped kind so the
  // deep-link/share/PDF URLs carry the article number.
  const tafsirMatch = lower.match(/^tafsir\s*([1-4])\b/);
  if (tafsirMatch) return `tafsir-${tafsirMatch[1]}` as CardKind;
  // Kultum BEFORE khutbah: a heading like "Kultum Jumat" would otherwise
  // match /khutbah/... wait, it wouldn't share that root. But ordering
  // before khutbah is still defensive against future "Khutbah Singkat /
  // Kultum" hybrid labels the LLM might emit.
  if (lower.includes("kultum") || lower.includes("short talk")) return "kultum";
  if (lower.includes("khutbah") || lower.includes("friday")) return "khutbah";
  // Mahasiswa / Gen Z must be checked BEFORE kajian — the LLM sometimes
  // generates "### Kajian Mahasiswa: ..." which would otherwise match the
  // kajian (ibu-ibu/majelis) slot first and dedupe-drop the genz card.
  if (
    lower.includes("mahasiswa") ||
    lower.includes("kampus") ||
    lower.includes("campus") ||
    lower.includes("gen z") ||
    lower.includes("gen-z") ||
    lower.includes("reaching gen")
  )
    return "genz";
  // Kisah BEFORE kajian: "Kisah dari Hadits" doesn't include "kajian"
  // but defensive ordering protects against "Kajian Kisah..." mash-ups.
  if (lower.includes("kisah") || lower.includes("story from")) return "kisah";
  if (lower.includes("kajian") || lower.includes("majelis")) return "kajian";
  if (
    lower.includes("rumah") ||
    lower.includes("home") ||
    lower.includes("teaching at")
  )
    return "home";
  if (
    lower.includes("konten") ||
    lower.includes("content creator") ||
    lower.includes("digital content") ||
    lower.includes("kreator")
  )
    return "content";
  if (
    lower.includes("aksi") ||
    lower.includes("khidmah") ||
    lower.includes("ummah") ||
    lower.includes("social action") ||
    lower.includes("service to")
  )
    return "action";
  return null;
}

/**
 * Strip markdown markers + collapse whitespace so we can build a clean
 * preview string for the card. Not a perfect markdown→text converter —
 * we just want a 100-150 char teaser.
 */
function previewOf(body: string, maxChars = 160): string {
  const stripped = body
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/`(.+?)`/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/\[(.+?)\]\(.+?\)/g, "$1")
    .replace(/\n+/g, " ")
    .trim();
  if (stripped.length <= maxChars) return stripped;
  return stripped.slice(0, maxChars).trimEnd() + "…";
}

/**
 * Split the Section 4 markdown into the intro paragraph(s) above the first
 * `### h3` heading and the deliverable cards below it. Each card captures
 * everything between its h3 line and the next h3 line. The parent `##`
 * heading line itself is stripped (the section heading is rendered by the
 * outer `<BriefingNarrative>` via the markdown route — this component only
 * handles what comes AFTER it).
 */
function parseSection4(md: string): { intro: string; cards: DeliverableCard[] } {
  const lines = md.split("\n");
  // Drop the leading `## …` heading line if it leaked in.
  let start = 0;
  if (lines[0]?.startsWith("## ")) start = 1;

  // Find all h3 indices.
  const h3Indices: number[] = [];
  for (let i = start; i < lines.length; i++) {
    if (lines[i].startsWith("### ")) h3Indices.push(i);
  }

  if (h3Indices.length === 0) {
    return { intro: lines.slice(start).join("\n").trim(), cards: [] };
  }

  const intro = lines.slice(start, h3Indices[0]).join("\n").trim();
  const cards: DeliverableCard[] = [];
  for (let i = 0; i < h3Indices.length; i++) {
    const headingLine = lines[h3Indices[i]];
    const bodyStart = h3Indices[i] + 1;
    const bodyEnd = h3Indices[i + 1] ?? lines.length;
    const heading = headingLine.replace(/^###\s+/, "").trim();
    const body = lines.slice(bodyStart, bodyEnd).join("\n").trim();
    cards.push({
      kind: classifyHeading(heading),
      heading,
      body,
    });
  }
  return { intro, cards };
}

/**
 * Card grid + modal. Consumes the raw Section 4 markdown (no `##` heading);
 * caller renders the section heading via its normal markdown path so the
 * BriefTOC anchor stays in place.
 *
 * `initialDeliverable` is the URL-slug variant of `CardKind` (kebab-stable
 * across locales). When set on mount, we open that modal immediately —
 * supports deep-link URLs like `/briefings/[id]/khutbah`. Card click
 * pushes the matching slug into the URL; close pops back to `briefBasePath`.
 */
export function BriefDeliverableCards({
  section4Markdown,
  labels,
  briefBasePath,
  initialDeliverable,
  routeOnOpen = true,
}: {
  section4Markdown: string;
  labels: Labels;
  /** Path of the brief detail route — e.g. `/briefings/2026-05-22-all`.
   *  Still used to build share + PDF URLs for the modal even when
   *  `routeOnOpen` is false. */
  briefBasePath: string;
  initialDeliverable?: CardKind | null;
  /** When true (default), opening a card pushes `${briefBasePath}/${kind}`
   *  to the URL so the back button closes the modal and the deep-link
   *  is shareable. Set false on surfaces that just want the modal
   *  in-place (e.g. the dashboard kit-tab usage, where pushing the URL
   *  would navigate the user away to the briefing detail route). */
  routeOnOpen?: boolean;
}) {
  const router = useRouter();
  // Locale-prefix the raw /d/ + /m/ anchors (they're plain <a
  // target="_blank">, outside the i18n <Link> layer). Without the
  // prefix every click costs a 307 redirect from the locale proxy —
  // and redirect + target="_blank" is mishandled by some in-app
  // browsers/popup blockers (reported as "Kunjungi halaman doesn't
  // load", 2026-07-07). Direct URLs remove the hop entirely.
  const locale = useLocale();
  const { intro, cards } = parseSection4(section4Markdown);

  // Order cards by KIND_ORDER so the grid is predictable even if the LLM
  // shuffles. Unknown-kind cards land at the end in their original order.
  const orderedCards: DeliverableCard[] = (() => {
    const byKind: Partial<Record<CardKind, DeliverableCard>> = {};
    const unknown: DeliverableCard[] = [];
    for (const c of cards) {
      if (c.kind && !byKind[c.kind]) byKind[c.kind] = c;
      else if (!c.kind) unknown.push(c);
    }
    const out: DeliverableCard[] = [];
    for (const k of KIND_ORDER) {
      if (byKind[k]) out.push(byKind[k]!);
    }
    out.push(...unknown);
    return out;
  })();

  // Initial open index — driven by `initialDeliverable` (deep link).
  // Computed once via the useState initializer so it doesn't trigger a
  // setState-in-effect cascade. Subsequent opens/closes flow through
  // user interactions (`onOpenCard` / `onCloseModal`).
  const [openIndex, setOpenIndex] = useState<number | null>(() => {
    if (!initialDeliverable) return null;
    const idx = orderedCards.findIndex((c) => c.kind === initialDeliverable);
    return idx >= 0 ? idx : null;
  });

  const onOpenCard = (i: number) => {
    setOpenIndex(i);
    if (!routeOnOpen) return;
    const kind = orderedCards[i]?.kind;
    if (kind) {
      // Push (not replace) so back-button closes the modal.
      router.push(`${briefBasePath}/${kind}`, { scroll: false });
    }
  };

  const onCloseModal = () => {
    setOpenIndex(null);
    if (!routeOnOpen) return;
    // Replace so the URL change doesn't pile a history entry on top of
    // the open-modal entry — the user-experience-correct stack is:
    //   /brief/[id]  →  /brief/[id]/khutbah  →  (close)  →  /brief/[id]
    router.replace(briefBasePath, { scroll: false });
  };

  return (
    <>
      {intro && (
        <p className="mt-2 text-pretty text-sm leading-relaxed text-slate-600">
          {intro}
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {orderedCards.map((card, i) => {
          const briefSlug = briefBasePath.replace(
            /^\/?(?:[a-z]{2}\/)?(?:insights\/brief|briefings)\//,
            "",
          );
          // Mahasiswa (genz) lives on its own canonical /m/{slug} URL
          // — that's where the discussion section + other-rooms rail
          // are mounted. Skip /d/.../genz to avoid the redirect hop.
          const shareUrl = !card.kind
            ? null
            : card.kind === "genz"
              ? `/${locale}/m/${briefSlug}`
              : `/${locale}/d/${briefSlug}/${card.kind}`;
          const pdfUrl = !card.kind
            ? null
            : card.kind === "genz"
              ? `/api/m/${briefSlug}/pdf`
              : `/api/d/${briefSlug}/${card.kind}/pdf`;
          return (
            <DeliverableCardTile
              key={`${card.heading}-${i}`}
              card={card}
              openLabel={labels.open}
              onOpen={() => onOpenCard(i)}
              shareUrl={shareUrl}
              pdfUrl={pdfUrl}
            />
          );
        })}
      </div>
      {openIndex !== null && orderedCards[openIndex] && (() => {
        const openCard = orderedCards[openIndex];
        const briefSlug = briefBasePath.replace(
          /^\/?(?:[a-z]{2}\/)?(?:insights\/brief|briefings)\//,
          "",
        );
        const modalPageUrl = !openCard.kind
          ? null
          : openCard.kind === "genz"
            ? `/${locale}/m/${briefSlug}`
            : `/${locale}/d/${briefSlug}/${openCard.kind}`;
        const modalPdfUrl = !openCard.kind
          ? null
          : openCard.kind === "genz"
            ? `/api/m/${briefSlug}/pdf`
            : `/api/d/${briefSlug}/${openCard.kind}/pdf`;
        return (
          <DeliverableModal
            card={openCard}
            labels={labels}
            onClose={onCloseModal}
            pdfUrl={modalPdfUrl}
            pageUrl={modalPageUrl}
          />
        );
      })()}
    </>
  );
}

function DeliverableCardTile({
  card,
  openLabel,
  onOpen,
  shareUrl,
  pdfUrl,
}: {
  card: DeliverableCard;
  openLabel: string;
  onOpen: () => void;
  shareUrl: string | null;
  pdfUrl: string | null;
}) {
  const Icon = card.kind ? KIND_ICON[card.kind] : BookOpen;
  const tone = card.kind
    ? KIND_TONE[card.kind]
    : "from-slate-50 to-white ring-slate-200/60";
  const iconTone = card.kind
    ? KIND_ICON_TONE[card.kind]
    : "bg-slate-100 text-slate-700";

  // Card body is the open trigger (div + role=button) so we can nest a
  // real <button> for Share without violating button-in-button rules.
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`group relative flex cursor-pointer flex-col gap-3 rounded-2xl bg-gradient-to-br p-4 text-left ring-1 shadow-sm transition hover:shadow-md hover:ring-emerald-300 sm:p-5 ${tone}`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconTone}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <h3 className="min-w-0 flex-1 text-balance text-base font-semibold leading-tight text-slate-900 sm:text-[17px]">
          {cardLabelFor(card.heading)}
        </h3>
      </div>
      <p className="text-pretty text-[13px] leading-relaxed text-slate-600">
        {previewOf(card.body, 160)}
      </p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 transition group-hover:gap-1.5">
          {openLabel}
          <span aria-hidden>→</span>
        </span>
        <div className="flex items-center gap-1.5">
          {pdfUrl && <CardDownloadButton url={pdfUrl} />}
          {shareUrl && (
            <CardShareButton url={shareUrl} title={card.heading} />
          )}
        </div>
      </div>
    </div>
  );
}

function CardDownloadButton({ url }: { url: string }) {
  return (
    <a
      href={url}
      download
      onClick={(e) => e.stopPropagation()}
      aria-label="Download PDF"
      className="inline-flex h-7 items-center gap-1 rounded-full border border-slate-200 bg-white/90 px-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-white"
    >
      <Download className="h-3 w-3" />
      PDF
    </a>
  );
}

function CardShareButton({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label="Share"
      onClick={async (e) => {
        // Don't bubble — the surrounding card div opens the modal on click.
        e.stopPropagation();
        const fullUrl =
          typeof window !== "undefined"
            ? new URL(url, window.location.origin).toString()
            : url;
        if (navigator.share) {
          try {
            await navigator.share({ title, url: fullUrl });
            track("share", "device");
            return;
          } catch {
            /* user cancel — fall through to clipboard */
          }
        }
        if (navigator.clipboard?.writeText) {
          try {
            await navigator.clipboard.writeText(fullUrl);
          } catch {
            /* permission denied */
          }
        }
        setCopied(true);
        track("copy", "link");
        window.setTimeout(() => setCopied(false), 1800);
      }}
      className="inline-flex h-7 items-center gap-1 rounded-full border border-slate-200 bg-white/90 px-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-white"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-600" />
          Copied!
        </>
      ) : (
        <>
          <Share2 className="h-3 w-3" />
          Share
        </>
      )}
    </button>
  );
}

/**
 * Focus-mode modal. Bottom-sheet on mobile, centered card on desktop.
 *  - Esc + click-outside close
 *  - Body scroll locked while open
 *  - Per-modal Copy (text-stripped) / Download (PDF) / Print buttons
 *  - Download now points at the server-side Puppeteer PDF route so the
 *    file lands as a properly-formatted A4 doc instead of raw .md.
 *  - Print uses CSS to hide the rest of the page (see globals.css block
 *    on `.printing-deliverable`).
 */
function DeliverableModal({
  card,
  labels,
  onClose,
  pdfUrl,
  pageUrl,
}: {
  card: DeliverableCard;
  labels: Labels;
  onClose: () => void;
  /** Server PDF endpoint for this deliverable. When null (card has no
   *  recognized kind) we fall back to a client-side .md blob — same
   *  behavior as before the PDF route existed. */
  pdfUrl: string | null;
  /** Public standalone share page at /d/{slug}/{kind}. Surfaced as the
   *  "Kunjungi halaman" toolbar button so a viewer can jump from the
   *  modal to the magazine-style standalone page. Null when the card
   *  has no recognized kind (no dedicated page to link to). */
  pageUrl: string | null;
}) {
  const [copyOk, setCopyOk] = useState(false);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const fullText = `# ${card.heading}\n\n${card.body}`;

  function handleCopy() {
    // navigator.clipboard isn't available in old/insecure contexts; the
    // textarea fallback covers those edge cases.
    const stripped = card.body
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\*(.+?)\*/g, "$1")
      .replace(/`(.+?)`/g, "$1")
      .replace(/^>\s?/gm, "");
    const text = `${card.heading}\n\n${stripped}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {
        /* ignore */
      }
      document.body.removeChild(ta);
    }
    setCopyOk(true);
    track("copy", "text");
    window.setTimeout(() => setCopyOk(false), 1800);
  }

  function handleDownload() {
    // PDF path (preferred) — server-rendered A4 portrait via the
    // Puppeteer route that already serves the /d/{slug}/{deliverable}
    // share pages.
    if (pdfUrl) {
      track("download", fileKind(pdfUrl));
      window.location.href = pdfUrl;
      return;
    }
    // Fallback for cards whose heading didn't classify into a known
    // kind — keep the original .md blob download so the user still
    // gets a file rather than a broken button.
    const slug = card.heading
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60);
    const blob = new Blob([fullText], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${slug || "deliverable"}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handlePrint() {
    // Print CSS in globals.css hides everything except `.deliverable-printable`
    // when the body has `printing-deliverable` class. We set it before print
    // and clear after the print dialog closes (`onafterprint` event).
    document.body.classList.add("printing-deliverable");
    const cleanup = () => {
      document.body.classList.remove("printing-deliverable");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup);
    window.print();
  }

  // Portal target — defensive `typeof` guard for the SSR pass (the modal
  // is gated on `openIndex !== null` which is always null on first render,
  // so this branch shouldn't actually fire server-side, but keeps the
  // component safe to import in server-rendered trees).
  if (typeof document === "undefined") return null;

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={card.heading}
      className="deliverable-print-root fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 backdrop-blur-sm sm:items-center"
    >
      {/* Click-outside layer — separate button so the dialog content
          doesn't accidentally capture clicks inside it. */}
      <button
        type="button"
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 cursor-default"
      />
      <div
        className="deliverable-printable relative flex h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:h-[88dvh] sm:rounded-2xl"
      >
        {/* Top bar: title + close — tinted with the card's accent tone so
            the modal reads as a continuation of the card the user just
            clicked, not a generic dialog. */}
        <div
          className={`flex items-center justify-between gap-3 border-b-2 px-5 py-3.5 sm:px-6 ${
            card.kind ? KIND_HEADER_BG[card.kind] : "bg-white"
          } ${card.kind ? KIND_ACCENT_BORDER[card.kind] : "border-slate-200"}`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {card.kind && (
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${KIND_ICON_TONE[card.kind]}`}
              >
                {(() => {
                  const Icon = KIND_ICON[card.kind];
                  return <Icon className="h-4 w-4" />;
                })()}
              </span>
            )}
            <h2 className="truncate text-base font-bold text-slate-900 sm:text-lg">
              {card.heading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={labels.close}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-white hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body — tinted gradient backdrop per card kind, with
            a centered "paper" article surface so the content feels like
            a curated brief, not raw markdown. */}
        <div
          className={`flex-1 overflow-y-auto px-3 py-6 sm:px-6 sm:py-8 ${
            card.kind ? KIND_BODY_BG[card.kind] : "bg-slate-50/40"
          }`}
        >
          <article
            className={`mx-auto max-w-2xl rounded-2xl border bg-white px-5 py-6 text-pretty text-slate-800 shadow-sm sm:px-8 sm:py-9 ${
              card.kind ? KIND_ACCENT_BORDER[card.kind] : "border-slate-200"
            }`}
          >
            <ReactMarkdown
              components={makeModalMarkdownComponents(card.kind)}
            >
              {card.body}
            </ReactMarkdown>
          </article>
        </div>

        {/* Action bar */}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/60 px-5 py-3 sm:px-6">
          {pageUrl && (
            <a
              href={pageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {labels.visit}
            </a>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            {copyOk ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                {labels.copied}
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                {labels.copy}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            {labels.download}
          </button>
          {/* Per-deliverable "Unduh Flyer" button removed (2026-05-23) —
              the 4 wholistic flyers in BriefFlyerSection cover the share
              use case better. Resurrect from git history if needed. */}
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            {labels.print}
          </button>
        </div>
      </div>
    </div>
  );

  // Render into document.body via portal so the modal is a sibling of
  // the brief page rather than a deep descendant — required for the
  // `body.printing-deliverable > *:not(.deliverable-print-root)`
  // print-CSS rule that hides everything except the modal during a
  // per-deliverable print.
  return createPortal(modalNode, document.body);
}

/**
 * Same Arabic detection used by `BriefingNarrative` — fires on a
 * paragraph that's DOMINANTLY sacred-text (a standalone ayat / du'a /
 * dzikir), NOT prose that just quotes one inline. The bug we fixed
 * 2026-06-06: the old "≥10 Arabic chars → box" threshold matched the
 * khutbah opening "...izinkan khotib membuka khutbah dengan ayat
 * <Arabic ayat> — Allah berfirman..." (~70 Arabic chars in ~600 Latin
 * chars), turning Indonesian prose into a green du'a card AND
 * direction-flipping the whole paragraph (bidi reordered "Allah
 * berfirman" to appear AFTER the Arabic). The new rule requires the
 * Arabic to dominate ≥40% of the paragraph by non-whitespace char.
 */
function modalLooksLikeArabic(text: string): boolean {
  // Mirror BriefingNarrative.looksLikeArabicTransliteration — see that
  // function for full rationale. Box requires Arabic ≥40% of non-
  // whitespace AND Latin <15%; mixed-script paragraphs render as plain
  // prose so dir="rtl" doesn't bidi-flip the Indonesian portion.
  const arabicChars = text.match(/[؀-ۿݐ-ݿࢠ-ࣿ]/g);
  if (arabicChars && arabicChars.length >= 20) {
    const nonWhitespace = text.replace(/\s/g, "").length || 1;
    const arabicRatio = arabicChars.length / nonWhitespace;
    const latinChars = text.match(/[A-Za-z]/g);
    const latinRatio = (latinChars?.length ?? 0) / nonWhitespace;
    if (arabicRatio >= 0.4 && latinRatio < 0.15) return true;
  }

  if (text.length < 40) return false;
  const strong = /(allahumma|al[\s-]?ḥamdu|inna [aA]llaha|rabbana|subḥāna|wa[\s-]?ṣalli|allāhumma)/i;
  if (strong.test(text)) return true;
  const marks = text.match(/[āīūṣḍḥṭẓʿʾ]/g);
  if (!marks) return false;
  return marks.length / text.length >= 0.02;
}

function modalChildrenToString(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(modalChildrenToString).join("");
  if (
    children &&
    typeof children === "object" &&
    "props" in (children as object)
  ) {
    return modalChildrenToString(
      (children as { props: { children?: React.ReactNode } }).props.children,
    );
  }
  return "";
}

/**
 * Modal-specific markdown styling. Larger type than the brief body since
 * the modal is a focus surface. Takes the card's `kind` so blockquotes
 * and section headings inherit the card's accent color — a hadith inside
 * the Khutbah modal reads emerald, inside Gen Z reads violet, etc.
 */
function makeModalMarkdownComponents(kind: CardKind | null): Components {
  const quote = kind ? KIND_QUOTE[kind] : KIND_QUOTE.khutbah;
  const accentText = kind
    ? KIND_ICON_TONE[kind].replace("bg-", "text-").replace("-100", "-700").split(" ")[0]
    : "text-slate-700";
  const accentDot = kind
    ? KIND_ICON_TONE[kind].split(" ")[0].replace("-100", "-500")
    : "bg-slate-400";

  // First non-Arabic paragraph gets the "lead" treatment — slightly
  // bigger + a muted decorative bar so the reader's eye lands on the
  // article opening with weight.
  let isFirstPara = true;

  return {
    h1: ({ children }) => (
      <h1
        className={`mt-7 mb-4 text-balance text-2xl font-extrabold tracking-tight text-slate-900 first:mt-0 sm:text-3xl`}
      >
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2
        className={`group mt-8 mb-3 flex items-center gap-3 text-balance text-xl font-extrabold tracking-tight text-slate-900 first:mt-0 sm:text-2xl`}
      >
        <span
          aria-hidden
          className={`inline-block h-7 w-1.5 rounded-full ${accentDot}`}
        />
        <span>{children}</span>
      </h2>
    ),
    h3: ({ children }) => (
      <h3
        className={`mt-6 mb-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-extrabold uppercase tracking-[0.15em] ${accentText} ${
          kind ? KIND_ICON_TONE[kind] : "bg-slate-100"
        }`}
      >
        <span
          aria-hidden
          className={`inline-block h-1.5 w-1.5 rounded-full ${accentDot}`}
        />
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4
        className={`mt-6 mb-2 flex items-baseline gap-2.5 text-balance text-base font-bold tracking-tight text-slate-900 sm:text-[17px]`}
      >
        <span
          aria-hidden
          className={`inline-block h-2 w-2 shrink-0 rounded-full ${accentDot}`}
        />
        <span>{children}</span>
      </h4>
    ),
    p: ({ children }) => {
      const text = modalChildrenToString(children);
      if (modalLooksLikeArabic(text)) {
        const hasNativeArabic = /[؀-ۿݐ-ݿࢠ-ࣿ]/.test(text);
        return (
          <p
            dir={hasNativeArabic ? "rtl" : "ltr"}
            className={`my-5 rounded-2xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50/95 via-white to-teal-50/80 px-6 py-5 text-center font-arabic leading-[2] text-emerald-950 shadow-md sm:px-8 ${
              hasNativeArabic
                ? "text-[22px] sm:text-[26px]"
                : "text-base sm:text-[17px]"
            }`}
          >
            {children}
          </p>
        );
      }
      const lead = isFirstPara;
      isFirstPara = false;
      // Mixed-script paragraphs land here. wrapInlineArabic isolates
      // each Arabic run in a <bdi> + Amiri font so a 1-2-line Arabic
      // phrase mid-sentence reads as sacred text without flipping the
      // surrounding Indonesian into bidi-reordered jumble.
      const body = wrapInlineArabic(children);
      if (lead) {
        return (
          <p
            className={`relative mt-1 mb-4 pl-4 text-pretty text-[15px] leading-[1.85] text-slate-700 sm:text-base`}
          >
            <span
              aria-hidden
              className={`absolute left-0 top-1.5 bottom-1.5 w-1 rounded-full ${accentDot} opacity-60`}
            />
            {body}
          </p>
        );
      }
      return (
        <p className="mt-3 text-pretty leading-[1.78] text-slate-800">
          {body}
        </p>
      );
    },
    ul: ({ children }) => (
      <ul
        className={`mt-3 ml-1 list-disc space-y-2 pl-5 text-slate-800 marker:${accentDot.replace("bg-", "text-")}`}
      >
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="mt-3 ml-1 list-decimal space-y-2 pl-5 text-slate-800 marker:font-extrabold marker:text-slate-500">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="leading-[1.75] pl-1">{children}</li>,
    blockquote: ({ children }) => (
      <blockquote
        className={`relative my-5 rounded-2xl border-l-[5px] ${quote.border} ${quote.bg} px-6 py-4 pl-14 text-slate-700 shadow-sm`}
      >
        <Quote
          className={`absolute left-3.5 top-3.5 h-6 w-6 opacity-55 ${quote.icon}`}
          aria-hidden
        />
        <div className="text-[15px] leading-[1.7]">{children}</div>
      </blockquote>
    ),
    strong: ({ children }) => (
      <strong className="font-semibold text-slate-900">{children}</strong>
    ),
    em: ({ children }) => <em className="italic text-slate-700">{children}</em>,
    hr: () => (
      <div className="my-7 flex items-center gap-3">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-slate-300" />
        <span className={`inline-block h-1.5 w-1.5 rounded-full ${accentDot}`} />
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-300" />
      </div>
    ),
  };
}
