/**
 * Photographs of what build.mjs drew, in a Chrome without a window, and every message of its console.
 *
 *   node scripts/sky-preview/photo.mjs about
 *     --light siang,malam        pagi, siang, sore, malam (all four)
 *     --size laptop,phone        1440x900 and 390x844 (both), or any like 820x1180
 *     --at 0,.kami,end           places: pixels, end, end-900, a selector (comes to the middle)
 *     --out <folder>             (.sky-preview/photos)
 *     --query gl=0               more for the address: without WebGL
 *     --nojs --calm --up         without scripts; reduced motion; the header back in view
 *     --run "<js>"               run in the page before the first picture, its answer is printed
 *     --wait 900                 milliseconds before the first picture
 */
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { openBrowser, pause } from "./browser.mjs";

const { values: ask, positionals: pages } = parseArgs({
  allowPositionals: true,
  options: {
    light: { type: "string", default: "pagi,siang,sore,malam" },
    size: { type: "string", default: "laptop,phone" },
    at: { type: "string", default: "0" },
    out: { type: "string", default: path.resolve(import.meta.dirname, "../../.sky-preview/photos") },
    query: { type: "string", default: "" },
    run: { type: "string" },
    wait: { type: "string", default: "900" },
    nojs: { type: "boolean" },
    calm: { type: "boolean" },
    up: { type: "boolean" },
  },
});
fs.mkdirSync(ask.out, { recursive: true });
const open = await openBrowser();

for (const name of pages)
  for (const size of ask.size.split(","))
    for (const light of ask.light.split(",")) {
      const { page, id } = await open(name, { ...ask, size, light, wait: Number(ask.wait) });
      if (ask.nojs) {
        await page.screenshot({ path: `${ask.out}/${id}_nojs.jpg`, type: "jpeg", quality: 85, fullPage: true });
        await page.close();
        continue;
      }
      const [full, wide, state] = await page.evaluate(() => {
        const e = document.documentElement;
        return [e.scrollHeight, e.scrollWidth - e.clientWidth, e.className.replace(/\S*font\S*/g, "").trim()];
      });
      console.log(id, `${full}px high`, wide > 0 ? `${wide}px TOO WIDE` : "", state);
      for (const [i, place] of ask.at.split(",").entries()) {
        const y = await page.evaluate((p) => {
          if (/^end(-\d+)?$/.test(p)) return document.documentElement.scrollHeight + Number(p.slice(3));
          if (/^\d+$/.test(p)) return Number(p);
          const box = document.querySelector(p)?.getBoundingClientRect();
          if (!box) return null;
          return Math.max(0, Math.round(box.top + scrollY + box.height / 2 - innerHeight / 2));
        }, place);
        if (y === null) {
          console.log(id, `has no ${place}`);
          continue;
        }
        if (y || i) {
          // Scrolled in steps, as by hand; `--up` ends with a small move back.
          await page.evaluate(
            async (to, up) => {
              const from = scrollY;
              const step = (at) => new Promise((done) => (scrollTo(0, at), requestAnimationFrame(done)));
              for (let k = 1; k <= 8; k++) await step(from + ((to - from) * k) / 8);
              if (up) for (const more of [60, 40, 20, 0]) await step(to + more);
            },
            y,
            ask.up,
          );
          await pause(500);
        }
        if (ask.run && !i) {
          console.log(id, "run:", JSON.stringify(await page.evaluate(ask.run)));
          await pause(500);
        }
        await page.screenshot({ path: `${ask.out}/${id}_${i}.jpg`, type: "jpeg", quality: 85 });
      }
      await page.close();
    }
console.log(`Photos in ${ask.out}`);
process.exit(0);
