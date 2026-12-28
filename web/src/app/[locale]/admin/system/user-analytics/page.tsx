import { sql } from "drizzle-orm";

import { db } from "@/db";
import { Card, HelpCallout, PageHeader, StatTile } from "../_ui";
import { requireSystemAccess } from "@/lib/superadmin";

/**
 * Accounts and what they save. Aggregates only: every query counts, none selects a row keyed to one
 * person. Until 2026-12-26 this page charted the sign-up questions, custom briefings and built
 * flyers; all three were retired. Learning progress stays in the visitor's browser
 * (lib/progress.ts), so it can't be counted here.
 *
 * Gated to system access by the parent layout (requireSystemAccess).
 */

export const dynamic = "force-dynamic";

const KIND_LABELS: Record<string, string> = { kitab: "Kitab passage", post: "Post" };

type Totals = {
  total: number;
  active: number;
  unconfirmed: number;
  shut_out: number;
  new_30d: number;
  savers: number;
};

export default async function AccountsPage() {
  await requireSystemAccess();
  const [totalsRows, savedRows] = (await Promise.all([
    db.execute(sql`
      SELECT
        count(*)::int AS total,
        count(*) FILTER (WHERE status = 'approved')::int AS active,
        count(*) FILTER (WHERE status = 'pending')::int AS unconfirmed,
        count(*) FILTER (WHERE status IN ('blocked', 'rejected'))::int AS shut_out,
        count(*) FILTER (WHERE created_at >= now() - interval '30 days')::int AS new_30d,
        (SELECT count(DISTINCT user_id)::int FROM bookmarks WHERE kind IN ('kitab', 'post')) AS savers
      FROM users
    `),
    db.execute(sql`
      SELECT kind, count(*)::int AS n FROM bookmarks WHERE kind IN ('kitab', 'post') GROUP BY kind ORDER BY n DESC
    `),
  ])) as unknown as [Totals[], Array<{ kind: string; n: number }>];
  const t = totalsRows[0];
  const most = Math.max(...savedRows.map((r) => r.n), 1);

  return (
    <div>
      <PageHeader
        badge="Totals only · no individual data"
        title="Accounts"
        subtitle="How many accounts there are and what people save with them."
      />

      <HelpCallout title="What this shows">
        <p>
          An account is active as soon as its email is confirmed; no approval is needed. Learning progress (Qur&apos;an
          words, lessons, atlas places) is kept in each visitor&apos;s browser, so it can&apos;t be counted here.
        </p>
      </HelpCallout>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Accounts" value={t.total.toLocaleString()} />
        <StatTile label="Active" value={t.active.toLocaleString()} accent="emerald" />
        <StatTile label="Email not confirmed" value={t.unconfirmed.toLocaleString()} accent="amber" />
        <StatTile label="Blocked" value={t.shut_out.toLocaleString()} accent="rose" />
        <StatTile label="New (30 days)" value={t.new_30d.toLocaleString()} />
        <StatTile label="Saved something" value={t.savers.toLocaleString()} accent="brand" />
      </div>

      <Card title="Saved items">
        {savedRows.length > 0 ? (
          <ul className="space-y-3">
            {savedRows.map((r) => (
              <li key={r.kind}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="text-slate-800">{KIND_LABELS[r.kind] ?? r.kind}</span>
                  <span className="tabular-nums text-slate-500">{r.n.toLocaleString()}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-brand-500" style={{ width: `${(r.n / most) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Nothing saved yet.</p>
        )}
      </Card>
    </div>
  );
}
