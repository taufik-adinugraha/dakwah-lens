import { sql } from "drizzle-orm";

import { db } from "@/db";
import { Card, EmptyState } from "../_ui";
import { StackedBar } from "./Bars.client";

/**
 * "Sumber pengunjung" (operator 2026-12-11: "i need this data: Where visitors come from"). One row of
 * page_views per arrival (the first page of a visit) carries `source`, a bucket from
 * web/src/lib/visit-source.ts; every later page holds NULL. People only (`is_bot = false`), /admin and /api
 * left out like the rest of this page. Rows from before the 2026-12-11 deploy hold no source: the counts
 * start there.
 */

const ARRIVALS = sql`
  source IS NOT NULL
  AND is_bot = false
  AND path NOT LIKE '/admin%'
  AND path NOT LIKE '/api%'
  AND occurred_at >= now() - interval '30 days'
`;

const SOURCE_LABELS: Record<string, string> = {
  direct: "Direct (no referrer)",
  "search:google": "Google Search",
  "search:bing": "Bing",
  "search:other": "Other search engines",
  "social:youtube": "YouTube",
  "social:instagram": "Instagram",
  "social:tiktok": "TikTok",
  "social:facebook": "Facebook",
  "social:whatsapp": "WhatsApp",
  "social:x": "X / Twitter",
  "social:telegram": "Telegram",
  belajar: "Belajar (our module)",
  main: "Main site",
  share: "Shared link",
  other: "Other sites & tags",
};

const SOURCE_COLORS: Record<string, string> = {
  direct: "bg-slate-400",
  "search:google": "bg-sky-500",
  "search:bing": "bg-cyan-500",
  "search:other": "bg-cyan-300",
  "social:youtube": "bg-rose-500",
  "social:instagram": "bg-fuchsia-500",
  "social:tiktok": "bg-slate-800",
  "social:facebook": "bg-blue-600",
  "social:whatsapp": "bg-emerald-500",
  "social:x": "bg-slate-600",
  "social:telegram": "bg-sky-300",
  belajar: "bg-teal-600",
  main: "bg-teal-300",
  share: "bg-amber-400",
  other: "bg-violet-400",
};

type BucketRow = { bucket: string; d7: number; d30: number; s7: number; s30: number };
type CampaignRow = { campaign: string; sources: string; d7: number; d30: number };
type TagRow = { utm_source: string; utm_medium: string | null; d7: number; d30: number };
type HostRow = { host: string; d7: number; d30: number };

const SEVEN = sql`occurred_at >= now() - interval '7 days'`;

export async function VisitorSources() {
  const [buckets, campaigns, tags, hosts] = await Promise.all([
    // `other:<host>` and `other:<utm_source>` fold into one `other` row here; the hosts are listed below.
    db.execute(sql`
      SELECT CASE WHEN source LIKE 'other:%' THEN 'other' ELSE source END AS bucket,
             COUNT(*) FILTER (WHERE ${SEVEN})::int AS d7,
             COUNT(*)::int AS d30,
             COUNT(DISTINCT session_id) FILTER (WHERE ${SEVEN})::int AS s7,
             COUNT(DISTINCT session_id)::int AS s30
      FROM page_views
      WHERE ${ARRIVALS}
      GROUP BY bucket
      ORDER BY d30 DESC, bucket
    `) as unknown as Promise<BucketRow[]>,
    db.execute(sql`
      SELECT utm_campaign AS campaign,
             STRING_AGG(DISTINCT COALESCE(utm_source, '—'), ', ') AS sources,
             COUNT(*) FILTER (WHERE ${SEVEN})::int AS d7,
             COUNT(*)::int AS d30
      FROM page_views
      WHERE ${ARRIVALS} AND utm_campaign IS NOT NULL
      GROUP BY utm_campaign
      ORDER BY d30 DESC, campaign
      LIMIT 10
    `) as unknown as Promise<CampaignRow[]>,
    // Bio links (utm_medium=bio) carry no campaign: this is where they show.
    db.execute(sql`
      SELECT utm_source, utm_medium,
             COUNT(*) FILTER (WHERE ${SEVEN})::int AS d7,
             COUNT(*)::int AS d30
      FROM page_views
      WHERE ${ARRIVALS} AND utm_source IS NOT NULL
      GROUP BY utm_source, utm_medium
      ORDER BY d30 DESC, utm_source
      LIMIT 10
    `) as unknown as Promise<TagRow[]>,
    db.execute(sql`
      SELECT SUBSTRING(source FROM 7) AS host,
             COUNT(*) FILTER (WHERE ${SEVEN})::int AS d7,
             COUNT(*)::int AS d30
      FROM page_views
      WHERE ${ARRIVALS} AND source LIKE 'other:%'
      GROUP BY host
      ORDER BY d30 DESC, host
      LIMIT 10
    `) as unknown as Promise<HostRow[]>,
  ]);

  const total30 = buckets.reduce((s, r) => s + r.d30, 0);
  const total7 = buckets.reduce((s, r) => s + r.d7, 0);

  return (
    <Card
      title="Sumber pengunjung · where visitors come from"
      hint={`${total7.toLocaleString("en-US")} arrivals · 7d · ${total30.toLocaleString("en-US")} · 30d · people only`}
    >
      <p className="text-[11px] text-slate-500">
        One arrival = the first page of a visit. Its source comes from the
        utm tags of the address when there are any (they win), else from the
        referrer&apos;s host. Only the host is kept, never the address. Bots
        are left out. Counting began with the 2026-12-11 deploy; older rows
        have no source.
      </p>
      {total30 === 0 ? (
        <div className="mt-3">
          <EmptyState
            title="No arrivals recorded yet"
            hint="Sources are recorded from the deploy that added them; the first visit from outside fills this."
          />
        </div>
      ) : (
        <>
          <div className="mt-3">
            <StackedBar
              total={total30}
              segments={buckets.map((r) => ({
                key: r.bucket,
                label: SOURCE_LABELS[r.bucket] ?? r.bucket,
                color: SOURCE_COLORS[r.bucket] ?? "bg-slate-300",
                value: r.d30,
              }))}
            />
          </div>
          <table className="mt-3 w-full text-sm max-md:block max-md:overflow-x-auto">
            <thead>
              <tr className="border-b border-slate-100 text-left text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2">Source</th>
                <th className="py-2 text-right">Arrivals 7d</th>
                <th className="py-2 text-right">Arrivals 30d</th>
                <th className="py-2 text-right">Sessions 30d</th>
                <th className="py-2 text-right">Share 30d</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((r) => (
                <tr key={r.bucket} className="border-b border-slate-50 last:border-0">
                  <td className="py-1.5 text-slate-800">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={`inline-block h-2.5 w-2.5 rounded-full ${SOURCE_COLORS[r.bucket] ?? "bg-slate-300"}`}
                      />
                      {SOURCE_LABELS[r.bucket] ?? r.bucket}
                      <code className="text-[10px] text-slate-400">{r.bucket}</code>
                    </span>
                  </td>
                  <td className="py-1.5 text-right tabular-nums text-slate-700">{r.d7}</td>
                  <td className="py-1.5 text-right tabular-nums text-slate-700">{r.d30}</td>
                  <td className="py-1.5 text-right tabular-nums text-slate-500">{r.s30}</td>
                  <td className="py-1.5 text-right tabular-nums text-slate-500">
                    {((r.d30 / total30) * 100).toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <MiniList
              title="Top utm_campaign · 30d"
              empty="No tagged campaign yet (post links: utm_medium=social&utm_campaign=<video-slug>)."
              rows={campaigns.map((c) => ({
                key: c.campaign,
                label: c.campaign,
                sub: c.sources,
                d7: c.d7,
                d30: c.d30,
              }))}
            />
            <MiniList
              title="utm_source / utm_medium · 30d"
              empty="No tagged arrivals yet."
              rows={tags.map((t) => ({
                key: `${t.utm_source}/${t.utm_medium ?? ""}`,
                label: `${t.utm_source} / ${t.utm_medium ?? "—"}`,
                d7: t.d7,
                d30: t.d30,
              }))}
            />
            <MiniList
              title="Top other: hosts · 30d"
              empty="No arrivals from other sites yet."
              rows={hosts.map((h) => ({ key: h.host, label: h.host, d7: h.d7, d30: h.d30 }))}
            />
          </div>
        </>
      )}
    </Card>
  );
}

function MiniList({
  title,
  empty,
  rows,
}: {
  title: string;
  empty: string;
  rows: Array<{ key: string; label: string; sub?: string; d7: number; d30: number }>;
}) {
  return (
    <div>
      <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {title}
      </h4>
      {rows.length === 0 ? (
        <p className="text-xs text-slate-500">{empty}</p>
      ) : (
        <ul className="space-y-1.5 text-sm">
          {rows.map((r) => (
            <li key={r.key} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-slate-700">
                <span className="font-mono text-xs">{r.label}</span>
                {r.sub && <span className="ml-1 text-[11px] text-slate-400">({r.sub})</span>}
              </span>
              <span className="shrink-0 tabular-nums text-slate-500">
                {r.d7} <span className="text-slate-300">/</span> {r.d30}
              </span>
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && (
        <p className="mt-1 text-[10px] text-slate-400">7d / 30d</p>
      )}
    </div>
  );
}
