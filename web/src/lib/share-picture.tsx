import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { SHARE_PICTURE } from "@/lib/share";

/**
 * The look of the picture under a shared link, all of it in this file: the
 * page's title over the whole width on forest green, the site's name small
 * below it.
 *
 * The font is a file in the repo (assets/og, SIL OFL 1.1, licence beside it):
 * without one next/og takes its own, and for a letter that font lacks it asks
 * Google while drawing.
 */
export type PictureText = {
  title: string;
  /** Plain words at the foot: what it is and its date. */
  line?: string;
};

const PAPER = "#fbfaf6";
const FOREST = "#0e5a3c";
const SIDE = 60;
const FOOT = 30;

let font: Promise<Buffer> | null = null;
const fraunces = () => (font ??= readFile(join(process.cwd(), "assets/og/Fraunces-Medium.ttf")));

/** Only letters the font has: the two Arabic honorifics as they are written in Indonesian, other
 *  Arabic script (which the drawing library cannot join) left out. */
export function drawable(text: string): string {
  return text
    .replace(/ﷺ/g, "saw.")
    .replace(/ﷻ/g, "Swt.")
    .replace(/[ʿʾ]/g, "’")
    .replace(/[^\u0020-\u007e\u00a0-\u0148\u1e00-\u1ef9\u2010-\u2022\u2026]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** The largest size at which the title still stands in the frame, no word cut in two. A letter of
 *  Fraunces is a little over half its size wide. */
export function titleSize(title: string): number {
  const words = title.split(" ");
  const width = SHARE_PICTURE.width - 2 * SIDE;
  const height = SHARE_PICTURE.height - 2 * SIDE - 2 * FOOT;
  for (let size = 168; size > 56; size -= 8) {
    const room = Math.floor(width / (size * 0.54));
    let lines = 1;
    let used = 0;
    for (const word of words) {
      if (used && used + 1 + word.length > room) {
        lines += 1;
        used = 0;
      }
      used += (used ? 1 : 0) + word.length;
    }
    if (words.every((w) => w.length <= room) && lines * size * 1.06 <= height) return size;
  }
  return 56;
}

async function draw({ title, line }: PictureText): Promise<Buffer> {
  const words = drawable(title);
  const picture = new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: SIDE,
          backgroundColor: FOREST,
          color: PAPER,
          fontFamily: "Fraunces",
        }}
      >
        <div style={{ fontSize: titleSize(words), lineHeight: 1.06, letterSpacing: "-0.02em", textWrap: "balance" }}>
          {words}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: FOOT, lineHeight: 1 }}>
          <div>dakwah-lens.id</div>
          <div>{drawable(line ?? "")}</div>
        </div>
      </div>
    ),
    { ...SHARE_PICTURE, fonts: [{ name: "Fraunces", data: await fraunces(), weight: 500, style: "normal" }] },
  );
  return Buffer.from(await picture.arrayBuffer());
}

let last: Promise<unknown> = Promise.resolve();

/** One picture at a time: the server is small, and nobody waits for a picture on the page itself. */
export function drawPicture(text: PictureText): Promise<Buffer> {
  const mine = last.then(() => draw(text));
  last = mine.catch(() => undefined);
  return mine;
}
