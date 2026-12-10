import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { BOT_UA_PATTERN, BOT_UA_TOKENS, isBotUserAgent } from "./bot-agent";

describe("isBotUserAgent", () => {
  it.each([
    // Our own Puppeteer (Debian's chromium in the web image renders the PDF downloads).
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/156.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/131.0.0.0 Safari/537.36",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GoogleOther) Chrome/145.0.0.0 Safari/537.36",
    "GoogleOther",
    "Mozilla/5.0 (compatible; ReflectionBot/1.0)",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "WhatsApp/2.23.20.0 A",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
    "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0)",
    "Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)",
    "Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)",
    "Mozilla/5.0 (compatible; SemrushBot/7~bl; +http://www.semrush.com/bot.html)",
    "Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/109.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
    "python-requests/2.31.0",
    "curl/8.4.0",
    "Wget/1.21",
    "node-fetch/1.0",
    "Go-http-client/1.1",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1 Safari/605.1.15 (Applebot/0.1)",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; SkypeUriPreview Preview/0.5)",
    "",
    "   ",
  ])("a program: %j", (ua) => {
    expect(isBotUserAgent(ua)).toBe(true);
  });

  it("a missing user agent is a program", () => {
    expect(isBotUserAgent(null)).toBe(true);
    expect(isBotUserAgent(undefined)).toBe(true);
  });

  it.each([
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36 Edg/156.0.0.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:140.0) Gecko/20100101 Firefox/140.0",
    // In-app browsers are people.
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 350.0.0.0 (iPhone14,5; iOS 18_1; id_ID; id)",
    "Mozilla/5.0 (Linux; Android 14; SM-A145F Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/156.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.0;]",
    "Mozilla/5.0 (Linux; Android 13; 2201117TG Build/TKQ1; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/156.0.0.0 Mobile Safari/537.36 trill_370000 BytedanceWebview/d8a21c6",
    "Mozilla/5.0 (Linux; Android 12; V2111) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 YaBrowser/24.1 Mobile Safari/537.36",
  ])("a person: %j", (ua) => {
    expect(isBotUserAgent(ua)).toBe(false);
  });
});

describe("the pattern", () => {
  it("is plain lower-case substrings, so it reads the same in JavaScript and Postgres", () => {
    for (const t of BOT_UA_TOKENS) expect(t).toMatch(/^[a-z0-9;_/-]+$/);
    expect(BOT_UA_PATTERN).toBe(BOT_UA_TOKENS.join("|"));
  });

  const migration = join(__dirname, "..", "..", "..", "api", "alembic", "versions", "20261211_1000_page_views_sources_and_bots.py");
  it.skipIf(!existsSync(migration))("is the one the migration's backfill uses", () => {
    const text = readFileSync(migration, "utf8");
    const tuple = /BOT_UA_TOKENS = \(([\s\S]*?)\n\)/.exec(text)?.[1];
    expect(tuple).toBeTruthy();
    const tokens = [...tuple!.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
    expect(tokens).toEqual([...BOT_UA_TOKENS]);
  });
});
