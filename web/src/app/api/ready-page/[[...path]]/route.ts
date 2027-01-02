import { createHash } from "node:crypto";
import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";

import { DRAW_HEADER, isReadyPage } from "@/lib/ready-page";
import { cached } from "@/lib/stale-while-revalidate";

/**
 * The public pages, kept ready for a minute. `src/proxy.ts` sends a visit here when `readyPagePath`
 * (lib/ready-page.ts) allows it; there also stands why nothing personal can be in such a page.
 *
 * The page is drawn by asking this same server for it, once, without cookies. For a minute everybody
 * gets that copy; after that the next visitor still gets it at once while a new one is drawn. A copy
 * older than five minutes is not handed out: that visitor waits for a new one. Many visitors at the
 * same moment wait for one drawing together.
 *
 * Off switch without a deploy: READY_PAGES=off in the server's .env, then restart `web`.
 */
export const dynamic = "force-dynamic";

const TTL_MS = 60_000;
const MAX_STALE_MS = 5 * 60_000;
/** All kept pages together, compressed: about 100 to 150 pages. The server has 2 GB in all. */
const MAX_BYTES = 8 * 1024 * 1024;
const DRAW_TIMEOUT_MS = 20_000;

const zip = promisify(gzip);
const unzip = promisify(gunzip);

type Page = { status: number; type: string; link: string | null; location: string | null; body: Buffer; tag: string };

/** A page that is right for this visitor but must not be kept: "not found", a redirect, or one whose
 *  middle could not be drawn. */
class NotKept extends Error {
  constructor(readonly page: Page) {
    super(`answer ${page.status} is not kept`);
  }
}

/** React leaves one of these marks where a part of the page failed or was "not found"; the browser
 *  then shows the error or the 404 there, although the answer says 200. */
const failedPart = (html: Buffer) => html.includes("<!--$!-->") || html.includes("$RX(");

async function draw(path: string): Promise<Page> {
  const res = await fetch(`http://127.0.0.1:${process.env.PORT || 3000}${path}`, {
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(DRAW_TIMEOUT_MS),
    headers: {
      accept: "text/html",
      "accept-encoding": "identity",
      // For the readers behind link previews Next puts title, description and picture into the head
      // instead of sending them later. A kept page goes to those readers too.
      "user-agent": "Dakwah-Lens (WhatsApp)",
      [DRAW_HEADER]: "1",
    },
  });
  if (res.status >= 500) throw new Error(`${path} answered ${res.status}`);
  const html = Buffer.from(await res.arrayBuffer());
  const page: Page = {
    status: res.status,
    type: res.headers.get("content-type") ?? "text/html; charset=utf-8",
    link: res.headers.get("link"),
    location: res.headers.get("location"),
    body: await zip(html),
    // "p": a browser that kept a page from before (see `answer`) must not be told that its copy is still good.
    tag: `"p${createHash("sha256").update(html).digest("base64url").slice(0, 22)}"`,
  };
  if (res.status !== 200 || failedPart(html)) throw new NotKept(page);
  return page;
}

async function answer(page: Page, request: Request): Promise<Response> {
  const headers = new Headers({
    "Content-Type": page.type,
    // The browser may keep it for "Back", but asks first (a 304 when unchanged). Not for anybody in
    // between, and not once the visitor's cookies are different: signing in gives another page.
    "Cache-Control": "private, no-cache",
    Vary: "Cookie, RSC",
  });
  if (page.status === 200) headers.set("ETag", page.tag);
  if (page.link) headers.set("Link", page.link);
  if (page.location) headers.set("Location", page.location);
  if (page.status === 200 && request.headers.get("if-none-match") === page.tag) {
    return new Response(null, { status: 304, headers });
  }
  // Always the plain page: Next compresses the answer itself. It does not let a route say that its body is compressed
  // (server/send-response.js drops `Content-Encoding` since 16.4), and then compresses it once more: on 2 January 2027
  // browsers showed the packed bytes as text for five minutes.
  return new Response(new Uint8Array(await unzip(page.body)), { status: page.status, headers });
}

export async function GET(request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const path = `/${((await params).path ?? []).join("/")}`;
  if (!isReadyPage(path)) return new Response("Not found", { status: 404 });
  try {
    const page = await cached(`ready-page:${path}`, () => draw(path), {
      ttlMs: TTL_MS,
      maxStaleMs: MAX_STALE_MS,
      retryMs: 10_000,
      limit: { group: "ready-page", max: MAX_BYTES, weigh: (p) => p.body.length },
    });
    return await answer(page, request);
  } catch (err) {
    if (err instanceof NotKept) return answer(err.page, request);
    console.warn(`[ready-page] ${path} is drawn for this visitor alone: ${err instanceof Error ? err.message : String(err)}`);
    // An address with anything after the "?" is never answered from here (readyPagePath).
    return new Response(null, { status: 307, headers: { Location: `${path}?fresh=1`, "Cache-Control": "no-store" } });
  }
}
