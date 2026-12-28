import { hasLocale } from "next-intl";

import { routing } from "@/i18n/routing";
import { pictureText } from "@/lib/share-picture-text";
import { drawPicture } from "@/lib/share-picture";
import { cached } from "@/lib/stale-while-revalidate";

/** About 60 KB a picture; the ones asked for last are kept, 40 of them at most. */
const KEEP = { group: "share", max: 40 };
const DAY = 86_400_000;

/** The picture under a shared link: `/share/id/d/<briefing>/khutbah.png` for `/id/d/<briefing>/khutbah`. */
export async function GET(_request: Request, { params }: { params: Promise<{ locale: string; path: string[] }> }) {
  const { locale, path } = await params;
  const page = /^(.+)\.png$/.exec(path.join("/"))?.[1];
  const text = page && hasLocale(routing.locales, locale) ? await pictureText(locale, page) : null;
  if (!text) return new Response("Not found", { status: 404 });

  // Kept by its words, so a corrected title is drawn again.
  const png = await cached(`share:${text.title}|${text.line ?? ""}`, () => drawPicture(text), {
    ttlMs: 30 * DAY,
    maxStaleMs: 30 * DAY,
    limit: KEEP,
  });
  return new Response(new Uint8Array(png), {
    headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" },
  });
}
