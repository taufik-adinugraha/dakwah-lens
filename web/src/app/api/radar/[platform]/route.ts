import { NextResponse, type NextRequest } from "next/server";

import { DRILLDOWN_CONFIGS } from "@/data/drilldowns";
import { getCachedPlatformInsights } from "@/lib/radar-data";
import { sourceQuery, storiesOf } from "@/sky/pages/radar-source/data";

/**
 * GET /api/radar/<platform>?region=…|scope=…
 *
 * The stories closest to what dakwah needs, up to 300: the page shows the first ones and asks for these
 * when somebody wants more or chooses a tone. The same kept figures as the page (lib/radar-data.ts),
 * nothing about the reader.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ platform: string }> }) {
  const { platform } = await params;
  if (!Object.hasOwn(DRILLDOWN_CONFIGS, platform)) return NextResponse.json({ stories: [] }, { status: 404 });
  const { scope, region } = sourceQuery(platform, Object.fromEntries(request.nextUrl.searchParams));
  const live = await getCachedPlatformInsights(platform, { scope, region });
  return NextResponse.json(
    { stories: live ? storiesOf(live) : [] },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
