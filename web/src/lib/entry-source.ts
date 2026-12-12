/**
 * Where a visit came from: the other site's host and the utm_* tags of the
 * link, read on the first page of a visit and stored on that page view
 * (`page_views.entry_referrer`, `utm_source`, `utm_medium`, `utm_campaign`).
 *
 * Why this exists: the page view is sent by a server action, so the request's
 * Referer header is our own page. Only the browser knows the other site
 * (`document.referrer`), so `<PageTracker />` reads it here and sends it along.
 *
 * Only the host is kept (`l.instagram.com`), never the other site's path or
 * query, which can hold search words or IDs (UU PDP data minimisation).
 *
 * Shared by the client (`readEntrySource`) and the server action
 * (`sanitizeEntrySource`, which must not trust what the browser sent).
 */

export type EntrySource = {
  referrerHost: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
};

const TAG_MAX = 100;
const HOST_MAX = 253;
const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?";
const HOST_RE = new RegExp(`^${LABEL}(?:\\.${LABEL})*$`);
// android-app:// is what Android apps send as the referrer
// (android-app://com.google.android.youtube/), and the app id is the useful part.
const REFERRER_PROTOCOLS = new Set(["http:", "https:", "android-app:"]);

const bareHost = (h: string) => h.toLowerCase().replace(/^www\./, "");

function cleanHost(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase();
  return s.length > 0 && s.length <= HOST_MAX && HOST_RE.test(s) ? s : null;
}

function cleanTag(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .toLowerCase()
    .slice(0, TAG_MAX)
    .trim();
  return s.length > 0 ? s : null;
}

/**
 * Server side: keep only well-formed values; null when nothing is left.
 * The input comes from the browser, so it is treated as untrusted.
 */
export function sanitizeEntrySource(v: unknown): EntrySource | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const out: EntrySource = {
    referrerHost: cleanHost(o.referrerHost),
    utmSource: cleanTag(o.utmSource),
    utmMedium: cleanTag(o.utmMedium),
    utmCampaign: cleanTag(o.utmCampaign),
  };
  return Object.values(out).some((x) => x !== null) ? out : null;
}

/**
 * Client side: `referrer` is `document.referrer`, `href` the page's address.
 * A referrer on our own host (with or without www.) is not an entry source.
 */
export function readEntrySource(
  referrer: string,
  href: string,
): EntrySource | null {
  let here: URL;
  try {
    here = new URL(href);
  } catch {
    return null;
  }
  let referrerHost: string | null = null;
  if (referrer) {
    try {
      const r = new URL(referrer);
      if (
        REFERRER_PROTOCOLS.has(r.protocol) &&
        r.hostname &&
        bareHost(r.hostname) !== bareHost(here.hostname)
      ) {
        referrerHost = r.hostname;
      }
    } catch {
      // not a URL: ignore
    }
  }
  const p = here.searchParams;
  return sanitizeEntrySource({
    referrerHost,
    utmSource: p.get("utm_source"),
    utmMedium: p.get("utm_medium"),
    utmCampaign: p.get("utm_campaign"),
  });
}
