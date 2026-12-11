/**
 * Is this user agent a program rather than a person? Sets `page_views.is_bot` (operator 2026-12-11: about 97%
 * of the rows were crawlers, link fetchers and our own headless Chromium). Bot rows are still written, flagged,
 * because they show crawl activity; the admin visitor numbers leave them out.
 *
 * One list, two readers: this function at insert time, and the backfill in
 * api/alembic/versions/20261211_1000_page_views_sources_and_bots.py, which holds the same pattern as a
 * Postgres `~*` regex. web/src/lib/bot-agent.test.ts fails when the two differ, so change both together.
 *
 * Every token is a plain lower-case substring (no regex metacharacters), so the same string works as a
 * JavaScript and as a Postgres case-insensitive regex. A token that real browsers carry would hide people:
 * not "facebook" (Facebook's in-app browser says FBAN), not "instagram", not "pinterest", not "baidu"
 * (baiduboxapp is a browser), not "whatsapp" alone (only the link fetcher's "whatsapp/").
 */
export const BOT_UA_TOKENS = [
  "bot",
  "crawl",
  "spider",
  "slurp",
  "headless",
  "compatible;",
  "googleother",
  "google-inspectiontool",
  "google-read-aloud",
  "google-extended",
  "mediapartners-google",
  "preview",
  "python",
  "curl",
  "wget",
  "lighthouse",
  "pagespeed",
  "gtmetrix",
  "facebookexternalhit",
  "facebookcatalog",
  "meta-externalagent",
  "meta-externalfetcher",
  "whatsapp/",
  "gptbot",
  "chatgpt-user",
  "oai-searchbot",
  "claudebot",
  "claude-user",
  "claude-searchbot",
  "anthropic",
  "perplexity",
  "bytespider",
  "ahrefs",
  "semrush",
  "mj12",
  "dataforseo",
  "serpstat",
  "ccbot",
  "diffbot",
  "amazonbot",
  "applebot",
  "petalbot",
  "yandex",
  "ia_archiver",
  "scrapy",
  "phantomjs",
  "puppeteer",
  "playwright",
  "selenium",
  "go-http-client",
  "okhttp",
  "node-fetch",
  "undici",
  "axios",
  "httpx",
  "libwww",
  "java/",
  "postman",
  "insomnia",
  "zgrab",
  "masscan",
  "nuclei",
  "censys",
  "feedfetcher",
  "uptime",
  "pingdom",
] as const;

/** The tokens as one case-insensitive alternation, the exact string the migration's backfill uses. */
export const BOT_UA_PATTERN = BOT_UA_TOKENS.join("|");

const BOT_UA = new RegExp(BOT_UA_PATTERN, "i");

/** A missing or empty user agent is a script, not a browser. */
export function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua || !ua.trim()) return true;
  return BOT_UA.test(ua);
}
