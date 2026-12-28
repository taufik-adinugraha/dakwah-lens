import { Fragment } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import {
  BarChart3,
  BookOpen,
  Compass,
  Flame,
  Quote,
  Sparkles,
} from "lucide-react";

import type { DaleelRef } from "@/db/schema";
import { wrapInlineArabic } from "@/lib/inline-arabic";
import type { BriefingNumbers } from "@/lib/briefing-numbers";
import { flyerVariantsIn } from "@/lib/flyer/content";
import { BriefDeliverableCards } from "./BriefDeliverableCards";
import {
  BriefNumbersInfographic,
  type NumbersLabels,
} from "./BriefNumbersInfographic";
import { BriefFlyerSection } from "./BriefFlyerSection";
import { DaleelChips } from "./DaleelChips";
import { MahasiswaPosterCard } from "./MahasiswaPosterCard";

/** Section 4 heading variants per language. Used to split the markdown
 *  body around the deliverable section so it renders as cards-and-modal
 *  instead of inline. Match is case-insensitive and tolerant of trailing
 *  punctuation but requires the exact phrase since the LLM is steered
 *  toward these exact section names by the prompt. */
const SECTION_4_HEADINGS_ID = ["strategi & aksi dakwah", "strategi dan aksi dakwah", "artikel fiqh pekan ini", "artikel tafsir pekan ini"];
const SECTION_4_HEADINGS_EN = ["da'wah strategies & actions", "dawah strategies & actions", "artikel fiqh pekan ini", "artikel tafsir pekan ini"];

/** The `## Pesan Flyer` / `## Flyer Messages` section is INPUT for the
 *  PNG flyer renderer (see `extractDedicatedFlyerMessage` in
 *  `flyer/content.ts`) — it should not also be rendered as plain
 *  markdown text in the briefing body, otherwise the same messages
 *  show twice (once as PNGs via `BriefFlyerSection`, once as text
 *  below). Strip it before any rendering. Case-insensitive H2 match;
 *  the section runs to EOF (the prompt puts it last). */
function stripFlyerMessagesSection(md: string): string {
  const lines = md.split("\n");
  const heading = /^##\s+(?:pesan\s+flyer|flyer\s+messages)\b/i;
  for (let i = 0; i < lines.length; i++) {
    if (heading.test(lines[i])) {
      return lines.slice(0, i).join("\n").replace(/\s+$/, "") + "\n";
    }
  }
  return md;
}

/** Split out `## Numerik & Tren Pekan Ini` / `## Numbers & Trends This
 *  Week` (heading line, its body, and what comes before/after) so the
 *  page can draw it as an infographic (owner 2026-11-25). Null when the
 *  section is absent. */
function splitNumbersSection(md: string): {
  before: string;
  heading: string;
  body: string;
  after: string;
} | null {
  const lines = md.split("\n");
  const start = lines.findIndex((l) =>
    /^##\s+(?:numerik\s*&\s*tren|numbers\s*&\s*trends)\b/i.test(l),
  );
  if (start === -1) return null;
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      end = i;
      break;
    }
  }
  return {
    before: lines.slice(0, start).join("\n"),
    heading: lines[start],
    body: lines.slice(start + 1, end).join("\n"),
    after: lines.slice(end).join("\n"),
  };
}

// NOTE: word-count annotations like `(2300-3200 kata)` / `(~80 kata)`
// are stripped at the data-access layer (`stripWordCountAnnotations`
// in @/lib/briefing-data) before the markdown ever reaches this
// component. We don't strip again here — single source of truth.

/**
 * Renders the AI-narrated weekly briefing.
 *
 * The LLM emits a 6-section markdown document (~1900-2300 words):
 *   1. Ringkasan Eksekutif / Executive Summary
 *   2. Numerik & Tren Pekan Ini / Numbers & Trends This Week
 *   3. Tema Utama & Pola Yang Muncul / Main Themes & Emerging Patterns
 *   4. Poin Kunci untuk Da'i Senior / Key Points for Senior Da'i
 *      — 4-6 bullets, each with **Masalah:** + **Aksi:**. Added
 *        2026-06-03 for readers who want bullets instead of prose.
 *   5. Strategi & Aksi Dakwah / Da'wah Strategies & Actions
 *      — has ### sub-headings per channel + audience + action:
 *        khutbah / kajian / pengajaran / kreator / Gen Z / aksi sosial
 *   6. Daleel & Sumber / Daleel & Sources
 *      — citations with > blockquote translation + 1-2 sentence context
 *
 * Replaced the 3-paragraph short-form renderer on 2026-05-21 after the
 * scenario-1 calibration test showed long-form names ~4× more specific
 * stories, identifies cross-topic patterns, and gives each da'wah surface
 * a distinct angle.
 *
 * Daleel chips render BELOW the markdown body as a supplemental
 * Arabic+modal interaction — the long-form's Section 5 already covers the
 * conceptual context per daleel, but the chips give users a way to read
 * the original Arabic + locale-switched translations.
 */
export function BriefingNarrative({
  text,
  daleelRefs,
  adhkarRefs,
  citedDaleelLabel,
  briefBasePath,
  briefId,
  deliverableLabels,
  initialDeliverable,
  locale,
  posterLabels,
  numbers,
  numbersLabels,
}: {
  text: string;
  /** The week's numbers from headline_stats (lib/briefing-numbers). When
   *  given with numbersLabels, the Numerik & Tren section is drawn as an
   *  infographic and its prose moves behind a "show as text" toggle. */
  numbers?: BriefingNumbers | null;
  numbersLabels?: NumbersLabels & { showText: string };
  daleelRefs: DaleelRef[] | null;
  /** Du'a / dzikir pool retrieved alongside the thematic daleel. The
   *  Du'a hero (Pesan Flyer 6; Flyer 5 too on older briefings) cites from this
   *  pool. Surfaced in the same "Dalil yang dirujuk" chip list as
   *  daleelRefs (de-duped by citation) so a reader can click any
   *  cited passage — thematic OR sunnah/du'a — from one place. */
  adhkarRefs?: DaleelRef[] | null;
  /** Header label for the collapsible daleel chips section below the
   *  narrative. Locale-aware via translations from parent. */
  citedDaleelLabel: string;
  /** Path of the brief detail route. When provided, Section 4 of the
   *  markdown is rendered as a card grid (BriefDeliverableCards) instead
   *  of inline scroll, with each ### h3 opening a focus modal. Omit on
   *  preview surfaces (e.g. /briefings hero) — there we want the plain
   *  inline render. */
  briefBasePath?: string;
  /** Brief slug (e.g. `2026-05-22-all`) — used to construct the
   *  per-deliverable flyer download URL. Required when `briefBasePath`
   *  is set. */
  briefId?: string;
  /** Localized strings for the card grid + modal toolbar. Required when
   *  `briefBasePath` is set. */
  deliverableLabels?: {
    open: string;
    copy: string;
    copied: string;
    download: string;
    print: string;
    flyer: string;
    visit: string;
    close: string;
  };
  /** Deep-link slug: opens the matching modal on mount. */
  initialDeliverable?:
    | "khutbah"
    | "kultum"
    | "kajian"
    | "kisah"
    | "artikel-1"
    | "artikel-2"
    | "artikel-3"
    | "artikel-4"
    | "tafsir-1"
    | "tafsir-2"
    | "tafsir-3"
    | "tafsir-4"
    | "home"
    | "content"
    | "genz"
    | "action"
    | null;
  /** Brief language; controls which Section 4 heading we look for. */
  locale?: string;
  /** Localized strings for the Mahasiswa bulletin-board poster card.
   *  Rendered between Section 4 cards and the share-flyer grid. */
  posterLabels?: {
    eyebrow: string;
    title: string;
    body: string;
    openLarge: string;
    download: string;
    downloadPdf: string;
    print: string;
    loading: string;
    close: string;
    show: string;
    hide: string;
  };
  /** @deprecated — was the inline "Nasihah" badge label for the old short
   *  format. Kept in the prop signature so existing callers don't break;
   *  long-form output uses native H2 headings now. */
  nasihahLabel?: string;
  // posterLabels is documented above; the trailing rest-of-shape closes here.
}) {
  // `## Pesan Flyer` is renderer input, not display content — see helper.
  const bodyForDisplay = stripFlyerMessagesSection(text);

  // Detect actual content language from the body, NOT from the locale.
  // EN generation paused 2026-05-23 → post-cutoff briefings fall back
  // to Indonesian summary_md when viewed under /en. If we use locale
  // alone, splitSection4 looks for English headings ("Da'wah Strategies
  // & Actions") and misses the Indonesian heading actually present
  // ("Strategi & Aksi Dakwah"), so the cards-and-modal layout never
  // fires on the EN locale page. Result: /en page renders a flat
  // markdown chapter instead of the rich deliverable grid.
  const contentIsEnglish = /(?:^|\n)##\s+(?:Da'wah|Dawah)\s+Strategies/i.test(
    bodyForDisplay,
  );

  // Try to split out Section 4 only when caller provides cards UI hooks.
  // Otherwise render the whole markdown inline (existing behavior for
  // preview surfaces and back-compat).
  const split =
    briefBasePath && deliverableLabels
      ? splitSection4(bodyForDisplay, contentIsEnglish)
      : null;

  // Article-only reserved tracks (Fiqh / Tafsir Pekan Ini) have a
  // "## Artikel … Pekan Ini" Section 4 and carry NO Mahasiswa poster or
  // share-flyer PNGs. The weekly track's Section 4 is "Strategi & Aksi
  // Dakwah". Gate the poster/flyer extras on this so article-only pages
  // don't show empty visual slots.
  const isArticleOnlyTrack =
    !!split?.section4HeadingLine &&
    /^\s*##\s+artikel\s+(fiqh|tafsir)\b/i.test(split.section4HeadingLine);

  // Markdown with the Numerik section drawn as an infographic when the
  // numbers are available; otherwise plain markdown, as before.
  const prose = (md: string) => {
    const ns = numbers && numbersLabels ? splitNumbersSection(md) : null;
    if (!ns) {
      return <ReactMarkdown components={makeMarkdownComponents()}>{md}</ReactMarkdown>;
    }
    return (
      <>
        <ReactMarkdown components={makeMarkdownComponents()}>{ns.before}</ReactMarkdown>
        <ReactMarkdown components={makeMarkdownComponents()}>{ns.heading}</ReactMarkdown>
        <BriefNumbersInfographic data={numbers!} labels={numbersLabels!} locale={locale ?? "id"} />
        <details className="group mt-4 print:hidden">
          <summary className="cursor-pointer select-none text-sm font-medium text-slate-500 hover:text-slate-800">
            {numbersLabels!.showText}
          </summary>
          <ReactMarkdown components={makeMarkdownComponents()}>{ns.body}</ReactMarkdown>
        </details>
        <div className="hidden print:block">
          <ReactMarkdown components={makeMarkdownComponents()}>{ns.body}</ReactMarkdown>
        </div>
        <ReactMarkdown components={makeMarkdownComponents()}>{ns.after}</ReactMarkdown>
      </>
    );
  };

  return (
    <div className="mt-5">
      <article className="text-pretty text-slate-800">
        {split ? (
          <>
            {prose(split.before)}
            {split.section4 && (
              <>
                <ReactMarkdown components={makeMarkdownComponents()}>
                  {split.section4HeadingLine}
                </ReactMarkdown>
                <BriefDeliverableCards
                  section4Markdown={split.section4Body}
                  labels={deliverableLabels!}
                  briefBasePath={briefBasePath!}
                  initialDeliverable={initialDeliverable ?? null}
                />
                {/* The Mahasiswa poster + share-ready flyer PNGs are
                    weekly-briefing deliverables. The article-only reserved
                    tracks (Fiqh / Tafsir Pekan Ini) carry neither — their
                    Section 4 is "## Artikel … Pekan Ini", not the weekly
                    "Strategi & Aksi Dakwah". Suppress both there so those
                    pages don't show an empty poster slot + flyer grid. */}
                {briefId && !isArticleOnlyTrack && (
                  <>
                    {/* Separator between the core deliverable cards and the
                        visual extras (Mahasiswa poster, share-ready flyers).
                        Audit 2026-05-26 P0 — without the dashed rule they
                        bled into the deliverable grid and looked like more
                        cards. */}
                    <hr
                      aria-hidden
                      className="my-10 border-t border-dashed border-slate-200"
                    />
                    {posterLabels && (
                      <MahasiswaPosterCard
                        briefId={briefId}
                        locale={locale ?? "id"}
                        labels={posterLabels}
                      />
                    )}
                    <BriefFlyerSection
                      briefId={briefId}
                      variants={flyerVariantsIn(text)}
                    />
                  </>
                )}
              </>
            )}
            <ReactMarkdown components={makeMarkdownComponents()}>
              {split.after}
            </ReactMarkdown>
          </>
        ) : (
          prose(bodyForDisplay)
        )}
      </article>

      {((daleelRefs && daleelRefs.length > 0) ||
        (adhkarRefs && adhkarRefs.length > 0)) && (
        <DaleelChips
          refs={mergeRefs(daleelRefs, adhkarRefs)}
          mode="cards"
          headerLabel={citedDaleelLabel}
        />
      )}
    </div>
  );
}

/**
 * Find Section 4 ("Strategi & Aksi Dakwah" / "Da'wah Strategies & Actions")
 * in the markdown and split into:
 *   - before: everything up to and including Section 3 + 5? actually up to but
 *     NOT including the Section 4 heading line.
 *   - section4HeadingLine: just the `## …` line (we still want it rendered
 *     as a normal h2 so the BriefTOC anchor remains intact).
 *   - section4Body: everything under Section 4 until the next `## ` heading.
 *   - after: everything from the next `## ` onward (Section 5).
 * Returns null if Section 4 isn't found — caller falls back to inline render.
 */
function splitSection4(
  text: string,
  isEnglish: boolean,
): {
  before: string;
  section4HeadingLine: string;
  section4Body: string;
  after: string;
  section4: boolean;
} | null {
  const lines = text.split("\n");
  const targets = isEnglish ? SECTION_4_HEADINGS_EN : SECTION_4_HEADINGS_ID;

  let s4Start = -1;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith("## ")) continue;
    const headingText = lines[i]
      .replace(/^##\s+/, "")
      .replace(/\s*\(.*\)\s*$/, "") // strip optional "(NNN kata)" trailer
      .trim()
      .toLowerCase();
    if (targets.some((t) => headingText.startsWith(t))) {
      s4Start = i;
      break;
    }
  }
  if (s4Start === -1) return null;

  // Find next ## after s4Start.
  let s4End = lines.length;
  for (let i = s4Start + 1; i < lines.length; i++) {
    if (lines[i].startsWith("## ")) {
      s4End = i;
      break;
    }
  }

  return {
    before: lines.slice(0, s4Start).join("\n"),
    section4HeadingLine: lines[s4Start],
    section4Body: lines.slice(s4Start + 1, s4End).join("\n"),
    after: lines.slice(s4End).join("\n"),
    section4: true,
  };
}

/**
 * Per-section visual themes — each ## h2 in the briefing gets a unique
 * accent color + lucide icon, so the long-form doc scans as a sequence
 * of color-coded chapters rather than one continuous grey block.
 * Match is case-insensitive substring against the heading text — accepts
 * both Indonesian and English wording.
 */
const SECTION_THEMES: Array<{
  match: RegExp;
  icon: typeof Sparkles;
  /** Tailwind classes for the icon container chip. */
  iconClass: string;
  /** Tailwind border-bottom class for the heading rule. */
  ruleClass: string;
  /** Tailwind background tint for blockquotes inside this section. */
  quoteBg: string;
  /** Tailwind border-left color for blockquotes inside this section. */
  quoteBorder: string;
}> = [
  {
    match: /ringkasan eksekutif|executive summary/i,
    icon: Sparkles,
    iconClass: "bg-emerald-100 text-emerald-700",
    ruleClass: "border-emerald-300",
    quoteBg: "bg-emerald-50/60",
    quoteBorder: "border-emerald-300",
  },
  {
    match: /numerik|numbers & trends|trends?/i,
    icon: BarChart3,
    iconClass: "bg-blue-100 text-blue-700",
    ruleClass: "border-blue-300",
    quoteBg: "bg-blue-50/60",
    quoteBorder: "border-blue-300",
  },
  {
    match: /tema utama|main themes/i,
    icon: Flame,
    iconClass: "bg-amber-100 text-amber-700",
    ruleClass: "border-amber-300",
    quoteBg: "bg-amber-50/60",
    quoteBorder: "border-amber-300",
  },
  {
    match: /artikel fiqh/i,
    icon: BookOpen,
    iconClass: "bg-emerald-100 text-emerald-700",
    ruleClass: "border-emerald-300",
    quoteBg: "bg-emerald-50/60",
    quoteBorder: "border-emerald-300",
  },
  {
    match: /strategi & aksi|strategies & actions/i,
    icon: Compass,
    iconClass: "bg-rose-100 text-rose-700",
    ruleClass: "border-rose-300",
    quoteBg: "bg-rose-50/60",
    quoteBorder: "border-rose-300",
  },
  {
    match: /daleel & sumber|daleel & sources/i,
    icon: BookOpen,
    iconClass: "bg-teal-100 text-teal-700",
    ruleClass: "border-teal-300",
    quoteBg: "bg-teal-50/60",
    quoteBorder: "border-teal-300",
  },
];

const DEFAULT_THEME = {
  icon: Sparkles,
  iconClass: "bg-slate-100 text-slate-700",
  ruleClass: "border-slate-300",
  quoteBg: "bg-slate-50/60",
  quoteBorder: "border-slate-300",
};

function themeForHeading(text: string) {
  for (const t of SECTION_THEMES) {
    if (t.match.test(text)) return t;
  }
  return DEFAULT_THEME;
}

/**
 * Heuristic — does this paragraph look like Arabic du'a / dhikr text
 * that deserves the centered Amiri "du'a card" treatment?
 *
 * Triggers when the paragraph is PREDOMINANTLY Arabic, not just when
 * it contains an inline citation. The earlier ≥10-char threshold (false
 * positive 2026-06-06) was boxing Indonesian prose paragraphs that
 * quoted one ayat inline — making khutbah body paragraphs render as
 * a stack of green du'a cards instead of flowing text.
 *
 * The two true-positive cases are:
 *   - Native Arabic-only blocks (khutbah opening hamdalah, closing
 *     du'a, ayat block in Section 5 "Dalil & Sumber") — Arabic should
 *     dominate the paragraph's non-whitespace characters.
 *   - Latin transliteration (legacy briefs pre-2026-05-23) — still
 *     allowed via the strong-token / diacritic-density path below.
 *
 * False positives are cheap (paragraph gets serif/Amiri); false
 * negatives mean a du'a renders as normal prose. Optimised for the
 * inline-citation-in-prose case.
 */
function looksLikeArabicTransliteration(text: string): boolean {
  // Native Arabic-script ratio test. Boxing requires Arabic to
  // dominate the paragraph — not just be present alongside Indonesian
  // prose. Two guards:
  //   1. Arabic share ≥40% of non-whitespace (lifted from raw count
  //      threshold to avoid boxing prose with one inline ayat).
  //   2. Latin share <15% of non-whitespace — without this, paragraphs
  //      that cram an Indonesian prose lead-in + standalone Arabic
  //      du'a (the Kultum closing was 49% Arabic / 49% Latin) still
  //      tripped #1 and got boxed, with `dir="rtl"` bidi-flipping the
  //      Indonesian portion into jumbled order. A mixed-script
  //      paragraph renders cleanly as plain prose; if the writer wants
  //      the box, they split the du'a into its own paragraph (a rule
  //      the briefing prompt now enforces).
  const arabicChars = text.match(/[؀-ۿݐ-ݿࢠ-ࣿ]/g);
  if (arabicChars && arabicChars.length >= 20) {
    const nonWhitespace = text.replace(/\s/g, "").length || 1;
    const arabicRatio = arabicChars.length / nonWhitespace;
    const latinChars = text.match(/[A-Za-z]/g);
    const latinRatio = (latinChars?.length ?? 0) / nonWhitespace;
    if (arabicRatio >= 0.4 && latinRatio < 0.15) return true;
  }

  if (text.length < 40) return false;
  // Strong tokens that almost guarantee a Latin-transliterated du'a.
  const strongTokens = /(allahumma|al[\s-]?ḥamdu|inna [aA]llaha|rabbana|subḥāna|wa[\s-]?ṣalli|allāhumma)/i;
  if (strongTokens.test(text)) return true;
  // Density check on long-vowel/diacritic marks for the legacy path.
  const marks = text.match(/[āīūṣḍḥṭẓʿʾ]/g);
  if (!marks) return false;
  return marks.length / text.length >= 0.02;
}

function childrenToString(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (typeof children === "number") return String(children);
  if (Array.isArray(children)) return children.map(childrenToString).join("");
  if (
    children &&
    typeof children === "object" &&
    "props" in (children as object)
  ) {
    return childrenToString(
      (children as { props: { children?: React.ReactNode } }).props.children,
    );
  }
  return "";
}

/**
 * Tailwind-class overrides per markdown element. The MARKDOWN_COMPONENTS
 * factory takes a "current section theme" ref so blockquotes can pick up
 * the active section's color. h2 mutates the theme as the doc unfolds.
 */
/** A number with its unit ("689 unggahan", "22,5%", "0,7 poin
 *  persentase"), bold in tabular figures so the summary's figures stand
 *  out (owner 2026-11-25). Dates and plain numbers are left alone. */
const NUMBER_WITH_UNIT =
  /(\d+(?:[.,]\d+)*\s?(?:%|persen\b|poin(?:\s+persentase)?\b|unggahan\b|posts?\b|percentage points?\b|points?\b))/gi;

function highlightNumbers(node: React.ReactNode): React.ReactNode {
  if (typeof node === "string") {
    const parts = node.split(NUMBER_WITH_UNIT);
    if (parts.length === 1) return node;
    return parts.map((part, i) =>
      i % 2 === 1 ? (
        <strong key={i} className="font-semibold tabular-nums text-slate-900">
          {part}
        </strong>
      ) : (
        part
      ),
    );
  }
  if (Array.isArray(node)) {
    return node.map((n, i) => <Fragment key={i}>{highlightNumbers(n)}</Fragment>);
  }
  return node;
}

function makeMarkdownComponents(): Components {
  // Mutable theme tracked across the markdown render. ReactMarkdown
  // renders elements in document order so this is safe — h2 sets the
  // theme, subsequent elements read it. Resets at the next h2.
  const themeRef = { current: DEFAULT_THEME as ReturnType<typeof themeForHeading> };
  // The current ## heading, so the summary's numbers can be highlighted.
  const sectionRef = { current: "" };

  return {
    h2: ({ children }) => {
      const text = childrenToString(children);
      const theme = themeForHeading(text);
      themeRef.current = theme;
      sectionRef.current = text;
      const Icon = theme.icon;
      return (
        <h2
          className={`mt-8 mb-3 flex items-center gap-2.5 border-b-2 pb-2 text-balance text-lg font-bold tracking-tight text-slate-900 first:mt-0 sm:text-xl ${theme.ruleClass}`}
        >
          <span
            className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${theme.iconClass}`}
          >
            <Icon className="h-4 w-4" />
          </span>
          <span className="flex-1">{children}</span>
        </h2>
      );
    },
    h3: ({ children }) => (
      <h3 className="mt-5 mb-1 text-balance text-sm font-semibold uppercase tracking-wider text-slate-700 sm:text-[15px]">
        {children}
      </h3>
    ),
    p: ({ children }) => {
      const text = childrenToString(children);
      if (looksLikeArabicTransliteration(text)) {
        // Native Arabic gets RTL + bigger Amiri so the harakat are
        // legible; Latin transliteration uses the same card but LTR
        // and smaller. Detection via the same Arabic Unicode test
        // we used in `looksLikeArabicTransliteration`.
        const hasNativeArabic = /[؀-ۿݐ-ݿࢠ-ࣿ]/.test(text);
        return (
          <p
            dir={hasNativeArabic ? "rtl" : "ltr"}
            className={`my-4 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-teal-50/60 px-5 py-4 text-center font-arabic leading-[2] text-emerald-950 shadow-sm sm:px-7 ${
              hasNativeArabic
                ? "text-[20px] sm:text-[22px]"
                : "text-[15px] sm:text-base"
            }`}
          >
            {children}
          </p>
        );
      }
      // Mixed-script paragraphs (prose + inline Arabic phrase) fall
      // through to here. wrapInlineArabic isolates each Arabic run in
      // a <bdi> so the surrounding Indonesian doesn't bidi-flip.
      return (
        <p className="mt-2 text-pretty leading-relaxed text-slate-700">
          {/ringkasan eksekutif|executive summary/i.test(sectionRef.current)
            ? highlightNumbers(wrapInlineArabic(children))
            : wrapInlineArabic(children)}
        </p>
      );
    },
    ul: ({ children }) => (
      <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-700">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-slate-700">
        {children}
      </ol>
    ),
    li: ({ children }) => <li className="leading-relaxed">{children}</li>,
    blockquote: ({ children }) => {
      const t = themeRef.current;
      return (
        <blockquote
          className={`relative my-3 rounded-xl border-l-4 ${t.quoteBorder} ${t.quoteBg} px-5 py-3 pl-12 text-slate-700`}
        >
          <Quote
            className={`absolute left-3 top-3 h-5 w-5 ${t.iconClass.replace(/bg-\S+\s*/, "").replace("-100", "-500")} opacity-50`}
            aria-hidden
          />
          {children}
        </blockquote>
      );
    },
    // Key phrases the writer bolded show in the brand green (owner
    // 2026-11-25); bullet labels ("**Masalah:**", "**Aksi:**") stay ink.
    strong: ({ children }) => (
      <strong
        className={`font-semibold ${
          /:\s*$/.test(childrenToString(children)) ? "text-slate-900" : "text-emerald-800"
        }`}
      >
        {children}
      </strong>
    ),
    em: ({ children }) => <em className="italic text-slate-700">{children}</em>,
    a: ({ href, children }) => (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-emerald-700 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-900"
      >
        {children}
      </a>
    ),
    hr: () => (
      <hr className="my-6 border-0 border-t border-dashed border-slate-300" />
    ),
  };
}

/** Merge the thematic daleel pool + the adhkar (du'a / sunnah) pool
 *  into a single chip list for "Dalil yang dirujuk · klik untuk
 *  membaca". De-duped by citation (case-insensitive, punctuation-
 *  tolerant) so an entry that happens to land in both pools shows up
 *  once — thematic pool wins ordering. Stable ordering: thematic
 *  entries first in their original sequence, then adhkar entries
 *  that didn't already appear. */
function mergeRefs(
  daleel: DaleelRef[] | null | undefined,
  adhkar: DaleelRef[] | null | undefined,
): DaleelRef[] {
  const out: DaleelRef[] = [];
  const seen = new Set<string>();
  const key = (r: DaleelRef) =>
    r.citation.toLowerCase().replace(/\s+/g, " ").replace(/[.,;:]+/g, "").trim();
  for (const r of daleel ?? []) {
    const k = key(r);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  for (const r of adhkar ?? []) {
    const k = key(r);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(r);
  }
  return out;
}
