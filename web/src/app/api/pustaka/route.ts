import { getLibrary } from "@/lib/site-search";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { parseWeekParam } from "@/lib/week-filter";
import { askedOf } from "@/sky/pages/khutbah-kultum/asked";

/**
 * The list of the library while somebody chooses or types (`?jenis=kajian&week=…&tema=…&q=…`; `&ketik=1`: the last word
 * may be unfinished). It costs nothing (lib/library.ts); the limit is that of the search of the site, which it shares.
 */
export async function GET(req: Request): Promise<Response> {
  const ip = await getClientIp();
  if (ip && !checkRateLimit(`cari:${ip}`, 240, 60_000).ok) return new Response(null, { status: 429 });
  const query = Object.fromEntries(new URL(req.url).searchParams);
  const week = parseWeekParam(query.week);
  const library = await getLibrary(week);
  if (!library) return new Response(null, { status: 503 });
  const { kind, theme, query: words } = askedOf(query, library.themes());
  return Response.json(library.shelf({ kind, week, theme, query: words, unfinished: "ketik" in query }), {
    headers: { "Cache-Control": "private, max-age=300" },
  });
}
