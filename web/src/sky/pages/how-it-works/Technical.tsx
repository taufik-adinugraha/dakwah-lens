import type { CSSProperties, ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";

import { TOOLS } from "./tools";

export const GITHUB_URL = "https://github.com/taufik-adinugraha/dakwah-lens";

/** Every text of the technical version is a key of `HowItWorks`. */
type Key = string;
type Item = { title: Key; body: Key; module?: string; words?: readonly [number, number] };

/** `code` in a text stands between backticks. */
function Words({ children }: { children: string }) {
  return children.split("`").map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
}

function useWords() {
  const t = useTranslations("HowItWorks");
  return function words(key: Key) {
    return <Words>{t(key)}</Words>;
  };
}

function useNumber() {
  const locale = useLocale();
  return (v: number, digits = 0) =>
    v.toLocaleString(locale === "en" ? "en-US" : "id-ID", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
}

/** The whole technical version, inside the paper scroll. */
export function Technical() {
  const w = useWords();
  return (
    <>
      <p>
        <em>{w("badge")}</em>
      </p>
      <p>{w("hero_subtitle")}</p>

      <h3>{w("tldr_label")}</h3>
      <h4>{w("tldr_arch_label")}</h4>
      <p>{w("tldr_arch_body")}</p>
      <h4>{w("tldr_ai_label")}</h4>
      <p>{w("tldr_ai_body")}</p>
      <h4>{w("tldr_trust_label")}</h4>
      <p>
        <strong>{w("tldr_trust_body")}</strong>
      </p>
      <p>{w("tldr_license")}</p>

      <Chapter name="stack" />
      {TOOLS.map(({ id, items }) => (
        <Part key={id} title={`stack_${id}_title`}>
          <dl className="istilah">
            {items.map(({ name, role }) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{w(role)}</dd>
              </div>
            ))}
          </dl>
        </Part>
      ))}

      <Chapter name="system" />
      <SystemLayers />

      <Chapter name="ingest" />
      <IngestStatus />
      <Stages stages={INGEST_STAGES} />
      <p>{w("ingest_schedule_note")}</p>

      <Chapter name="discovery" />
      {["curated", "trending"].map((way) => (
        <Part key={way} title={`discovery_${way}_title`}>
          <p className="modul">
            <code>{w(`discovery_${way}_module`)}</code>
          </p>
          <p>{w(`discovery_${way}_body`)}</p>
        </Part>
      ))}
      <p>{w("discovery_why_note")}</p>

      <Chapter name="platforms" />
      <IngestStatus />
      {["rss", "x", "tiktok", "ig", "yt"].map((platform) => (
        <Part key={platform} title={`platforms_${platform}_title`}>
          <p>{w(`platforms_${platform}_body`)}</p>
        </Part>
      ))}
      <p>{w("platforms_note")}</p>
      <Part title="platforms_faq_q_low_count">
        <p>{w("platforms_faq_a_low_count_cost")}</p>
        <p>{w("platforms_faq_a_low_count_signal")}</p>
      </Part>

      <Chapter name="insights_brief" />
      <Stages stages={BRIEF_STAGES} />
      <BriefingAnatomy />
      <p>
        <strong>{w("insights_brief_callout_strong")}</strong> {w("insights_brief_callout_body")}
      </p>

      <Chapter name="models" />
      {MODELS.map(({ name, id, key }) => (
        <section key={id} className="model">
          <h4>{name}</h4>
          <p className="modul">
            <code>{id}</code>
          </p>
          <dl className="istilah">
            {["role", "why", "where"].map((what) => (
              <div key={what}>
                <dt>{w(`models_th_${what}`)}</dt>
                <dd>{w(`models_${key}_${what}`)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      <MonthlyCost />

      <Chapter name="kitab" />
      {KITAB.map(({ category, books }) => (
        <Part key={category} title={`kitab_cat_${category}`}>
          <dl className="istilah">
            {books.map(([title, key]) => (
              <div key={key}>
                <dt>{title}</dt>
                <dd>{w(`kitab_${key}`)}</dd>
              </div>
            ))}
          </dl>
        </Part>
      ))}
      <p>{w("kitab_note")}</p>
      <p>
        <SkyLink href="/kitab">{w("kitab_browse_library")}</SkyLink>
      </p>

      <Chapter name="obs" />
      <dl className="istilah">
        {TABLES.map(([table, key]) => (
          <div key={key}>
            <dt>
              <code>{table}</code>
            </dt>
            <dd>{w(`obs_${key}`)}</dd>
          </div>
        ))}
      </dl>

      <Chapter name="tradeoffs" />
      {[1, 2, 3, 4, 5].map((n) => (
        <Part key={n} title={`tradeoff_${n}_q`}>
          <p>{w(`tradeoff_${n}_a`)}</p>
        </Part>
      ))}

      <h3>{w("repo_title")}</h3>
      <p>{w("repo_body")}</p>
      <p>
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
          {w("repo_cta")}
        </a>
        <br />
        <code>{GITHUB_URL.replace("https://", "")}</code>
      </p>
    </>
  );
}

function Chapter({ name }: { name: string }) {
  const w = useWords();
  return (
    <>
      <h3>{w(`${name}_title`)}</h3>
      <p>{w(`${name}_subtitle`)}</p>
    </>
  );
}

function Part({ title, children }: { title: Key; children: ReactNode }) {
  const w = useWords();
  return (
    <section>
      <h4>{w(title)}</h4>
      {children}
    </section>
  );
}

/** The four layers of the system, from the reader down to the services outside; a line joins them. */
function SystemLayers() {
  const w = useWords();
  const layers: [Key, [ReactNode, ReactNode][]][] = [
    [
      "system_tier_client",
      [
        [w("system_browser"), "Next.js SSR + RSC"],
        [w("system_celery_workers"), "Celery beat + worker"],
        [w("system_cli"), <code key="cli">uv run python -m api.scripts.*</code>],
      ],
    ],
    [
      "system_tier_app",
      [
        ["Next.js Server Actions", w("system_next_actions")],
        ["FastAPI", w("system_fastapi")],
      ],
    ],
    [
      "system_tier_data",
      [
        ["PostgreSQL", w("system_pg_role")],
        ["Qdrant", w("system_qdrant_role")],
        ["Redis", w("system_redis_role")],
      ],
    ],
    [
      "system_tier_external",
      [
        ["LLM providers", "OpenAI · Anthropic"],
        [w("system_scrapers"), "YouTube API · RSS"],
        ["Resend", w("system_resend_role")],
      ],
    ],
  ];
  return (
    <ol className="lapisan">
      {layers.map(([name, parts]) => (
        <li key={name}>
          <h4>{w(name)}</h4>
          <dl>
            {parts.map(([title, sub], i) => (
              <div key={i}>
                <dt>{title}</dt>
                <dd>{sub}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ol>
  );
}

/**
 * What is fetched TODAY, said where the page describes the scrapers (owner 2026-10-13: "we will also
 * disable X for now, and we need to show the info in the web"). The page documents every scraper that
 * exists; this note says which of them run. The facts: lib/ingest-status.ts.
 */
function IngestStatus() {
  const w = useWords();
  return (
    <p data-ingest-status="">
      <strong>{w("ingest_status_note")}</strong>
    </p>
  );
}

/** Each stage names its module, so a reader can go and read it. */
function Stages({ stages }: { stages: Item[] }) {
  const w = useWords();
  return (
    <ol className="tahap">
      {stages.map(({ title, module, body }) => (
        <li key={title}>
          <h4>{w(title)}</h4>
          <p className="modul">
            <code>{module}</code>
          </p>
          <p>{w(body)}</p>
        </li>
      ))}
    </ol>
  );
}

const stage = (prefix: string, n: number, module: string): Item => ({
  title: `${prefix}_stage_${n}_title`,
  body: `${prefix}_stage_${n}_body`,
  module,
});

const INGEST_STAGES = [
  stage("ingest", 1, "services/{apify,rss,youtube}.py"),
  stage("ingest", 2, "services/normalizers.py"),
  stage("ingest", 3, "services/claude_labels.py"),
  stage("ingest", 4, "scripts/ingest.py → social_posts"),
  stage("ingest", 5, "services/claude_recluster.py → topics"),
];

/**
 * The cron (generate_briefings, Thursday 05:00 WIB) is still in the code but switched off since
 * 2026-05-23: briefings are composed by hand with Claude in a chat session and saved with model
 * "claude-manual" (scripts/manual_briefing.py).
 */
const BRIEF_STAGES = [
  stage("insights_brief", 1, "workers/celery_app.py + scripts/manual_briefing.py"),
  stage("insights_brief", 2, "services/briefing.py::_compute_stats"),
  stage("insights_brief", 3, "services/kitab_retrieval.py::retrieve_daleel"),
  stage("insights_brief", 4, "Claude (manual) — Gemini 2.5 Pro job disabled"),
  stage("insights_brief", 5, "briefings → /briefings/[slug] + Puppeteer flyers"),
];

/**
 * What is inside one briefing. Order and ranges are those of the real briefings: the smallest and the
 * largest number of words measured on the 39 theme briefings of the 2026-11-12, -19 and -26 editions
 * (table `briefings`, the counter of validate_briefing._count_words), rounded outward; Kisah Pendek is
 * p10-p90 because one edition carried a 27-word placeholder. Measure again when the prompt's length
 * targets change. Part 5 is the kit of eight deliverables, in the order the pages show them.
 */
const SECTIONS: [number, Item][] = [
  [1, { title: "anatomy_s1_title", body: "anatomy_s1_body", words: [110, 140] }],
  [2, { title: "anatomy_s2_title", body: "anatomy_s2_body", words: [200, 280] }],
  [3, { title: "anatomy_s3_title", body: "anatomy_s3_body", words: [420, 580] }],
  [4, { title: "anatomy_s_poin_title", body: "anatomy_s_poin_body", words: [180, 270] }],
  [6, { title: "anatomy_s5_title", body: "anatomy_s5_body", words: [600, 1150] }],
];
const kit = (key: string, from: number, to: number): Item => ({
  title: `anatomy_kit_${key}_title`,
  body: `anatomy_kit_${key}_body`,
  words: [from, to],
});
const KIT = [
  kit("khutbah", 3850, 5200),
  kit("kultum", 1100, 1450),
  kit("kajian", 1450, 2200),
  kit("kisah", 500, 1500),
  kit("home", 550, 850),
  kit("content", 100, 130),
  kit("genz", 950, 1250),
  kit("action", 650, 850),
];
const KIT_WORDS = [10_000, 12_500] as const;
const MOST_WORDS = 5200;

function BriefingAnatomy() {
  const t = useTranslations("HowItWorks");
  const w = useWords();
  return (
    <>
      <h3>{w("anatomy_title")}</h3>
      <p>{w("anatomy_subtitle")}</p>
      <h4>{w("anatomy_sections_label")}</h4>
      <ol className="panjang">
        {SECTIONS.map(([n, item]) => (
          <Length key={n} item={item} value={n} />
        ))}
      </ol>
      <h4>{w("anatomy_section4_eyebrow")}</h4>
      <p>
        <strong>{w("anatomy_section4_title")}</strong> (<Range words={KIT_WORDS} /> {t("anatomy_words_unit")})
      </p>
      <ul className="panjang">
        {KIT.map((item) => (
          <Length key={item.title} item={item} />
        ))}
      </ul>
      <h4>{w("anatomy_flyer_eyebrow")}</h4>
      <p>
        <strong>{w("anatomy_flyer_title")}</strong>
      </p>
      <p>{w("anatomy_flyer_body")}</p>
      <dl className="istilah">
        {["message", "dua"].map((flyer) => (
          <div key={flyer}>
            <dt>{w(`anatomy_flyer_${flyer}_title`)}</dt>
            <dd>{w(`anatomy_flyer_${flyer}_body`)}</dd>
          </div>
        ))}
      </dl>
      <p>{w("anatomy_flyer_footnote")}</p>
    </>
  );
}

function Range({ words: [from, to] }: { words: readonly [number, number] }) {
  const n = useNumber();
  return `${n(from)}-${n(to)}`;
}

/** One part of a briefing with its length as a line: solid up to the shortest, lighter up to the longest. */
function Length({ item: { title, body, words = [0, 0] }, value }: { item: Item; value?: number }) {
  const t = useTranslations("HowItWorks");
  const w = useWords();
  const part = (v: number) => `${((v / MOST_WORDS) * 100).toFixed(1)}%`;
  return (
    <li value={value}>
      <b>{w(title)}</b>
      <span className="kata">
        <Range words={words} /> {t("anatomy_words_unit")}
      </span>
      <i
        style={{ "--dari": part(words[0]), "--sampai": part(words[1]) } as CSSProperties}
        aria-hidden="true"
      />
      <p>{w(body)}</p>
    </li>
  );
}

const MODELS = [
  { name: "Claude Sonnet 5.5", id: "claude-sonnet-5-5", key: "sonnet55" },
  { name: "Claude Haiku 5.5", id: "claude-haiku-5-5", key: "haiku" },
  { name: "OpenAI text-embedding-3-large", id: "text-embedding-3-large", key: "embedding" },
] as const;

/**
 * Estimated monthly spend, measured on the production database (read-only). The live numbers stand in
 * /admin/system/api-costs (superadmin); invoiced spending (VPS, domain, subscriptions) is public at
 * /transparency.
 *
 *   · Claude Sonnet 5.5: `ingest_runs` task_name claude_label_batch + claude_recluster_weekly (cost_usd
 *     on the row), read 2026-12-04. Seven nights of labels = $8.82 (17,039 posts, $0.00052 each), and
 *     an estimated $3.1 a week for the extra trending posts. A recluster averages $2.43 (three runs,
 *     $2.30-2.56) and runs on Mondays and Thursdays since 2026-12-12 (AGENTS.md): 2 × $2.43 = $4.86.
 *     ($8.82 + $3.1 + $4.86) × 30/7 ≈ $71.9 a month. It runs on ANTHROPIC_LABELING_API_KEY, an org
 *     funded by a promotional Claude credit, not on the IDR cap: the total counts it, the bar does not.
 *     (Mondays only from 24 December 2026 to 8 January 2027, about $10 less for that while.)
 *   · OpenAI embeddings: `usage_events` provider openai, operation embedding: $0.36 in seven days with
 *     three reclusters, so at most $1.5 a month with two a week. Paid from the IDR budget.
 *   · Claude Haiku 5.5 (web, lib/claude.ts) + Sonnet 5.5 (trending filter): the filter costs $0.043 a day
 *     (5.7K in + 3.2K out, 2026-12-04), so $1.3 a month; query expansion and comment moderation are a
 *     few cents. Same credit as the labels.
 *   · YouTube, RSS: `usage_events` cost 0 (free quota, no API).
 *   · Apify: token blank since 2026-11-13, daily reconcile switched off (app_settings
 *     pipeline:reconcile_apify_costs:all = disabled); the last usage_events row is 2026-11-08 ($0.001).
 *   · VPS: manual_costs, IDCloudHost top-up Rp 455.100 for 2026-10-16 → 2026-11-30 (45 days) ≈ Rp 303K a
 *     month. On the VM: nproc 2, free ≈ 2 GB, df / 38 GB. Update `monthly` and the note together if the
 *     plan changes.
 *   · USD→IDR 18,000 = the `usd_to_idr` row in app_settings (admin-editable).
 */
const USD_TO_IDR = 18_000;
/** The upper end of the total operating budget, IDR 1.5-2M a month, server + API (AGENTS.md "Cost discipline"). */
const CAP_IDR = 2_000_000;
/** `credit`: paid from the promotional Claude credit, so outside the cap and not in the bar. */
const COSTS: { provider: string; use: Key; note: Key; monthly: number; credit?: boolean }[] = [
  {
    provider: "Anthropic Claude Sonnet 5.5 (labels + topics)",
    use: "cost_claude55_use",
    note: "cost_active",
    monthly: 71.9,
    credit: true,
  },
  { provider: "OpenAI embeddings", use: "cost_openai_use", note: "cost_openai_note", monthly: 1.5 },
  {
    provider: "Anthropic Claude Haiku 5.5 + Sonnet 5.5 (search, comments, trends)",
    use: "cost_claude_web_use",
    note: "cost_claude_web_note",
    monthly: 1.3,
    credit: true,
  },
  { provider: "YouTube Data API", use: "cost_yt_use", note: "cost_free_quota", monthly: 0 },
  { provider: "RSS (feedparser + trafilatura)", use: "cost_rss_use", note: "cost_free", monthly: 0 },
  {
    provider: "VPS · IDCloudHost (Jakarta)",
    use: "cost_vps_use",
    note: "cost_vps_note",
    monthly: 300_000 / USD_TO_IDR,
  },
  { provider: "Apify (X, Instagram, TikTok)", use: "cost_apify_use", note: "cost_paused", monthly: 0 },
];

function MonthlyCost() {
  const t = useTranslations("HowItWorks");
  const w = useWords();
  const n = useNumber();
  const sum = (rows: typeof COSTS) => rows.reduce((total, row) => total + row.monthly, 0);
  const total = sum(COSTS);
  const paid = sum(COSTS.filter((row) => !row.credit));
  const cap = CAP_IDR / USD_TO_IDR;
  return (
    <>
      <Chapter name="cost" />
      <table className="biaya">
        <thead>
          <tr>
            <th scope="col">
              {w("cost_th_provider")} · {w("cost_th_use")} · {w("cost_th_note")}
            </th>
            <th scope="col">{w("cost_th_monthly")}</th>
          </tr>
        </thead>
        <tbody>
          {COSTS.map(({ provider, use, note, monthly }) => (
            <tr key={provider}>
              <th scope="row">
                <b>{provider}</b>
                <span>{w(use)}</span>
                <small>{w(note)}</small>
              </th>
              <td>{monthly ? `$${n(monthly, 2)}` : "$0"}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">
              <b>{w("cost_total_row")}</b>
              <small>{t("cost_idr_month", { amount: n((total * USD_TO_IDR) / 1000) })}</small>
            </th>
            <td>~${n(total, 2)}</td>
          </tr>
        </tfoot>
      </table>
      <h4>{w("cost_budget_title")}</h4>
      <p
        className="bilah"
        style={{ "--isi": `${Math.min(100, (paid / cap) * 100).toFixed(1)}%` } as CSSProperties}
      >
        <i aria-hidden="true" />
        <b>${n(paid, 2)}</b>
        <span>
          ${n(cap)} · Rp {n(CAP_IDR)}
        </span>
      </p>
      <p>{w("cost_budget_caveat")}</p>
    </>
  );
}

/**
 * The 20 Qdrant collections in five groups: the 19 that /kitab searches (Kitab.library_subtitle) and
 * Tafsir Ath-Thabari, which is Arabic only and read verse by verse for Tafsir Pekan Ini. The order is that
 * of /kitab. Counts checked against Qdrant on 2026-11-26; update both places together.
 */
const KITAB: { category: string; books: [string, string][] }[] = [
  {
    category: "quran_tafsir",
    books: [
      ["Al-Qur'an al-Karim", "quran"],
      ["Tafsir Ibnu Katsir", "tafsir"],
      ["Tafsir Ath-Thabari", "tafsir_tabari"],
    ],
  },
  {
    category: "hadith",
    books: [
      ["Sahih al-Bukhari", "bukhari"],
      ["Sahih Muslim", "muslim"],
      ["Riyad as-Salihin", "riyad"],
      ["Bulugh al-Maram", "bulugh"],
    ],
  },
  {
    category: "sirah",
    books: [
      ["Sirah Ibnu Hisyam", "sirah"],
      ["Asy-Syama'il al-Muhammadiyyah", "syamail"],
      ["Hayatus Shahabah", "hs"],
      ["Al-Bidayah wan-Nihayah", "bn"],
    ],
  },
  {
    category: "fiqh",
    books: [
      ["Al-Umm", "umm"],
      ["Fiqh as-Sunnah", "fs"],
      ["Fath al-Mu'in", "fmuin"],
      ["Fath al-Qarib al-Mujib", "fqarib"],
    ],
  },
  {
    category: "aqidah_adab",
    books: [
      ["Bidayatul Hidayah", "bidayat"],
      ["Nashaihul Ibad", "nashaih"],
      ["Adab al-'Alim wa al-Muta'allim", "adab"],
      ["'Aqidat al-'Awam", "aqidah"],
      ["Thalathat al-Ushul", "ts3"],
    ],
  },
];

const TABLES = [
  ["social_posts", "social_posts"],
  ["topics", "topics"],
  ["usage_events", "usage_events"],
  ["system_metrics", "system_metrics"],
  ["ingest_runs", "ingest_runs"],
  ["page_views", "page_views"],
  ["donations · manual_costs", "costs"],
  ["contact_messages", "contact"],
  ["users · accounts · verification_tokens", "auth"],
] as const;
