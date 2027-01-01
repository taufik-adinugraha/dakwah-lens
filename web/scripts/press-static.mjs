/**
 * node scripts/press-static.mjs <folder> ..
 *
 * Writes a .br (Brotli, about a sixth smaller than gzip) beside every script, style and data file of
 * these folders. Part of the image build (web/Dockerfile): deploy/web-static.sh then puts them where
 * Caddy sends them, so nothing has to be made smaller while a visitor waits.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { brotliCompressSync, constants } from "node:zlib";

const TEXT = /\.(js|css|json|svg)$/;
let files = 0, before = 0, after = 0;
for (const folder of process.argv.slice(2)) {
  for (const name of readdirSync(folder, { recursive: true })) {
    const path = join(folder, name);
    if (!TEXT.test(path) || !statSync(path).isFile()) continue;
    const text = readFileSync(path);
    if (text.length <= 1024) continue;
    const small = brotliCompressSync(text, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_SIZE_HINT]: text.length },
    });
    writeFileSync(`${path}.br`, small);
    files++;
    before += text.length;
    after += small.length;
  }
}
console.log(`${files} files: ${(before / 1e6).toFixed(2)} MB -> ${(after / 1e6).toFixed(2)} MB`);
