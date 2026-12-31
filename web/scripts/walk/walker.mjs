/**
 * What every part of the walk uses: a Chrome without a window, a "person" with a browser of their own, steps that end
 * in a picture, and the watch over everything that goes wrong meanwhile (console, answers of 400 and up, the server's
 * log, sideways scrolling, English where Indonesian belongs).
 */
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer";

import { newLines } from "./server-log.mjs";

export const BASE = process.env.WALK_URL ?? "http://localhost:3000";
export const SCREENS = {
  phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  laptop: { width: 1427, height: 695, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
};
const AGENTS = {
  phone:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
  laptop:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36",
};
/** "2026-12-31", the day in Jakarta. */
export const dayOf = (date) => new Date(date.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
export const pause = (ms) => new Promise((done) => setTimeout(done, ms));

/** Words that only stand on a page when a text was forgotten, and faults that show as text. */
const ENGLISH =
  /\b(the|and|your|you|please|with|this|sign (?:in|up|out)|log ?in|loading|submit|search|settings|not found|something went wrong|click|read more|close|cancel|undefined|NaN|null|MISSING_MESSAGE)\b|\[object|\b[A-Z][A-Za-z]+\.[a-z]+_[a-z_]+\b/g;

/** What isn't said by the site in its own words: a passage marked as English, a written script, what only a robot sees. */
const NOT_OURS = "[aria-hidden=true], [lang=en], .naskah, .prompter, script, style, noscript, textarea";

export async function openWalk({ screen, part, out }) {
  fs.mkdirSync(out, { recursive: true });
  const downloads = path.join(out, "downloads");
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME ?? "/usr/bin/google-chrome",
    headless: true,
    args: [
      "--no-sandbox",
      "--hide-scrollbars",
      "--enable-unsafe-swiftshader",
      "--ignore-gpu-blocklist",
      "--lang=id-ID",
      "--disable-features=HttpsUpgrades",
    ],
  });
  /** Everything of this walk, for the report. */
  const steps = [];
  let people = 0;

  /** Somebody with a browser of their own: nothing kept, an address of their own (the site counts tries per address). */
  async function person(name) {
    const context = await browser.createBrowserContext();
    await context.overridePermissions(new URL(BASE).origin, ["clipboard-read", "clipboard-write"]);
    const address = `203.0.113.${++people + (screen === "phone" ? 0 : 100)}`;
    /** What went wrong in the browser since the last step. */
    let faults = [];
    /** Answers the next step expects, like 404: they are no fault there. */
    let expected = [];
    /** What the browser asked in a window of its own ("Sure?"); the answer is always yes. */
    const said = [];

    async function tab() {
      const page = await context.newPage();
      await page.setUserAgent({ userAgent: AGENTS[screen] });
      await page.setExtraHTTPHeaders({ "accept-language": "id-ID,id;q=0.9" });
      await page.emulateTimezone("Asia/Jakarta");
      await page.setViewport(SCREENS[screen]);
      page.on("dialog", (d) => {
        said.push(d.message());
        void d.accept();
      });
      // A headless Chrome has no printer, and only a phone has a share menu: both write down that they were asked.
      await page.evaluateOnNewDocument((phone) => {
        window.asked = [];
        window.print = () => window.asked.push("print");
        // Sharing on a laptop opens WhatsApp: noted, not opened (nothing goes out, and this page stays in front).
        window.open = (to) => void window.asked.push(`a new tab at ${new URL(to, location.href).host}`);
        if (phone) {
          navigator.canShare = () => true;
          navigator.share = async (what) => void window.asked.push(`share ${what.url ?? ""} ${what.files?.length ?? 0} files`);
        }
        const copy = navigator.clipboard?.writeText.bind(navigator.clipboard);
        if (copy)
          navigator.clipboard.writeText = (text) =>
            copy(text).catch((e) => {
              window.asked.push(`copying failed: ${e.name} ${e.message}`);
              throw e;
            });
      }, screen === "phone");
      const cdp = await page.createCDPSession();
      // The address the server counts tries by: only for our own server, another one would refuse the header.
      cdp.on("Fetch.requestPaused", ({ requestId, request }) => {
        const headers = Object.entries({ ...request.headers, "x-forwarded-for": address }).map(([name, value]) => ({ name, value }));
        void cdp.send("Fetch.continueRequest", { requestId, headers }).catch(() => {});
      });
      await cdp.send("Fetch.enable", { patterns: [{ urlPattern: `${BASE}/*` }] });
      await cdp.send("Browser.setDownloadBehavior", {
        behavior: "allow",
        browserContextId: context.id,
        downloadPath: downloads,
        eventsEnabled: true,
      });
      page.on("pageerror", (e) => faults.push(`script: ${e.message}`));
      page.on("console", (m) => {
        if (m.type() !== "error" && !/hydrat/i.test(m.text())) return;
        const from = m.location()?.url ?? "";
        // The answer itself is written down below, with its address.
        if (/Failed to load resource/.test(m.text())) return;
        faults.push(`console: ${m.text().slice(0, 300)}${from ? ` (${from.replace(BASE, "")})` : ""}`);
      });
      page.on("response", (r) => {
        if (r.status() < 400) return;
        const url = r.url();
        const ours = url.startsWith(BASE);
        if (ours && expected.includes(r.status())) return;
        faults.push(`answer ${r.status()}: ${ours ? url.slice(BASE.length) : url}`.slice(0, 300));
      });
      page.on("requestfailed", (r) => {
        const why = r.failure()?.errorText ?? "";
        if (!r.url().startsWith(BASE) || /ABORTED/.test(why)) return;
        faults.push(`request failed: ${r.url().slice(BASE.length)} ${why}`);
      });
      return page;
    }
    const page = await tab();

    const self = {
      name,
      page,
      tab,
      said,
      expect: (...statuses) => (expected = statuses),
      takeFaults() {
        const got = [...new Set(faults)];
        faults = [];
        expected = [];
        return got;
      },
      async go(to, { on = page } = {}) {
        const answer = await on.goto(to.startsWith("http") ? to : BASE + to, { waitUntil: "load", timeout: 45_000 });
        await ready(on);
        return answer;
      },
      close: () => context.close(),
    };
    return self;
  }

  /**
   * One step of the walk: what is done, a picture of how the page then looks, and everything that went wrong meanwhile.
   * A step that fails is written down and the walk goes on. `english: false` for the pages of the owner.
   */
  async function step(who, no, title, act, { english = true, on, expect = [] } = {}) {
    const started = Date.now();
    const page = on?.() ?? who.page;
    who.expect(...expect);
    const at = String(steps.length + 1).padStart(2, "0");
    const entry = { no, title, ok: true, notes: [], faults: [], picture: null };
    steps.push(entry);
    const note = (words) => entry.notes.push(words);
    try {
      await act({ page, note });
    } catch (e) {
      entry.ok = false;
      entry.error = String(e?.message ?? e).slice(0, 600);
    }
    try {
      const shown = on?.() ?? who.page;
      await pause(350);
      entry.picture = `${part}-${screen}-${at}.jpg`;
      const look = await shown.evaluate(looksWrong, ENGLISH.source, NOT_OURS, SCREENS[screen].width);
      entry.path = look.path.replace(/token=[^&]+/, "token=…");
      entry.faults.push(...look.faults);
      entry.notes.push(...look.cut.map((w) => `cut off at the edge: "${w}"`));
      if (english && look.found.length) entry.faults.push(...[...new Set(look.found)].slice(0, 6).map((w) => `English? "${w}"`));
      await shown.screenshot({ path: path.join(out, entry.picture), type: "jpeg", quality: 72 });
    } catch (e) {
      entry.faults.push(`no picture: ${String(e.message).slice(0, 200)}`);
      entry.picture = null;
    }
    entry.faults.push(...who.takeFaults(), ...newLines());
    entry.ms = Date.now() - started;
    const mark = !entry.ok ? "FAILED" : entry.faults.length ? "ok, but" : "ok";
    console.log(`${mark.padEnd(7)} ${no} ${title} (${entry.ms} ms)`);
    if (entry.error) console.log(`        ${entry.error}`);
    for (const line of [...entry.notes.map((n) => `. ${n}`), ...entry.faults.map((f) => `! ${f}`)])
      console.log(`        ${line}`);
    return entry.ok;
  }

  async function close() {
    fs.writeFileSync(path.join(out, `${part}-${screen}.json`), JSON.stringify({ part, screen, steps }, null, 1));
    await browser.close();
    return steps;
  }
  return { person, step, close, downloads, screen, phone: screen === "phone" };
}

/** In the page: what a person would see is wrong with it, wherever they are on it. */
function looksWrong(english, notOurs, width) {
  const e = document.documentElement;
  const faults = [];
  // Sideways: `clip` and `hidden` on the page hold it still, whatever lies beside it.
  const held = [e, document.body].some((n) => /clip|hidden/.test(getComputedStyle(n).overflowX));
  const beside = Math.max(e.scrollWidth, document.body.scrollWidth) - e.clientWidth;
  if (!held && beside > 1) faults.push(`can be scrolled sideways by ${beside} px`);
  if (Math.abs(scrollX) > 1) faults.push(`stands ${Math.round(scrollX)} px to the side`);
  if (innerWidth > width + 1) faults.push(`is ${innerWidth} px wide on a screen of ${width}`);

  // The menu in the middle and the tools beside it: a longer name must not push one over the other.
  const shown = (css) => [...document.querySelectorAll(css)].filter((n) => n.checkVisibility()).map((n) => n.getBoundingClientRect());
  const tools = shown(".atas .alat > *");
  const over = shown(".atas .bagian a").flatMap((m) => tools.filter((r) => m.top < r.bottom && r.top < m.bottom && m.left < r.right).map((r) => m.right - r.left));
  if (Math.max(0, ...over) > 1) faults.push(`the menu lies ${Math.round(Math.max(...over))} px over the tools beside it`);

  const found = [];
  const cut = new Set();
  const lines = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = lines.nextNode(); n; n = lines.nextNode()) {
    const words = n.data.replace(/\s+/g, " ").trim();
    const by = n.parentElement;
    if (!words || !by.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    if (!by.closest(notOurs))
      for (const m of words.matchAll(new RegExp(english, "g"))) found.push(words.slice(Math.max(0, m.index - 40), m.index + 50));
    // Words in sight that the edge of the screen cuts through, outside of what is meant to be moved by hand.
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight || r.width < 3 || r.right <= 3 || r.left >= width - 3) continue;
    if (r.left >= -3 && r.right <= width + 3) continue;
    // Kept for those who listen to the page, not to be seen.
    if (by.getBoundingClientRect().width < 4 || getComputedStyle(by).clipPath !== "none") continue;
    let moved = false;
    for (let p = by; p && p !== document.body; p = p.parentElement) moved ||= /auto|scroll/.test(getComputedStyle(p).overflowX);
    if (!moved) cut.add(words.slice(0, 60));
  }
  return { faults, found, cut: [...cut].slice(0, 5), path: location.pathname + location.search };
}

/** The scripts of a page of the new design are at work (`siap`); the pages under /admin only have to be there. */
export async function ready(page) {
  await page
    .waitForFunction(
      () => {
        const c = document.documentElement.classList;
        return document.readyState === "complete" && (!document.querySelector("header.atas") || c.contains("siap") || c.contains("tanpa-gl"));
      },
      { timeout: 20_000 },
    )
    .catch(() => {});
  await pause(500);
}

/** The first thing that matches and can be seen; waits for it. `text` is part of its words, or a RegExp. */
export async function find(page, selector, { text, timeout = 12_000 } = {}) {
  const words = text instanceof RegExp ? { source: text.source, flags: text.flags } : text;
  const handle = await page
    .waitForFunction(
      (css, want) => {
        const fits = (e) => {
          if (!want) return true;
          const all = `${e.innerText ?? ""} ${e.getAttribute("aria-label") ?? ""}`;
          return typeof want === "string" ? all.includes(want) : new RegExp(want.source, want.flags).test(all);
        };
        return [...document.querySelectorAll(css)].find(
          (e) => e.checkVisibility({ visibilityProperty: true, opacityProperty: false }) && e.getClientRects().length > 0 && fits(e),
        );
      },
      { timeout, polling: 100 },
      selector,
      words ?? null,
    )
    .catch(() => null);
  if (!handle) throw new Error(`not on the page: ${selector}${text ? ` with "${text}"` : ""}`);
  return handle.asElement();
}

export const isThere = (page, selector, options) =>
  find(page, selector, { timeout: 1_500, ...options }).then(
    () => true,
    () => false,
  );

/** Presses it as a person does: it has to be in sight, stand still, and nothing may lie over it. */
export async function press(page, target, options = {}) {
  const element = typeof target === "string" ? await find(page, target, options) : target;
  const point = await element.evaluate(async (e) => {
    const box = () => e.getBoundingClientRect();
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    const stands = async () => {
      let last = box(), still = 0;
      for (const end = performance.now() + 2_500; performance.now() < end && still < 4; ) {
        await frame();
        const b = box();
        still = Math.abs(b.top - last.top) + Math.abs(b.left - last.left) < 0.5 ? still + 1 : 0;
        last = b;
      }
    };
    /** The first place on it where a finger really meets it. */
    const place = () => {
      // A link over two lines: the middle of its first line.
      const r = [...e.getClientRects()].find((q) => q.width > 2 && q.height > 2) ?? box();
      for (const [kx, ky] of [[0.5, 0.5], [0.5, 0.25], [0.5, 0.75], [0.25, 0.5], [0.75, 0.5]]) {
        const x = r.left + r.width * kx, y = r.top + r.height * ky;
        const hit = document.elementFromPoint(x, y);
        if (hit && (e.contains(hit) || hit.contains(e) && hit.tagName === "LABEL" || hit.closest("label")?.control === e)) return { x, y };
      }
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { covered: hit ? `${hit.tagName.toLowerCase()}${hit.id ? `#${hit.id}` : ""}.${[...hit.classList].join(".")}` : "nothing (outside the screen)" };
    };
    await stands();
    let at = place();
    // Not in reach: go there, as often as the page still grows on the way.
    for (let i = 0; i < 6 && at.covered; i++) {
      e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
      await stands();
      at = place();
    }
    return at;
  });
  if (point.covered) throw new Error(`cannot be pressed, over it lies ${point.covered}: ${typeof target === "string" ? target : ""} ${options.text ?? ""}`);
  if (page.viewport().hasTouch) await page.touchscreen.tap(point.x, point.y);
  else await page.mouse.click(point.x, point.y);
  await pause(options.after ?? 250);
  return element;
}

/** Types into a field, as with a keyboard; what stood there goes. */
export async function type(page, selector, words) {
  const field = await press(page, selector, { after: 60 });
  await field.evaluate((e) => e.select?.());
  if (words) await field.type(words, { delay: 8 });
  else await page.keyboard.press("Backspace");
}

/** Presses something that leads to another page and waits until that one stands. */
export async function follow(page, target, options = {}) {
  const before = page.url();
  await press(page, target, options);
  await page.waitForFunction((was) => location.href !== was, { timeout: options.timeout ?? 20_000 }, before).catch(() => {
    throw new Error(`pressed, but the page stayed: ${typeof target === "string" ? target : ""} ${options.text ?? ""}`);
  });
  await page.waitForFunction(() => document.readyState === "complete", { timeout: 20_000 }).catch(() => {});
  await ready(page);
}

/** Presses the button of a form and waits until the server has answered it. A press that does nothing is written down and
 *  made once more, as a person would. */
export async function send(page, button, note, options = {}) {
  const awake = (e) => Object.keys(e.closest("form") ?? e).some((k) => k.startsWith("__reactProps$"));
  for (const go of [1, 2]) {
    const element = await find(page, button, options);
    const [ready, since] = await element.evaluate((e, ask) => [new Function(`return ${ask}`)()(e), Math.round(performance.now())], awake.toString());
    await page.evaluate(() => {
      window.did = [];
      for (const kind of ["mousedown", "click", "submit", "invalid"])
        document.addEventListener(kind, (e) => window.did.push(`${kind} on ${e.target.tagName}${e.target.name ? `[${e.target.name}]` : ""}`), { capture: true, once: true });
    });
    const answer = page
      .waitForResponse((r) => r.request().method() === "POST" && Boolean(r.request().headers()["next-action"] || r.request().isNavigationRequest()), { timeout: 5_000 })
      .catch(() => null);
    await press(page, element);
    const got = await answer;
    if (got) return void (go > 1 && note?.("the second press worked"));
    const did = await page.evaluate(() => window.did?.join(", ")).catch(() => "another page");
    note?.(`press ${go}, ${since} ms after the page began, did nothing; the form was ${ready ? "" : "not yet "}awake; ${did || "no event"}`);
  }
  throw new Error(`the form isn't sent: ${button}`);
}

/** The same for a form of /admin: with the answer the page loads itself again (src/components/SentForm.tsx says why). */
export async function save(page, button, note, options) {
  await (await find(page, button, options)).evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  const [before, height] = await page.evaluate(() => [performance.timeOrigin, scrollY]);
  await send(page, button, note, options);
  await until(page, (was) => performance.timeOrigin !== was && document.readyState === "complete", "sent, but the page didn't load itself again", before);
  await ready(page);
  // Where the last form of a list has gone, nothing is left that could bring the page back to its place.
  const [now, most, forms] = await page.evaluate(() => [scrollY, document.documentElement.scrollHeight - innerHeight, document.querySelectorAll("main form:not([method])").length]);
  if (forms) must(Math.abs(now - Math.min(height, most)) < 80, `after loading again the page stands at ${Math.round(now)}, not at ${Math.round(height)}`);
  else note?.("no form is left on the page");
}

export const words = (page, selector) =>
  find(page, selector).then((e) => e.evaluate((n) => (n.innerText ?? n.textContent).replace(/\s+/g, " ").trim()));

export function must(condition, message) {
  if (!condition) throw new Error(message);
}

/** Waits until `ask` in the page is true. */
export const until = (page, ask, message, ...args) =>
  page.waitForFunction(ask, { timeout: 12_000, polling: 100 }, ...args).catch(() => {
    throw new Error(message);
  });

/** Waits for a file with that ending in the folder of the downloads and gives its first bytes. */
export async function downloaded(folder, ending, { timeout = 60_000 } = {}) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const name = fs.existsSync(folder) && fs.readdirSync(folder).find((f) => f.endsWith(ending));
    if (name) {
      const file = path.join(folder, name);
      const bytes = fs.readFileSync(file);
      fs.rmSync(file);
      return { name, bytes };
    }
    await pause(200);
  }
  throw new Error(`no file *${ending} came down`);
}
