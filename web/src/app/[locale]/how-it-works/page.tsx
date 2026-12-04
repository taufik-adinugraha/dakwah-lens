import { ForestWash } from "@/components/ForestWash";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, ArrowUpRight, ExternalLink, GitBranch, Info, ShieldCheck } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { localeAlternates } from "@/lib/seo";

const GITHUB_URL = "https://github.com/taufik-adinugraha/dakwah-lens";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/how-it-works">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "HowItWorks" });
  return {
    title: t("page_title"),
    alternates: localeAlternates({ locale, canonicalPath: "/how-it-works" }),
  };
}

export default async function HowItWorksPage({
  params,
}: PageProps<"/[locale]/how-it-works">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("HowItWorks");

  return (
    <div className="relative isolate overflow-hidden bg-paper font-body text-ink">
      <ForestWash />
      <Hero t={t} />
      <TLDR t={t} />
      <StackGrid t={t} />
      <SystemDiagram t={t} />
      <IngestionPipeline t={t} />
      <DiscoveryStrategy t={t} />
      <PlatformStrategy t={t} />
      <InsightsBriefingPipeline t={t} locale={locale} />
      <BriefPipeline t={t} />
      <ModelsTable t={t} />
      <MonthlyCost t={t} />
      <KitabCorpus t={t} />
      <Observability t={t} />
      <Tradeoffs t={t} />
      <Repo t={t} />
    </div>
  );
}

type T = Awaited<ReturnType<typeof getTranslations<"HowItWorks">>>;

function Hero({ t }: { t: T }) {
  return (
    <section className="pt-16 pb-12 sm:pt-24 sm:pb-16">
      <div className="mx-auto max-w-3xl px-6 text-center">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink-faint">
          {t("badge")}
        </p>
        <h1 className="mt-6 text-balance font-display text-[clamp(2.25rem,5vw,3.5rem)] font-medium leading-[1.1] tracking-[-0.02em] text-ink">
          {t("hero_title")}
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-[1.7] text-ink-muted sm:text-lg">
          {t("hero_subtitle")}
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-forest px-6 text-sm font-semibold text-paper transition hover:bg-forest-hover"
          >
            <GithubIcon className="h-4 w-4" />
            {t("hero_cta_github")}
            <ExternalLink className="h-3.5 w-3.5 opacity-70" />
          </a>
          <Link
            href="/"
            className="inline-flex h-11 items-center text-sm font-semibold text-ink-muted transition hover:text-ink"
          >
            {t("hero_cta_back")}
          </Link>
        </div>
      </div>
    </section>
  );
}

function TLDR({ t }: { t: T }) {
  return (
    <section className="border-t border-hairline py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-6">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink-faint">
          {t("tldr_label")}
        </p>

        {/* Two facets: architecture + AI stack. Equal weight,
         * stacked on mobile, side-by-side on tablet+. */}
        <div className="mt-6 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          <TldrFacet label={t("tldr_arch_label")} body={t("tldr_arch_body")} />
          <TldrFacet label={t("tldr_ai_label")} body={t("tldr_ai_body")} />
        </div>

        {/* The credibility-anchor callout — visually distinct from the
         * facets above so the reader's eye locks on the daleel-retrieval
         * guarantee. Matches the green/ShieldCheck idiom used on the
         * /kitab and onboarding "we don't hallucinate" surfaces. */}
        <div className="mt-8 flex items-start gap-3 rounded-xl bg-forest-tint p-4 sm:p-5">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-forest">
              {t("tldr_trust_label")}
            </p>
            <p className="mt-1.5 text-pretty text-sm leading-[1.7] text-ink">
              {t("tldr_trust_body")}
            </p>
          </div>
        </div>

        <p className="mt-6 text-xs text-ink-faint">
          {t("tldr_license")}
        </p>
      </div>
    </section>
  );
}

function TldrFacet({ label, body }: { label: string; body: string }) {
  return (
    <div className="border-t border-hairline pt-4">
      <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink-faint">
        {label}
      </p>
      <p className="mt-2 text-pretty text-sm leading-[1.7] text-ink-muted">
        {body}
      </p>
    </div>
  );
}

function StackGrid({ t }: { t: T }) {
  const groups = [
    {
      id: "frontend",
      title: t("stack_frontend_title"),
      items: [
        { name: "Next.js 16", role: t("stack_frontend_nextjs") },
        { name: "React 19", role: t("stack_frontend_react") },
        { name: "Tailwind v4", role: t("stack_frontend_tailwind") },
        { name: "next-intl v4", role: t("stack_frontend_intl") },
        { name: "Auth.js v5", role: t("stack_frontend_auth") },
        { name: "Drizzle ORM", role: t("stack_frontend_drizzle") },
        { name: "lucide-react", role: t("stack_frontend_lucide") },
      ],
    },
    {
      id: "backend",
      title: t("stack_backend_title"),
      items: [
        { name: "FastAPI", role: t("stack_backend_fastapi") },
        { name: "SQLAlchemy 2.0", role: t("stack_backend_sqla") },
        { name: "Alembic", role: t("stack_backend_alembic") },
        { name: "Celery + Redis", role: t("stack_backend_celery") },
        { name: "uv (Astral)", role: t("stack_backend_uv") },
        { name: "Pydantic v2", role: t("stack_backend_pydantic") },
        { name: "structlog", role: t("stack_backend_structlog") },
      ],
    },
    {
      id: "data",
      title: t("stack_data_title"),
      items: [
        { name: "PostgreSQL 16", role: t("stack_data_pg") },
        { name: "Qdrant", role: t("stack_data_qdrant") },
        { name: "Redis", role: t("stack_data_redis") },
      ],
    },
    {
      id: "ai",
      title: t("stack_ai_title"),
      items: [
        { name: "OpenAI Embeddings", role: t("stack_ai_openai") },
        { name: "Anthropic Claude", role: t("stack_ai_anthropic") },
        { name: "Gemini 2.5 Pro", role: t("stack_ai_gemini") },
        { name: "trafilatura", role: t("stack_ai_trafilatura") },
      ],
    },
    {
      id: "infra",
      title: t("stack_infra_title"),
      items: [
        { name: "Docker Compose", role: t("stack_infra_docker") },
        { name: "IDCloudHost VPS", role: t("stack_infra_vps") },
        { name: "Resend", role: t("stack_infra_resend") },
        { name: "Apify", role: t("stack_infra_apify") },
        { name: "YouTube Data API v3", role: t("stack_infra_youtube") },
      ],
    },
  ];

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-6">
        <SectionHeader title={t("stack_title")} subtitle={t("stack_subtitle")} />
        <div className="mt-12">
          {groups.map((g) => (
            <div
              key={g.id}
              className="grid gap-3 border-t border-hairline py-7 sm:grid-cols-[200px_1fr] sm:gap-8"
            >
              <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink-faint">
                {g.title}
              </h3>
              {/* Grid (not flex) so wrapped names — e.g. "Gemini 2.5 Pro /
               * Flash-Lite" — keep the role column starting at the top of the row
               * instead of jumping to the first-line baseline. Column widths are
               * explicit so role text in every row starts at the same x-offset. */}
              <ul className="space-y-2.5 text-sm">
                {g.items.map((it) => (
                  <li
                    key={it.name}
                    className="grid gap-x-3 gap-y-0.5 sm:grid-cols-[12rem_1fr]"
                  >
                    <span className="font-mono text-xs font-semibold leading-snug text-ink">
                      {it.name}
                    </span>
                    <span className="leading-snug text-ink-muted">{it.role}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * System-level diagram — three tiers (client / app / data) connected by
 * thin hairline arrows. Built as nested grids + flexbox so it stays sharp at
 * any screen width (no SVG hand-positioning).
 */
function SystemDiagram({ t }: { t: T }) {
  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-6">
        <SectionHeader
          title={t("system_title")}
          subtitle={t("system_subtitle")}
        />

        <div className="mt-12 space-y-4">
          {/* Tier 1: clients */}
          <DiagramTier label={t("system_tier_client")}>
            <DiagramBox title={t("system_browser")} sub="Next.js SSR + RSC" />
            <DiagramBox title={t("system_celery_workers")} sub="Celery beat + worker" />
            <DiagramBox title={t("system_cli")} sub="uv run python -m api.scripts.*" />
          </DiagramTier>

          <Arrow />

          {/* Tier 2: app */}
          <DiagramTier label={t("system_tier_app")}>
            <DiagramBox title="Next.js Server Actions" sub={t("system_next_actions")} />
            <DiagramBox title="FastAPI" sub={t("system_fastapi")} />
          </DiagramTier>

          <Arrow />

          {/* Tier 3: data */}
          <DiagramTier label={t("system_tier_data")}>
            <DiagramBox title="PostgreSQL" sub={t("system_pg_role")} />
            <DiagramBox title="Qdrant" sub={t("system_qdrant_role")} />
            <DiagramBox title="Redis" sub={t("system_redis_role")} />
          </DiagramTier>

          <Arrow />

          {/* Tier 4: third-party */}
          <DiagramTier label={t("system_tier_external")}>
            <DiagramBox title="LLM providers" sub="OpenAI · Gemini · Anthropic" />
            <DiagramBox title={t("system_scrapers")} sub="YouTube API · RSS" />
            <DiagramBox title="Resend" sub={t("system_resend_role")} />
          </DiagramTier>
        </div>
      </div>
    </section>
  );
}

function DiagramTier({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-4">
      <span className="hidden w-32 shrink-0 text-right text-[10px] font-medium uppercase tracking-[0.2em] text-ink-faint sm:block">
        {label}
      </span>
      <div className="grid w-full gap-3 sm:grid-cols-3">{children}</div>
    </div>
  );
}

function DiagramBox({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="rounded-lg border border-hairline bg-white px-3 py-3 text-center">
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="mt-0.5 font-mono text-xs text-ink-muted">{sub}</p>
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex items-center justify-center" aria-hidden>
      <div className="h-5 w-px bg-hairline" />
    </div>
  );
}

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-balance font-display text-[clamp(1.6rem,3vw,2.25rem)] font-medium leading-[1.15] tracking-[-0.015em] text-ink">
        {title}
      </h2>
      <p className="mt-3 max-w-xl text-pretty text-sm leading-[1.7] text-ink-muted sm:text-base">
        {subtitle}
      </p>
    </div>
  );
}

/**
 * What is fetched TODAY, said where the page describes the scrapers
 * (operator 2026-10-13: "we will also disable X for now, and we need to
 * show the info in the web"). The page documents every scraper that
 * exists; this note says which of them run. Wording:
 * HowItWorks.ingest_status_note; the facts: lib/ingest-status.ts.
 */
function IngestStatusNote({ t }: { t: T }) {
  return (
    <div
      data-ingest-status=""
      className="mt-6 flex max-w-2xl items-start gap-3 rounded-xl border border-hairline bg-paper-deep/60 px-4 py-3 text-sm text-ink-muted sm:px-5 sm:py-4"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" />
      <p className="leading-relaxed">{t("ingest_status_note")}</p>
    </div>
  );
}

/**
 * Numbered editorial stage list — shared by the three pipeline sections
 * (ingestion, insights briefing, on-demand brief). Fraunces tabular
 * indices + hairline dividers instead of the old step-badge card grid.
 */
function StageList({
  stages,
}: {
  stages: Array<{ title: string; module: string; body: string }>;
}) {
  return (
    <ol className="mt-10">
      {stages.map((s, i) => (
        <li
          key={i}
          className="grid gap-2 border-t border-hairline py-6 sm:grid-cols-[56px_1fr] sm:gap-8"
        >
          <span className="font-display text-xl font-medium tabular-nums text-forest">
            {String(i + 1).padStart(2, "0")}
          </span>
          <div>
            <p className="font-display text-lg font-medium text-ink">
              {s.title}
            </p>
            <p className="mt-1 font-mono text-xs text-forest">
              {s.module}
            </p>
            <p className="mt-2 max-w-2xl text-pretty text-sm leading-[1.7] text-ink-muted">
              {s.body}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * Ingestion pipeline — flow of 5 stages. Each stage has the
 * specific code module noted in monospace so a reader can immediately go
 * read it.
 */
function IngestionPipeline({ t }: { t: T }) {
  const stages = [
    {
      title: t("ingest_stage_1_title"),
      module: "services/{apify,rss,youtube}.py",
      body: t("ingest_stage_1_body"),
    },
    {
      title: t("ingest_stage_2_title"),
      module: "services/normalizers.py",
      body: t("ingest_stage_2_body"),
    },
    {
      title: t("ingest_stage_3_title"),
      module: "services/claude_labels.py",
      body: t("ingest_stage_3_body"),
    },
    {
      title: t("ingest_stage_4_title"),
      module: "scripts/ingest.py → social_posts",
      body: t("ingest_stage_4_body"),
    },
    {
      title: t("ingest_stage_5_title"),
      module: "services/claude_recluster.py → topics",
      body: t("ingest_stage_5_body"),
    },
  ];

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-6">
        <SectionHeader
          title={t("ingest_title")}
          subtitle={t("ingest_subtitle")}
        />
        <IngestStatusNote t={t} />
        <StageList stages={stages} />

        <p className="mt-6 max-w-2xl text-pretty text-xs leading-relaxed text-ink-faint">
          {t("ingest_schedule_note")}
        </p>
      </div>
    </section>
  );
}

/* Discovery strategy: how keywords are picked. Sits between the
 * IngestionPipeline (which assumes you have a query) and BriefPipeline.
 * Two-entry layout because there are exactly two complementary layers —
 * curated rotation and the daily trending overlay. */
function DiscoveryStrategy({ t }: { t: T }) {
  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-6">
        <SectionHeader
          title={t("discovery_title")}
          subtitle={t("discovery_subtitle")}
        />
        <div className="mt-10 grid gap-x-10 sm:grid-cols-2">
          <div className="border-t border-hairline py-6">
            <h3 className="font-display text-lg font-medium text-ink">
              {t("discovery_curated_title")}
            </h3>
            <p className="mt-1 font-mono text-xs text-forest">
              {t("discovery_curated_module")}
            </p>
            <p className="mt-3 text-pretty text-sm leading-[1.7] text-ink-muted">
              {t("discovery_curated_body")}
            </p>
          </div>
          <div className="border-t border-hairline py-6">
            <h3 className="font-display text-lg font-medium text-ink">
              {t("discovery_trending_title")}
            </h3>
            <p className="mt-1 font-mono text-xs text-forest">
              {t("discovery_trending_module")}
            </p>
            <p className="mt-3 text-pretty text-sm leading-[1.7] text-ink-muted">
              {t("discovery_trending_body")}
            </p>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-pretty text-xs leading-relaxed text-ink-faint">
          {t("discovery_why_note")}
        </p>
      </div>
    </section>
  );
}

/**
 * Per-platform ingest strategy. The DiscoveryStrategy section above
 * explains the curated-vs-trending layering of keywords; this one
 * spells out HOW each platform is actually scraped, since the method
 * differs: RSS reads whole feeds (no keywords), the paid-Apify socials
 * use keywords/hashtags weekly, and YouTube runs two paths at once
 * (weekly whitelist channels + daily unbounded keyword search).
 */
function PlatformStrategy({ t }: { t: T }) {
  const cards: Array<{
    title: string;
    body: string;
  }> = [
    {
      title: t("platforms_rss_title"),
      body: t("platforms_rss_body"),
    },
    {
      title: t("platforms_x_title"),
      body: t("platforms_x_body"),
    },
    {
      title: t("platforms_tiktok_title"),
      body: t("platforms_tiktok_body"),
    },
    {
      title: t("platforms_ig_title"),
      body: t("platforms_ig_body"),
    },
    {
      title: t("platforms_yt_title"),
      body: t("platforms_yt_body"),
    },
  ];

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-6">
        <SectionHeader
          title={t("platforms_title")}
          subtitle={t("platforms_subtitle")}
        />
        <IngestStatusNote t={t} />
        <div className="mt-10 grid gap-x-10 sm:grid-cols-2">
          {cards.map((c) => (
            <article key={c.title} className="border-t border-hairline py-6">
              <h3 className="font-display text-lg font-medium text-ink">
                {c.title}
              </h3>
              <p className="mt-2 text-pretty text-sm leading-[1.7] text-ink-muted">
                {c.body}
              </p>
            </article>
          ))}
        </div>
        <p className="mt-4 max-w-2xl text-pretty text-xs leading-relaxed text-ink-faint">
          {t("platforms_note")}
        </p>

        {/* FAQ: addresses the "why are IG/TT counts so low?" question
            that operators ask when they see the dashboard. Two paragraphs:
            (1) cost is the binding constraint, (2) signal value justifies
            keeping them on despite the low volume. */}
        <div className="mt-12 max-w-3xl border-t border-hairline pt-8">
          <h3 className="text-balance font-display text-lg font-medium text-ink sm:text-xl">
            {t("platforms_faq_q_low_count")}
          </h3>
          <div className="mt-3 space-y-3 text-pretty text-sm leading-[1.7] text-ink-muted">
            <p>{t("platforms_faq_a_low_count_cost")}</p>
            <p>{t("platforms_faq_a_low_count_signal")}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function BriefPipeline({ t }: { t: T }) {
  const stages = [
    {
      title: t("brief_stage_1_title"),
      module: "app/[locale]/briefs/new",
      body: t("brief_stage_1_body"),
    },
    {
      title: t("brief_stage_2_title"),
      module: "lib/kitab-retrieval.ts",
      body: t("brief_stage_2_body"),
    },
    {
      title: t("brief_stage_3_title"),
      module: "Qdrant: all kitab collections",
      body: t("brief_stage_3_body"),
    },
    {
      title: t("brief_stage_4_title"),
      module: "lib/llm.ts → generateJson()",
      body: t("brief_stage_4_body"),
    },
    {
      title: t("brief_stage_5_title"),
      module: "Zod validation → briefs table",
      body: t("brief_stage_5_body"),
    },
  ];

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-6">
        <SectionHeader
          title={t("brief_title")}
          subtitle={t("brief_subtitle")}
        />
        <StageList stages={stages} />
        <div className="mt-8 max-w-3xl rounded-xl border border-hairline bg-paper-deep p-4 text-xs leading-relaxed text-ink-muted">
          <strong className="text-ink">{t("brief_callout_strong")}</strong>{" "}
          {t("brief_callout_body")}
        </div>
      </div>
    </section>
  );
}

/**
 * Weekly insights briefings pipeline.
 *
 * Different from BriefPipeline (which describes the on-demand user-created
 * brief flow). Insights briefings are public, long-form analyst reports:
 * 6 markdown sections (Section 5 carries 8 ready-to-use deliverables) plus
 * 6 flyer messages and 1 campus poster per briefing. See
 * services/briefing.py for the prompt + stats, scripts/manual_briefing.py
 * for the current manual operator flow, and /briefings/[id] for the
 * public viewer.
 *
 * The cron (generate_briefings, Thursday 05:00 WIB) is still in the code but
 * switched off since 2026-05-23 — briefings are composed manually with
 * Claude in a chat session and saved with model "claude-manual".
 */
function InsightsBriefingPipeline({ t, locale }: { t: T; locale: string }) {
  const stages = [
    {
      title: t("insights_brief_stage_1_title"),
      module: "workers/celery_app.py + scripts/manual_briefing.py",
      body: t("insights_brief_stage_1_body"),
    },
    {
      title: t("insights_brief_stage_2_title"),
      module: "services/briefing.py::_compute_stats",
      body: t("insights_brief_stage_2_body"),
    },
    {
      title: t("insights_brief_stage_3_title"),
      module: "services/kitab_retrieval.py::retrieve_daleel",
      body: t("insights_brief_stage_3_body"),
    },
    {
      title: t("insights_brief_stage_4_title"),
      module: "Claude (manual) — Gemini 2.5 Pro job disabled",
      body: t("insights_brief_stage_4_body"),
    },
    {
      title: t("insights_brief_stage_5_title"),
      module: "briefings → /briefings/[id] + Puppeteer flyers",
      body: t("insights_brief_stage_5_body"),
    },
  ];

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-6">
        <SectionHeader
          title={t("insights_brief_title")}
          subtitle={t("insights_brief_subtitle")}
        />
        <StageList stages={stages} />

        <BriefingAnatomy t={t} locale={locale} />

        <div className="mt-8 max-w-3xl rounded-xl bg-forest-tint p-4 text-xs leading-relaxed text-ink">
          <strong>{t("insights_brief_callout_strong")}</strong>{" "}
          {t("insights_brief_callout_body")}
        </div>
      </div>
    </section>
  );
}

/**
 * "What's inside one briefing" — visual breakdown of the 6 markdown
 * sections (with Section 5 expanded into its 8 ready-to-use deliverables)
 * plus the 6 flyer messages and the campus poster the web renders alongside.
 *
 * Section order and word ranges mirror the real briefings: 7 H2s
 * (Ringkasan Eksekutif, Numerik & Tren, Tema Utama, Poin Kunci, Strategi &
 * Aksi, Dalil & Sumber, Pesan Flyer). The ranges are the min–max measured on
 * the 39 theme briefings of the 2026-11-12, -19 and -26 editions (table
 * `briefings`, same word counter as validate_briefing._count_words), rounded
 * outward; Kisah Pendek is the p10–p90 because one edition carried a 27-word
 * placeholder. Re-measure when the prompt's length targets change.
 *
 * Placed under the 5-stage pipeline so readers see HOW the system runs
 * AND then what they actually receive — closes the loop between the
 * tech explanation and the user-visible output.
 */
function BriefingAnatomy({ t, locale }: { t: T; locale: string }) {
  const nf = new Intl.NumberFormat(locale === "en" ? "en-US" : "id-ID");
  const range = (lo: number, hi: number) => `${nf.format(lo)}-${nf.format(hi)}`;
  const unit = t("anatomy_words_unit");

  const sections = [
    {
      n: "1",
      title: t("anatomy_s1_title"),
      body: t("anatomy_s1_body"),
      words: range(110, 140),
    },
    {
      n: "2",
      title: t("anatomy_s2_title"),
      body: t("anatomy_s2_body"),
      words: range(200, 280),
    },
    {
      n: "3",
      title: t("anatomy_s3_title"),
      body: t("anatomy_s3_body"),
      words: range(420, 580),
    },
    {
      n: "4",
      title: t("anatomy_s_poin_title"),
      body: t("anatomy_s_poin_body"),
      words: range(180, 270),
    },
    {
      n: "6",
      title: t("anatomy_s5_title"),
      body: t("anatomy_s5_body"),
      words: range(600, 1150),
    },
  ];

  // The eight deliverables, in the order the cards show them
  // (components/BriefDeliverableCards.tsx KIND_ORDER).
  const deliverables = [
    {
      key: "khutbah",
      title: t("anatomy_kit_khutbah_title"),
      body: t("anatomy_kit_khutbah_body"),
      words: range(3850, 5200),
    },
    {
      key: "kultum",
      title: t("anatomy_kit_kultum_title"),
      body: t("anatomy_kit_kultum_body"),
      words: range(1100, 1450),
    },
    {
      key: "kajian",
      title: t("anatomy_kit_kajian_title"),
      body: t("anatomy_kit_kajian_body"),
      words: range(1450, 2200),
    },
    {
      key: "kisah",
      title: t("anatomy_kit_kisah_title"),
      body: t("anatomy_kit_kisah_body"),
      words: range(500, 1500),
    },
    {
      key: "home",
      title: t("anatomy_kit_home_title"),
      body: t("anatomy_kit_home_body"),
      words: range(550, 850),
    },
    {
      key: "content",
      title: t("anatomy_kit_content_title"),
      body: t("anatomy_kit_content_body"),
      words: range(100, 130),
    },
    {
      key: "genz",
      title: t("anatomy_kit_genz_title"),
      body: t("anatomy_kit_genz_body"),
      words: range(950, 1250),
    },
    {
      key: "action",
      title: t("anatomy_kit_action_title"),
      body: t("anatomy_kit_action_body"),
      words: range(650, 850),
    },
  ];

  return (
    <div className="mt-14 border-t border-hairline pt-10">
      <h3 className="text-balance font-display text-xl font-medium tracking-[-0.015em] text-ink sm:text-2xl">
        {t("anatomy_title")}
      </h3>
      <p className="mt-2 max-w-2xl text-pretty text-sm leading-[1.7] text-ink-muted">
        {t("anatomy_subtitle")}
      </p>

      {/* Top row: the narrative sections (Section 5 expanded below) */}
      <div className="mt-8">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink-faint">
          {t("anatomy_sections_label")}
        </p>
        <ul className="mt-4 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
          {sections.map((s) => (
            <li key={s.n} className="border-t border-hairline pt-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-lg font-medium tabular-nums text-forest">
                  {s.n}
                </span>
                <span className="font-mono text-[10px] tabular-nums text-ink-faint">
                  ~{s.words} {unit}
                </span>
              </div>
              <p className="mt-2 text-[13px] font-semibold text-ink">
                {s.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {s.body}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {/* Section 5 deep-dive: 8 ready-to-use deliverables */}
      <div className="mt-10 rounded-2xl bg-forest-tint p-5 sm:p-7">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-forest">
              {t("anatomy_section4_eyebrow")}
            </p>
            <p className="mt-1.5 text-balance font-display text-lg font-medium text-ink sm:text-xl">
              {t("anatomy_section4_title")}
            </p>
          </div>
          <span className="shrink-0 font-mono text-[10px] tabular-nums text-forest">
            {range(10000, 12500)} {unit}
          </span>
        </div>
        <ul className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
          {deliverables.map((d) => (
            <li key={d.key}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-semibold text-ink">
                  {d.title}
                </p>
                <span className="font-mono text-[10px] tabular-nums text-ink-faint">
                  ~{d.words}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {d.body}
              </p>
            </li>
          ))}
        </ul>
      </div>

      {/* Flyer companions row */}
      <div className="mt-6 rounded-2xl border border-hairline p-5 sm:p-7">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-ink-faint">
          {t("anatomy_flyer_eyebrow")}
        </p>
        <p className="mt-1.5 text-balance font-display text-lg font-medium text-ink sm:text-xl">
          {t("anatomy_flyer_title")}
        </p>
        <p className="mt-1.5 max-w-2xl text-pretty text-xs leading-relaxed text-ink-muted">
          {t("anatomy_flyer_body")}
        </p>
        <ul className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
          <li className="border-t border-hairline pt-4">
            <p className="text-[13px] font-semibold text-ink">
              {t("anatomy_flyer_general_title")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t("anatomy_flyer_general_body")}
            </p>
          </li>
          <li className="border-t border-hairline pt-4">
            <p className="text-[13px] font-semibold text-ink">
              {t("anatomy_flyer_genz_title")}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t("anatomy_flyer_genz_body")}
            </p>
          </li>
        </ul>
        <p className="mt-4 text-xs text-ink-faint">
          {t("anatomy_flyer_footnote")}
        </p>
      </div>
    </div>
  );
}

function ModelsTable({ t }: { t: T }) {
  const rows = [
    {
      name: "Claude Sonnet 5.5",
      id: "claude-sonnet-5-5",
      role: t("models_sonnet55_role"),
      why: t("models_sonnet55_why"),
      where: t("models_sonnet55_where"),
    },
    {
      name: "Claude Haiku 5.5",
      id: "claude-haiku-5-5",
      role: t("models_haiku_role"),
      why: t("models_haiku_why"),
      where: t("models_haiku_where"),
    },
    {
      name: "Claude Sonnet 5.5 (web)",
      id: "claude-sonnet-5-5",
      role: t("models_writer_role"),
      why: t("models_writer_why"),
      where: t("models_writer_where"),
    },
    {
      name: "Gemini 2.5 Pro",
      id: "gemini-2.5-pro",
      role: t("models_pro_role"),
      why: t("models_pro_why"),
      where: t("models_pro_where"),
    },
    {
      name: "OpenAI text-embedding-3-large",
      id: "text-embedding-3-large",
      role: t("models_embedding_role"),
      why: t("models_embedding_why"),
      where: t("models_embedding_where"),
    },
  ];

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-6">
        <SectionHeader
          title={t("models_title")}
          subtitle={t("models_subtitle")}
        />
        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[720px] border-t border-hairline text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-[10px] font-medium uppercase tracking-[0.16em] text-ink-faint">
                <th className="py-3 pr-4">{t("models_th_model")}</th>
                <th className="py-3 pr-4">{t("models_th_role")}</th>
                <th className="py-3 pr-4">{t("models_th_why")}</th>
                <th className="py-3">{t("models_th_where")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-b border-hairline">
                  <td className="py-4 pr-4 align-top">
                    <p className="font-medium text-ink">{r.name}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-ink-faint">
                      {r.id}
                    </p>
                  </td>
                  <td className="py-4 pr-4 align-top text-ink-muted">
                    {r.role}
                  </td>
                  <td className="py-4 pr-4 align-top text-ink-muted">
                    {r.why}
                  </td>
                  <td className="py-4 align-top text-ink-faint">
                    {r.where}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/**
 * Estimated monthly spend across providers, measured on the production
 * database (read-only) on 2026-11-26. The live numbers live in
 * `/admin/system/api-costs` (superadmin); invoiced spending (VPS, domain,
 * subscriptions) is public at /transparency.
 *
 *   · Claude Sonnet 5.5 — `ingest_runs` task_name claude_label_batch +
 *     claude_recluster_weekly (cost_usd on the row), read 2026-12-04. Last 7
 *     nights = $8.82 (17,039 posts, $0.00052 each). The recluster averages
 *     $2.43 a run (three runs, $2.30-2.56) and runs every day since
 *     2026-12-04 (owner; Tue/Thu/Sat from 2026-11-28): 7 × $2.43 = $17.0.
 *     Estimated for the extra trending posts (about 850 a day, 20 keywords
 *     instead of 10): $3.1 a week. ($8.82 + $17.0 + $3.1) × 30/7 ≈ $124 a
 *     month. It runs on ANTHROPIC_LABELING_API_KEY, an org funded by a
 *     promotional Claude credit, not on the IDR cap (AGENTS.md): the total
 *     row counts it, the budget bar does not.
 *   · OpenAI embeddings — `usage_events` provider openai, operation
 *     embedding: $0.36 in the last 7 days with three reclusters; estimated
 *     × 7/3 for a daily recluster, so about $3.6 a month at most. Paid from
 *     the IDR budget (estimated, not measured yet). The one-off corpus
 *     re-embeds of 2026-11-06 ($0.25) are not run-rate.
 *   · Claude Haiku 5.5 + Sonnet 5.5 (web, lib/claude.ts, since 2026-11-26)
 *     — estimated from Gemini's own call volume while it worked (May-July
 *     2026, usage_events): ~191 reranks/month × 4.4K tokens, ~70 query
 *     expansions, a handful of kajian/flyers ≈ $0.2/month, plus the trending
 *     filter on Sonnet 5.5 (5.7K in + 3.2K out, $0.043 on 2026-12-04) ×
 *     30 ≈ $1.3/month. Replace with the measured rate after a month of
 *     anthropic rows with these operations. Same credit as the labels.
 *   · Gemini — the last non-labelling call (trending_filter) is 2026-07-27;
 *     its prepaid credit ran out then: $0.
 *   · YouTube / RSS — usage_events cost 0 (free quota / no API).
 *   · Apify — token blank since 2026-11-13, daily reconcile switched off
 *     (app_settings pipeline:reconcile_apify_costs:all = disabled); the
 *     last usage_events row is 2026-11-08 ($0.001).
 *   · VPS — manual_costs: IDCloudHost top-up Rp 455.100 for 2026-10-16 →
 *     2026-11-30 (45 days) ≈ Rp 303K a month. On the VM: nproc 2, free ≈
 *     2 GB, df / 38 GB. Update `monthly` and the note together if the plan
 *     changes.
 *   · USD→IDR 18,000 = the `usd_to_idr` row in app_settings (admin-editable).
 */
function MonthlyCost({ t }: { t: T }) {
  const USD_TO_IDR = 18_000;
  const rows: Array<{ provider: string; use: string; monthly: number; note: string; credit?: boolean }> = [
    {
      provider: "Anthropic Claude Sonnet 5.5 (labels + topics)",
      use: t("cost_claude55_use"),
      monthly: 123.9,
      credit: true,
      note: t("cost_active"),
    },
    {
      provider: "OpenAI embeddings",
      use: t("cost_openai_use"),
      monthly: 3.6,
      note: t("cost_openai_note"),
    },
    {
      provider: "Anthropic Claude Haiku 5.5 + Sonnet 5.5 (web)",
      use: t("cost_claude_web_use"),
      monthly: 1.5,
      credit: true,
      note: t("cost_claude_web_note"),
    },
    {
      provider: "Gemini 2.5 Pro",
      use: t("cost_gemini_use"),
      monthly: 0,
      note: t("cost_gemini_note"),
    },
    {
      provider: "YouTube Data API",
      use: t("cost_yt_use"),
      monthly: 0,
      note: t("cost_free_quota"),
    },
    {
      provider: "RSS (feedparser + trafilatura)",
      use: t("cost_rss_use"),
      monthly: 0,
      note: t("cost_free"),
    },
    // ── Server / infrastructure (non-API) ──
    {
      provider: "VPS · IDCloudHost (Jakarta)",
      use: t("cost_vps_use"),
      monthly: 300_000 / USD_TO_IDR,
      note: "≈ Rp 300K/bulan · 2 vCPU · 2 GB RAM · 38 GB disk",
    },
    // ── Apify scrapers (X, Instagram, TikTok): paused ──
    {
      provider: "Apify (X, Instagram, TikTok)",
      use: t("cost_apify_use"),
      monthly: 0,
      note: t("cost_paused"),
    },
  ];

  const total = rows.reduce((s, r) => s + r.monthly, 0);
  const totalIDR = total * USD_TO_IDR;
  // Total operating budget cap = IDR 1.5-2M / month; the bar uses the upper
  // end. Covers server + API (AGENTS.md "Cost discipline"). Rows paid from
  // the promotional Claude credit are outside the cap, so the bar leaves
  // them out (the caveat below says so); the total row counts everything.
  const paid = rows.reduce((s, r) => s + (r.credit ? 0 : r.monthly), 0);
  const capIDR = 2_000_000;
  const cap = Math.round(capIDR / USD_TO_IDR);
  const usedPct = Math.min(100, (paid / cap) * 100);

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-5xl px-6">
        <SectionHeader
          title={t("cost_title")}
          subtitle={t("cost_subtitle")}
        />

        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[640px] border-t border-hairline text-sm">
            <thead>
              <tr className="border-b border-hairline text-left text-[10px] font-medium uppercase tracking-[0.16em] text-ink-faint">
                <th className="py-3 pr-4">{t("cost_th_provider")}</th>
                <th className="py-3 pr-4">{t("cost_th_use")}</th>
                <th className="py-3 pr-4 text-right">{t("cost_th_monthly")}</th>
                <th className="py-3">{t("cost_th_note")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.provider} className="border-b border-hairline">
                  <td className="py-4 pr-4 align-top">
                    <p className="font-medium text-ink">{r.provider}</p>
                  </td>
                  <td className="py-4 pr-4 align-top text-ink-muted">{r.use}</td>
                  <td className="py-4 pr-4 align-top text-right tabular-nums text-ink">
                    {r.monthly === 0
                      ? "—"
                      : `$${r.monthly.toFixed(2)}`}
                  </td>
                  <td className="py-4 align-top text-xs text-ink-faint">
                    {r.note}
                  </td>
                </tr>
              ))}
              <tr className="border-b border-hairline bg-paper-deep font-semibold">
                <td className="px-2 py-4 text-ink" colSpan={2}>
                  {t("cost_total_row")}
                </td>
                <td className="py-4 pr-4 text-right tabular-nums text-ink">
                  ~${total.toFixed(2)}
                </td>
                <td className="py-4 pr-2 text-xs text-ink-muted">
                  ≈ Rp {Math.round(totalIDR / 1000).toLocaleString("id-ID")}K/bulan
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Budget cap bar */}
        <div className="mt-8 max-w-3xl rounded-2xl border border-hairline p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
            <p className="font-medium text-ink">
              {t("cost_budget_title")}
            </p>
            <p className="font-mono text-xs text-ink-muted">
              ${paid.toFixed(2)} / ${cap} · Rp {Math.round(capIDR / 1000).toLocaleString("id-ID")}K
            </p>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-deep">
            <div
              className="h-full rounded-full bg-forest"
              style={{ width: `${usedPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-ink-faint">
            {t("cost_budget_caveat")}
          </p>
        </div>
      </div>
    </section>
  );
}

function KitabCorpus({ t }: { t: T }) {
  // 20 Qdrant collections grouped into 5 thematic categories: the 19 that
  // /kitab searches (Kitab.library_subtitle says "19 kitab") plus Tafsir
  // Ath-Thabari. Order within each group mirrors the /kitab library page so
  // a reader who's been there sees the same mental model — EXCEPT Tafsir
  // Ath-Thabari, which is Arabic-only and retrieved verse-keyed for the
  // Tafsir Pekan Ini track (not part of the /kitab semantic search). Counts
  // verified against Qdrant on 2026-11-26. Update both places together.
  const categories: Array<{ heading: string; note?: string; items: Array<{ title: string; detail: string }> }> = [
    {
      heading: t("kitab_cat_quran_tafsir"),
      items: [
        { title: "Al-Qur'an al-Karim", detail: t("kitab_quran") },
        { title: "Tafsir Ibn Katsir", detail: t("kitab_tafsir") },
        { title: "Tafsir Ath-Thabari", detail: t("kitab_tafsir_tabari") },
      ],
    },
    {
      heading: t("kitab_cat_hadith"),
      items: [
        { title: "Sahih al-Bukhari", detail: t("kitab_bukhari") },
        { title: "Sahih Muslim", detail: t("kitab_muslim") },
        { title: "Riyad as-Salihin", detail: t("kitab_riyad") },
        { title: "Bulugh al-Maram", detail: t("kitab_bulugh") },
      ],
    },
    {
      heading: t("kitab_cat_sirah"),
      items: [
        { title: "Sirah Ibnu Hisyam", detail: t("kitab_sirah") },
        { title: "Asy-Syama'il al-Muhammadiyyah", detail: t("kitab_syamail") },
        { title: "Hayatus Shahabah", detail: t("kitab_hs") },
        { title: "Al-Bidayah wan-Nihayah", detail: t("kitab_bn") },
      ],
    },
    {
      heading: t("kitab_cat_fiqh"),
      items: [
        { title: "Al-Umm", detail: t("kitab_umm") },
        { title: "Fiqh as-Sunnah", detail: t("kitab_fs") },
        { title: "Fath al-Mu'in", detail: t("kitab_fmuin") },
        { title: "Fath al-Qarib al-Mujib", detail: t("kitab_fqarib") },
      ],
    },
    {
      heading: t("kitab_cat_aqidah_adab"),
      items: [
        { title: "Bidayatul Hidayah", detail: t("kitab_bidayat") },
        { title: "Nashaihul Ibad", detail: t("kitab_nashaih") },
        { title: "Adab al-'Alim wa al-Muta'allim", detail: t("kitab_adab") },
        { title: "'Aqidat al-'Awam", detail: t("kitab_aqidah") },
        { title: "Thalathat al-Ushul", detail: t("kitab_ts3") },
      ],
    },
  ];

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-6">
        <SectionHeader
          title={t("kitab_title")}
          subtitle={t("kitab_subtitle")}
        />
        <div className="mt-10 space-y-10">
          {categories.map((cat) => (
            <div key={cat.heading}>
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-forest">
                {cat.heading}
              </p>
              <ul className="mt-4 grid gap-x-10 sm:grid-cols-2">
                {cat.items.map((item) => (
                  <KitabItem key={item.title} title={item.title} detail={item.detail} />
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="mt-10 max-w-2xl text-pretty text-xs leading-relaxed text-ink-faint">
          {t("kitab_note")}
        </p>
        <p className="mt-4 text-xs">
          <Link
            href="/kitab"
            className="group inline-flex items-center gap-1 font-semibold text-forest transition hover:text-forest-hover"
          >
            {t("kitab_browse_library")}
            <ArrowUpRight className="h-3 w-3 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </p>
      </div>
    </section>
  );
}

function KitabItem({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <li className="border-t border-hairline py-4">
      <p className="font-display text-[15px] font-medium text-ink">{title}</p>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">{detail}</p>
    </li>
  );
}

function Observability({ t }: { t: T }) {
  const tables = [
    { name: "social_posts", role: t("obs_social_posts") },
    { name: "topics", role: t("obs_topics") },
    { name: "briefs", role: t("obs_briefs") },
    { name: "usage_events", role: t("obs_usage_events") },
    { name: "system_metrics", role: t("obs_system_metrics") },
    { name: "ingest_runs", role: t("obs_ingest_runs") },
    { name: "page_views", role: t("obs_page_views") },
    { name: "donations · manual_costs", role: t("obs_costs") },
    { name: "contact_messages", role: t("obs_contact") },
    { name: "users · accounts · verification_tokens", role: t("obs_auth") },
  ];

  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-4xl px-6">
        <SectionHeader title={t("obs_title")} subtitle={t("obs_subtitle")} />
        <div className="mt-10 grid gap-x-10 sm:grid-cols-2">
          {tables.map((tbl) => (
            <div
              key={tbl.name}
              className="border-t border-hairline py-4"
            >
              <p className="font-mono text-xs font-semibold text-forest">
                {tbl.name}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {tbl.role}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Tradeoffs({ t }: { t: T }) {
  const items = [
    { q: t("tradeoff_1_q"), a: t("tradeoff_1_a") },
    { q: t("tradeoff_2_q"), a: t("tradeoff_2_a") },
    { q: t("tradeoff_3_q"), a: t("tradeoff_3_a") },
    { q: t("tradeoff_4_q"), a: t("tradeoff_4_a") },
    { q: t("tradeoff_5_q"), a: t("tradeoff_5_a") },
    { q: t("tradeoff_6_q"), a: t("tradeoff_6_a") },
  ];
  return (
    <section className="border-t border-hairline py-14 sm:py-20">
      <div className="mx-auto max-w-3xl px-6">
        <SectionHeader
          title={t("tradeoffs_title")}
          subtitle={t("tradeoffs_subtitle")}
        />
        <dl className="mt-10">
          {items.map((it, i) => (
            <div
              key={i}
              className="border-t border-hairline py-6"
            >
              <dt className="font-display text-lg font-medium text-ink">{it.q}</dt>
              <dd className="mt-2 text-pretty text-[15px] leading-[1.7] text-ink-muted">
                {it.a}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Repo({ t }: { t: T }) {
  return (
    <section className="border-t border-hairline py-16 sm:py-20">
      <div className="mx-auto max-w-3xl px-6">
        <div className="rounded-3xl bg-ink px-6 py-12 text-center text-paper sm:px-12">
          <GithubIcon className="mx-auto h-10 w-10 text-paper" />
          <h2 className="mt-5 text-balance font-display text-2xl font-medium tracking-[-0.015em] sm:text-3xl">
            {t("repo_title")}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-pretty text-sm leading-[1.7] text-paper/70 sm:text-base">
            {t("repo_body")}
          </p>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex h-12 items-center gap-2 rounded-full bg-paper px-6 text-sm font-semibold text-ink transition hover:bg-paper-deep"
          >
            <GitBranch className="h-4 w-4" />
            {t("repo_cta")}
            <ArrowRight className="h-4 w-4" />
          </a>
          <p className="mt-5 font-mono text-xs text-paper/45">
            {GITHUB_URL.replace("https://", "")}
          </p>
        </div>
      </div>
    </section>
  );
}

/**
 * GitHub logo — lucide-react dropped brand logos a few versions back, so
 * we inline the SVG. Original mark from github.com/logos, simplified path.
 */
function GithubIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55v-2.07c-3.2.7-3.87-1.36-3.87-1.36-.52-1.32-1.28-1.67-1.28-1.67-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.95.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.18 1.18.92-.26 1.91-.39 2.89-.39.98 0 1.97.13 2.89.39 2.21-1.49 3.18-1.18 3.18-1.18.62 1.58.23 2.75.11 3.04.73.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.39-5.25 5.68.41.36.77 1.07.77 2.15v3.19c0 .31.21.67.8.55C20.21 21.39 23.5 17.08 23.5 12 23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}
