import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { describe, expect, it } from "vitest";

/* deploy/Caddyfile turns some requests away before any program sees them. A rule too wide there would
 * close a page of ours, or the door for Google, and no other test would notice. */

const root = join(__dirname, "../../..");
const caddy = readFileSync(join(root, "deploy/Caddyfile"), "utf8");

/** The pattern of a rule. Go's `(?i)` in front is JavaScript's flag. */
function pattern(rule: string, key: string): RegExp {
  const from = caddy.indexOf(`@${rule} {`);
  const found = caddy.slice(from, caddy.indexOf("}", from)).match(new RegExp(`\\n\\s*#?\\s*${key} \`\\(\\?i\\)(.+)\``));
  if (from < 0 || !found) throw new Error(`no ${key} in @${rule}`);
  return new RegExp(found[1], "i");
}

const scanner = pattern("scanner", "path_regexp");
const unwanted = pattern("unwanted", "header_regexp User-Agent");
const training = pattern("ai_training", "header_regexp User-Agent");
const copier = pattern("atlas_copy", "header_regexp User-Agent");
const crawler = pattern("crawler_in_api", "header_regexp User-Agent");
const shown = pattern("crawler_in_api", "not header_regexp User-Agent");

function files(folder: string): string[] {
  return readdirSync(join(root, folder), { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && !f.name.startsWith("."))
    .map((f) => relative(join(root, folder), join(f.parentPath, f.name)));
}

/** src/app/[locale]/(sky)/kitab/page.tsx → /kitab */
function addresses(folder: string): string[] {
  return files(folder)
    .filter((f) => /(^|\/)(page|route)\.tsx?$/.test(f))
    .map((f) => {
      const parts = f.split("/").slice(0, -1).filter((p) => p !== "[locale]" && !/^\(.*\)$/.test(p));
      return `/${parts.map((p) => p.replace(/^\[.*\]$/, "2026-12-31-keluarga")).join("/")}`;
    });
}

describe("the doors in front of the website", () => {
  it("are open for every address we have", () => {
    const ours = [
      ...addresses("web/src/app"),
      ...files("web/public").map((f) => `/${f}`),
      ...addresses("belajar/src/app").map((p) => `/belajar${p}`),
      ...files("belajar/public").map((f) => `/belajar/${f}`),
      "/robots.txt", "/sitemap.xml", "/manifest.webmanifest", "/favicon.ico",
      "/atlas/", "/atlas/og.jpg", "/atlas/js/main.js", "/atlas/vendor/three.module.js",
      "/atlas/data/bola/bidak/a.bin.gz", "/atlas/suara/makkah/1.mp3", "/_next/static/chunks/a.js",
    ];
    expect(ours.length).toBeGreaterThan(150);
    expect(ours.filter((p) => scanner.test(p))).toEqual([]);
  });

  it("are shut for what only a scanner asks", () => {
    for (const p of [
      "/test.php", "/a/b/INDEX.PHP", "/.env", "/api/.env", "/.git/config", "/.npmrc", "/.aws/credentials",
      "/wp-login.php", "/wp-admin/", "/wp-content/x.js", "/wordpress", "/phpMyAdmin/", "/vendor/phpunit/x",
      "/backup.sql", "/site.zip", "/config.json", "/package.json", "/actuator/health", "/cgi-bin/luci",
    ]) expect(scanner.test(p), p).toBe(true);
  });

  it("never stop a search engine, or an app that shows a sent link", () => {
    for (const agent of [
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "Googlebot-Image/1.0",
      "Mozilla/5.0 (compatible; Google-InspectionTool/1.0)", "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      "Mozilla/5.0 (Macintosh) AppleWebKit/600 (compatible; Applebot/0.1)", "DuckDuckBot/1.1", "Mozilla/5.0 (compatible; YandexBot/3.0)",
      "Mozilla/5.0 (Linux; Android 7.0) (compatible; PetalBot;+https://webmaster.petalsearch.com/site/petalbot)",
      "WhatsApp/2.23.20.0 A", "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      "TelegramBot (like TwitterBot)", "Twitterbot/1.0", "Mozilla/5.0 TikTokSpider", "LinkedInBot/1.0", "Discordbot/2.0",
      "Slackbot-LinkExpanding 1.0", "Mozilla/5.0 (iPhone) AppleWebKit/605 Instagram 300.0", "OAI-SearchBot/1.0", "ChatGPT-User/1.0",
      "PerplexityBot/1.0", "Claude-SearchBot/1.0",
    ]) {
      expect(unwanted.test(agent), agent).toBe(false);
      expect(training.test(agent), agent).toBe(false);
      expect(copier.test(agent), agent).toBe(false);
    }
  });

  it("let a sent link's picture through under /api, and Meta's crawler not", () => {
    for (const agent of ["facebookexternalhit/1.1", "WhatsApp/2.2", "TelegramBot", "Twitterbot/1.0", "TikTokSpider", "Googlebot-Image/1.0", "Mozilla/5.0 (Linux; Android 11; CUBOT X50) Chrome/120"])
      expect(crawler.test(agent) && !shown.test(agent), agent).toBe(false);
    for (const agent of ["meta-webindexer/1.1", "meta-externalagent/1.1", "GPTBot/1.2"])
      expect(crawler.test(agent) && !shown.test(agent), agent).toBe(true);
  });

  it("come before the program behind them, and leave robots.txt open to the ones turned away", () => {
    for (const rule of ["unwanted", "ai_training"]) {
      const from = caddy.indexOf(`@${rule} {`);
      expect(caddy.slice(from, caddy.indexOf("}", from))).toContain("not path /robots.txt");
    }
    expect(caddy.indexOf("handle @scanner {")).toBeLessThan(caddy.indexOf("handle /belajar* {"));
  });
});
