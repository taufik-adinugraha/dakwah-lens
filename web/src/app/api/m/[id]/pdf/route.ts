import "server-only";
import { NextResponse } from "next/server";

import { flyerKey } from "@/lib/flyer/keep";
import { getBrowser } from "@/lib/flyer/render/browser";
import { keptPdf, NoPdf } from "@/lib/pdf-keep";
import { TEXT_SHEET } from "@/lib/pdf-page";
import { getBriefingBySlug } from "@/lib/briefing-data";

/**
 * GET /api/m/{briefSlug}/pdf
 *
 * Server-side PDF render of the Mahasiswa article page at /m/{slug}.
 * Same Puppeteer-based pipeline as /api/d/{brief}/{deliverable}/pdf.
 * A4 portrait, print-media CSS applied, 12mm margins. Drawn once and
 * kept for an hour, not for crawlers (lib/pdf-keep.ts).
 */
export const runtime = "nodejs";
export const maxDuration = 45;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const row = await getBriefingBySlug(id);
  if (!row) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const url = new URL(request.url);
  const lang = url.searchParams.get("lang") === "en" ? "en" : "id";
  // In-container Puppeteer fetch. Public-origin URL was producing
  // https://0.0.0.0:3000 in prod (Caddy forwards with that Host)
  // which Puppeteer SSL-errored on. Plain http://localhost:3000
  // works in dev and the Docker container.
  const internalBase =
    process.env.INTERNAL_BASE_URL ?? "http://localhost:3000";
  const pageUrl = `${internalBase}/${lang}/m/${id}?print=1`;

  const draw = async () => {
    const browser = await getBrowser();
    const page = await browser.newPage();
    try {
      await page.setViewport({ width: 1280, height: 1800, deviceScaleFactor: 2 });
      await page.emulateMediaType("print");
      await page.goto(pageUrl, { waitUntil: "networkidle0", timeout: 25_000 });
      return Buffer.from(await page.pdf(TEXT_SHEET));
    } finally {
      await page.close();
    }
  };
  let pdf: Buffer;
  try {
    // The text is in the key, so a corrected article is drawn again.
    pdf = await keptPdf(request, flyerKey(["m", id, lang, row.summaryMd, row.summaryMdEn]), draw);
  } catch (err) {
    if (err instanceof NoPdf) return err.answer();
    throw err;
  }

  const filename = `dakwah-lens_${id}_mahasiswa-article.pdf`;
  return new NextResponse(new Uint8Array(pdf), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "public, max-age=3600",
    },
  });
}
