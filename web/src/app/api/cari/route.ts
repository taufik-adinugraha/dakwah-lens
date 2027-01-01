import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { getSiteSearch } from "@/lib/site-search";
import { EACH } from "@/sky/pages/search/asked";

/**
 * The search of the site while somebody types (`?q=…&ketik=1`: the last word may be unfinished). It costs nothing
 * (lib/site-search), but the server has one processor core, so nobody gets more of it than quick typing needs.
 */
export async function GET(req: Request): Promise<Response> {
  const ip = await getClientIp();
  if (ip && !checkRateLimit(`cari:${ip}`, 240, 60_000).ok) return new Response(null, { status: 429 });
  const asked = new URL(req.url).searchParams;
  const search = await getSiteSearch();
  return Response.json(search.answer(asked.get("q") ?? "", { unfinished: asked.has("ketik"), each: EACH }), {
    headers: { "Cache-Control": "private, max-age=300" },
  });
}
