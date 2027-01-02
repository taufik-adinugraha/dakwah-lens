import "server-only";

import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * The flyers drawn so far, kept as files. Drawing one takes about three seconds of the one processor core the server
 * has, and a gallery shows dozens; before this every visitor had every picture drawn again.
 *
 * They lie in the container's temporary folder, so a deploy starts with none and a changed layout shows at once. A
 * changed briefing has another key. Drawing goes one at a time: each picture is a page in Chromium, and the server
 * has 2 GB.
 */
export type FlyerPictures = { full: Buffer; small: Buffer };

const FOLDER = join(tmpdir(), "dakwah-lens-flyers");
const ENDING = { full: "png", small: "webp" } as const;
/** Some passages on a flyer come from the kitab, which can be corrected without the briefing changing. */
const OLDEST_MS = 24 * 3_600_000;
/** Some two weeks of the six-card briefings, about 60 MB. The oldest go first. */
const MOST_FILES = 400;

const drawing = new Map<string, Promise<FlyerPictures>>();
let line: Promise<unknown> = Promise.resolve();

/** One after another, whatever is drawn: a flyer here, a PDF in lib/pdf-keep.ts. */
export function inLine<T>(draw: () => Promise<T>): Promise<T> {
  const one = line.then(draw);
  line = one.catch(() => {});
  return one;
}

/** Everything the picture is drawn from, in one short name. */
export const flyerKey = (from: unknown) =>
  createHash("sha256").update(JSON.stringify(from)).digest("hex").slice(0, 32);

export async function keptFlyer(
  key: string,
  size: keyof FlyerPictures,
  draw: () => Promise<FlyerPictures>,
  folder = FOLDER,
): Promise<Buffer> {
  const file = join(folder, `${key}.${ENDING[size]}`);
  try {
    if (Date.now() - (await stat(file)).mtimeMs < OLDEST_MS) return await readFile(file);
  } catch {
    // not drawn yet
  }
  let one = drawing.get(key);
  if (!one) {
    one = inLine(draw);
    drawing.set(key, one);
    void one
      .then((pictures) => keep(folder, key, pictures))
      .catch(() => {})
      .finally(() => drawing.delete(key));
  }
  return (await one)[size];
}

async function keep(folder: string, key: string, pictures: FlyerPictures) {
  await mkdir(folder, { recursive: true });
  for (const size of ["full", "small"] as const) {
    const file = join(folder, `${key}.${ENDING[size]}`);
    // Whoever reads at the same moment gets a whole file.
    await writeFile(`${file}.new`, pictures[size]);
    await rename(`${file}.new`, file);
  }
  const names = await readdir(folder);
  if (names.length <= MOST_FILES) return;
  const files = await Promise.all(
    names.map(async (name) => ({ name, at: (await stat(join(folder, name))).mtimeMs })),
  );
  files.sort((a, b) => a.at - b.at);
  for (const { name } of files.slice(0, names.length - MOST_FILES))
    await rm(join(folder, name), { force: true });
}
