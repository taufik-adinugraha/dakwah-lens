import { sql } from "drizzle-orm";

import { db } from "@/db";
import { ACTIVITY_FROM, type ActivityEvent } from "@/lib/activity";
import { mediaVideos } from "@/lib/media-videos";
import { Card, EmptyState } from "../_ui";
import { PART_LABELS, PART_OF_PATH } from "./parts";

/**
 * What visitors do on a page (owner 2026-12-26: "it's important for analysis"): the rows of
 * activity_events, which hold no bots and none of our own admins (app/api/activity/route.ts).
 * Every number is the last 30 days: how often, and by how many different visitors.
 */

type Count = { n: number; people: number };
type TargetRow = Count & { event: ActivityEvent; target: string };
type ReadRow = Count & { part: string; median: number };

const SINCE = sql`occurred_at >= now() - interval '30 days'`;
const TOP = 8;

const ZONES: Record<string, string> = {
  doors: "Home doors",
  header: "Menu",
  footer: "Footer",
  picks: "Picks of the week",
  themes: "Weekly themes",
  page: "In the page",
};
const PLACES: Record<string, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  tiktok: "TikTok",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  x: "X",
  line: "Line",
  email: "E-mail",
  device: "The phone's own share menu",
  link: "Link",
  daleel: "Verse or hadith",
  text: "Whole text",
  markdown: "Whole text (markdown)",
  selection: "Selected text",
  on: "Sound switched on",
  off: "Sound switched off",
};

/** `doors:/media/video` → "Home doors → /media/video". */
function openLabel(target: string): string {
  const at = target.indexOf(":");
  const zone = target.slice(0, at);
  return `${ZONES[zone] ?? zone} → ${target.slice(at + 1)}`;
}
const minutes = (s: number) => (s < 60 ? `${Math.round(s)} s` : `${(s / 60).toFixed(1)} min`);

export async function Activity() {
  if (new Date().getTime() < ACTIVITY_FROM) {
    return (
      <Card title="Activity: what people do">
        <EmptyState
          title="Counting starts on 9 January 2027"
          hint="The privacy page promises two weeks' notice; until then the site shows a one-line notice. Links pressed, videos, downloads, shares, reading time and the atlas appear here from that day."
        />
      </Card>
    );
  }
  const [targets, reads, empty, videos] = await Promise.all([
    // All events with a target are few kinds of rows; the lists below take the top of each.
    db.execute(sql`
      SELECT event, target, COUNT(*)::int AS n, COUNT(DISTINCT session_id)::int AS people
      FROM activity_events
      WHERE ${SINCE} AND target IS NOT NULL
      GROUP BY event, target
      ORDER BY n DESC, target
    `) as unknown as Promise<TargetRow[]>,
    // One reading = everything one visitor read of one page on one day.
    db.execute(sql`
      SELECT part, PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY s)::int AS median,
             COUNT(*)::int AS n, COUNT(DISTINCT session_id)::int AS people
      FROM (
        SELECT ${PART_OF_PATH} AS part, session_id, SUM(seconds) AS s
        FROM activity_events
        WHERE ${SINCE} AND event = 'read'
        GROUP BY path, session_id, (occurred_at AT TIME ZONE 'Asia/Jakarta')::date
      ) reading
      GROUP BY part
      ORDER BY n DESC
    `) as unknown as Promise<ReadRow[]>,
    db.execute(sql`
      SELECT COUNT(*)::int AS n, COUNT(DISTINCT session_id)::int AS people
      FROM activity_events
      WHERE ${SINCE} AND event = 'search_empty'
    `) as unknown as Promise<Count[]>,
    mediaVideos(),
  ]);

  const of = (...events: ActivityEvent[]) => targets.filter((r) => events.includes(r.event));
  const title = (id: string) => videos.find((v) => v.youtubeId === id)?.title ?? id;
  const ends = new Map(of("video_end").map((r) => [r.target, r.n]));
  const eventEnds = new Map(of("atlas_event_end").map((r) => [r.target, r.n]));
  const named = (r: TargetRow) => PLACES[r.target] ?? r.target;

  return (
    <Card title="Activity: what people do · 30d" hint="how often · by how many visitors">
      {targets.length === 0 && reads.length === 0 ? (
        <EmptyState title="Nothing yet" hint="The first visitor's actions fill this." />
      ) : (
        <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
          <Bars title="Links pressed" rows={of("open").map((r) => ({ ...r, label: openLabel(r.target) }))} />
          <Bars title="Went to our platforms and other sites" rows={of("out").map((r) => ({ ...r, label: named(r) }))} />
          <Bars
            title="Videos started"
            rows={of("video_play").map((r) => ({
              ...r,
              label: title(r.target),
              note: `${ends.get(r.target) ?? 0} watched to the end`,
            }))}
          />
          <Bars
            title="Reading time"
            rows={reads.map((r) => ({
              ...r,
              target: r.part,
              label: PART_LABELS[r.part] ?? r.part,
              note: `half of them longer than ${minutes(r.median)}`,
            }))}
          />
          <Bars title="Downloads" rows={of("download").map((r) => ({ ...r, label: r.target.replace(":", ": ") }))} />
          <Bars title="Shared" rows={of("share").map((r) => ({ ...r, label: named(r) }))} />
          <Bars title="Copied" rows={of("copy").map((r) => ({ ...r, label: named(r) }))} />
          <Bars
            title="Kitab searches that found nothing"
            rows={empty.filter((r) => r.n > 0).map((r) => ({ ...r, target: "kitab", label: "Searches" }))}
          />
          <Bars title="Atlas: stories opened" rows={of("atlas_story").map((r) => ({ ...r, label: r.target }))} />
          <Bars
            title="Atlas: events played"
            rows={of("atlas_event").map((r) => ({
              ...r,
              label: r.target,
              note: `${eventEnds.get(r.target) ?? 0} to the end`,
            }))}
          />
          <Bars
            title="Atlas: walks and years"
            rows={of("atlas_walk", "atlas_years").map((r) => ({
              ...r,
              target: `${r.event}:${r.target}`,
              label: `${r.event === "atlas_walk" ? "Walk" : "Through the years"}: ${r.target}`,
            }))}
          />
          <Bars title="Atlas: sound" rows={of("atlas_sound").map((r) => ({ ...r, label: named(r) }))} />
        </div>
      )}
    </Card>
  );
}

function Bars({
  title,
  rows,
}: {
  title: string;
  rows: Array<Count & { target: string; label: string; note?: string }>;
}) {
  const most = rows[0]?.n ?? 0;
  return (
    <div className="min-w-0">
      <h4 className="mb-2 text-xs font-semibold text-slate-600">{title}</h4>
      {rows.length === 0 ? (
        <p className="text-xs text-slate-500">None yet.</p>
      ) : (
        <ul className="space-y-2 text-sm">
          {rows.slice(0, TOP).map((r) => (
            <li key={r.target}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-slate-800" title={r.label}>
                  {r.label}
                  {r.note && <span className="ml-1.5 text-xs text-slate-500">{r.note}</span>}
                </span>
                <span className="shrink-0 tabular-nums text-slate-600">
                  {r.n.toLocaleString("en-US")} <span className="text-slate-500">· {r.people.toLocaleString("en-US")}</span>
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-forest" style={{ width: `${Math.max(2, (r.n / most) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
