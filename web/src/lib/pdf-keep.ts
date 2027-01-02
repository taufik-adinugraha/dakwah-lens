import "server-only";

import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { inLine } from "@/lib/flyer/keep";
import { isBotUserAgent } from "@/lib/bot-agent";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

/**
 * The PDFs of our texts, drawn by Chromium and kept for an hour as files.
 *
 * Every visit used to open a page in Chromium, as many at once as were asked for, on a server with 2 GB.
 * Most of those visits were not people: in the last two weeks of December 2026 the web server wrote down
 * 211 of these addresses whose reader went away before the PDF was done, 85 of them Meta's crawler, which
 * does not keep to robots.txt. So now: a crawler gets none, one sheet is drawn at a time (in one line with
 * the flyers), a line that is too long says "later", and a sheet drawn once serves everybody for an hour.
 */
const FOLDER = join(tmpdir(), "dakwah-lens-pdfs");
/** As long as the browser may keep it (Cache-Control in the routes). */
const OLDEST_MS = 3_600_000;
/** About 300 KB each. The oldest go first. */
const MOST_FILES = 150;
/** Each takes some seconds, and a visitor does not wait longer than half a minute. */
const MOST_WAITING = 6;

/** New sheets for one address in ten minutes. A whole class behind one address asks for the same few. */
const DRAWN_PER_ADDRESS = 20;
const TEN_MINUTES = 10 * 60_000;

/** They fetch the address somebody has just sent to a friend, and show its name. */
const LINK_PREVIEW = /facebookexternalhit|whatsapp\/|telegrambot|twitterbot|tiktok|linkedinbot|discordbot|slackbot/i;

/** Why there is no PDF: the number of the answer. */
export class NoPdf extends Error {
  constructor(readonly status: 403 | 429 | 503) {
    super(`no PDF: ${status}`);
  }

  answer(): Response {
    return new Response(null, {
      status: this.status,
      headers: { "Cache-Control": "no-store", ...(this.status === 403 ? {} : { "Retry-After": "60" }) },
    });
  }
}

const drawing = new Map<string, Promise<Buffer>>();
let waiting = 0;

/** `key`: what the sheet is made from, letters, digits and dashes only (flyerKey). Throws NoPdf. */
export async function keptPdf(request: Request, key: string, draw: () => Promise<Buffer>, folder = FOLDER): Promise<Buffer> {
  const agent = request.headers.get("user-agent");
  if (isBotUserAgent(agent) && !LINK_PREVIEW.test(agent ?? "")) throw new NoPdf(403);

  const file = join(folder, `${key}.pdf`);
  try {
    if (Date.now() - (await stat(file)).mtimeMs < OLDEST_MS) return await readFile(file);
  } catch {
    // not drawn yet
  }
  const already = drawing.get(key);
  if (already) return already;

  const ip = await getClientIp();
  if (waiting >= MOST_WAITING) throw new NoPdf(503);
  if (ip && !checkRateLimit(`pdf:${ip}`, DRAWN_PER_ADDRESS, TEN_MINUTES).ok) throw new NoPdf(429);
  // Somebody else may have asked for it in the meantime.
  const now = drawing.get(key);
  if (now) return now;

  waiting++;
  const one = inLine(draw).finally(() => waiting--);
  drawing.set(key, one);
  void one
    .then((pdf) => keep(folder, key, pdf))
    .catch(() => {})
    .finally(() => drawing.delete(key));
  return one;
}

async function keep(folder: string, key: string, pdf: Buffer) {
  await mkdir(folder, { recursive: true });
  const file = join(folder, `${key}.pdf`);
  // Whoever reads at the same moment gets a whole file.
  await writeFile(`${file}.new`, pdf);
  await rename(`${file}.new`, file);
  const names = await readdir(folder);
  if (names.length <= MOST_FILES) return;
  const files = await Promise.all(names.map(async (name) => ({ name, at: (await stat(join(folder, name))).mtimeMs })));
  files.sort((a, b) => a.at - b.at);
  for (const { name } of files.slice(0, names.length - MOST_FILES)) await rm(join(folder, name), { force: true });
}
