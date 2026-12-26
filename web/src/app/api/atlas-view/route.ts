import { trackPageView } from "@/lib/analytics";
import { atlasLocale, atlasView } from "@/lib/atlas-view";

/**
 * Atlas Dunia Islam is a static page outside this app (Caddy serves it), so it cannot call the
 * page-view server action. It reports here instead; the same rules apply (lib/analytics.ts):
 * no IP kept, bots flagged, never a failure that a visitor would notice.
 */
export async function POST(req: Request): Promise<Response> {
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return new Response(null, { status: 403 });
  const raw = await req.text().catch(() => "");
  if (raw.length > 6000) return new Response(null, { status: 413 });
  let view: ReturnType<typeof atlasView> = null;
  try {
    view = atlasView(JSON.parse(raw));
  } catch {
    // not JSON: nothing to store
  }
  if (view) await trackPageView({ ...view, locale: atlasLocale(req.headers.get("referer")) });
  return new Response(null, { status: 204 });
}
