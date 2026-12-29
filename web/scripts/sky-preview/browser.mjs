/** Chrome without a window on the pages that build.mjs drew; every fault of a page is printed. */
import puppeteer from "puppeteer-core";

import { serve } from "./serve.mjs";

export const SIZES = { laptop: [1440, 900], phone: [390, 844] };
export const pause = (ms) => new Promise((done) => setTimeout(done, ms));

export async function openBrowser() {
  const { port } = await serve();
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    headless: true,
    args: ["--hide-scrollbars", "--use-angle=metal", "--ignore-gpu-blocklist"],
  });
  process.on("exit", () => browser.process()?.kill("SIGKILL"));

  /** `size` = laptop, phone, or 820x1180. */
  return async function openPage(name, { size, light, query = "", nojs = false, calm = false, wait = 900 }) {
    const [width, height] = SIZES[size] ?? size.split("x").map(Number);
    const id = `${name}_${size}_${light}`;
    const page = await browser.newPage();
    page.on("pageerror", (e) => console.log("ERROR", id, e.message, e.stack?.split("\n")[1] ?? ""));
    page.on("console", (m) => /error|warn/.test(m.type()) && console.log("CONSOLE", id, m.text().slice(0, 600)));
    page.on("response", (r) => r.status() >= 400 && console.log("HTTP", r.status(), r.url()));
    if (nojs) await page.setJavaScriptEnabled(false);
    if (calm) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
    const phone = width < 760;
    await page.setViewport({ width, height, deviceScaleFactor: 1, isMobile: phone, hasTouch: phone });
    await page.goto(`http://127.0.0.1:${port}/${name}?cahaya=${light}${query && `&${query}`}`, { waitUntil: "load" });
    await pause(wait);
    return { page, id };
  };
}
