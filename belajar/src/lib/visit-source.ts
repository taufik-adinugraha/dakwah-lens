/**
 * Where a visit came from, as one coarse word (operator 2026-12-11: "i need this data: Where visitors come
 * from"). Pure, no imports: it runs in the browser, on the server, and in the tests.
 *
 * Two copies, byte for byte the same: web/src/lib/visit-source.ts and belajar/src/lib/visit-source.ts. The
 * apps are built from separate Docker contexts, so neither can import the other; a test in each app fails
 * when the copies differ (belajar/src/lib/visit-source.test.ts, web/src/lib/visit-source.test.ts).
 *
 * Privacy (UU PDP): the most this keeps of a referrer is its host. Never the full address, never its query.
 *
 * The tags our own links use, so the buckets read them:
 *   profile bio:   ?utm_source=<instagram|tiktok|youtube|facebook>&utm_medium=bio
 *   a post:        ?utm_source=<network>&utm_medium=social&utm_campaign=<video-slug>
 *   Belajar → main site:  utm_source=belajar&utm_medium=referral&utm_campaign=<placement> (belajar/src/lib/mainSite.ts)
 *   homepage → Belajar:   utm_source=dakwah-lens&utm_medium=hero (web/src/components/landing/BelajarWords.tsx)
 *   Belajar's share button: utm_source=share&utm_medium=<whatsapp|share> (belajar/src/lib/share.ts)
 */

/**
 * Every bucket. The main site also stores `other:<host>` (or `other:<utm_source>` for a tag we do not know);
 * Belajar folds all of those into `other`, because it keeps no host strings.
 */
export const VISIT_SOURCES = [
  "direct",
  "search:google",
  "search:bing",
  "search:other",
  "social:youtube",
  "social:instagram",
  "social:tiktok",
  "social:facebook",
  "social:whatsapp",
  "social:x",
  "social:telegram",
  // From Belajar to the main site.
  "belajar",
  // From the main site to Belajar.
  "main",
  // Belajar's share button, when the network it went through is unknown ("Copy link", the share sheet).
  "share",
  "other",
] as const;
export type VisitSourceBucket = (typeof VISIT_SOURCES)[number];

/** The app the page that is asking belongs to. A link inside the same app is no arrival. */
export type VisitApp = "main" | "belajar";

/** Our own hosts, after normaliseHost. The page's own hostname is added by the caller in the browser. */
export const OWN_HOSTS = ["dakwah-lens.id", "localhost", "127.0.0.1"] as const;

/** Belajar lives under the main site's host at this path. */
export const BELAJAR_PATH = "/belajar";

/** Longest utm value kept. */
export const UTM_MAX = 64;

/** A host as stored: lower case, no trailing dot, without a leading www., m., l. or lm. (l.instagram.com → instagram.com). */
export function normaliseHost(host: string): string {
  let h = host.trim().toLowerCase().replace(/\.$/, "");
  for (let i = 0; i < 2; i++) {
    const m = /^(?:www|m|l|lm)\.(.+)$/.exec(h);
    // Keep at least one dot: m.me is Messenger's own short host, not "me".
    if (!m || !m[1].includes(".")) break;
    h = m[1];
  }
  return h.slice(0, 255);
}

/** Host buckets: a host matches itself and its subdomains. App ids (android-app://<package>) are listed too. */
const HOST_BUCKETS: ReadonlyArray<readonly [string, VisitSourceBucket]> = [
  ["youtube.com", "social:youtube"],
  ["youtu.be", "social:youtube"],
  ["youtube-nocookie.com", "social:youtube"],
  ["com.google.android.youtube", "social:youtube"],
  ["instagram.com", "social:instagram"],
  ["com.instagram.android", "social:instagram"],
  ["tiktok.com", "social:tiktok"],
  ["com.zhiliaoapp.musically", "social:tiktok"],
  ["com.ss.android.ugc.trill", "social:tiktok"],
  ["facebook.com", "social:facebook"],
  ["fb.com", "social:facebook"],
  ["fb.me", "social:facebook"],
  ["messenger.com", "social:facebook"],
  ["com.facebook.katana", "social:facebook"],
  ["com.facebook.lite", "social:facebook"],
  ["com.facebook.orca", "social:facebook"],
  ["whatsapp.com", "social:whatsapp"],
  ["wa.me", "social:whatsapp"],
  ["com.whatsapp", "social:whatsapp"],
  ["com.whatsapp.w4b", "social:whatsapp"],
  ["x.com", "social:x"],
  ["twitter.com", "social:x"],
  ["t.co", "social:x"],
  ["com.twitter.android", "social:x"],
  ["t.me", "social:telegram"],
  ["telegram.me", "social:telegram"],
  ["telegram.org", "social:telegram"],
  ["org.telegram.messenger", "social:telegram"],
  ["com.google.android.googlequicksearchbox", "search:google"],
  ["bing.com", "search:bing"],
  ["duckduckgo.com", "search:other"],
  ["search.yahoo.com", "search:other"],
  ["yandex.com", "search:other"],
  ["yandex.ru", "search:other"],
  ["ecosia.org", "search:other"],
  ["baidu.com", "search:other"],
  ["search.brave.com", "search:other"],
  ["startpage.com", "search:other"],
  ["qwant.com", "search:other"],
  ["petalsearch.com", "search:other"],
  ["search.naver.com", "search:other"],
  ["sogou.com", "search:other"],
];

/** google.com, google.co.id, google.com.sg: the search page itself (news.google.com, mail.google.com are not search). */
const GOOGLE_SEARCH = /^google\.[a-z]{2,3}(?:\.[a-z]{2})?$/;

/** The bucket of a normalised host, or null when it is none of the known ones. */
export function bucketOfHost(host: string): VisitSourceBucket | null {
  if (GOOGLE_SEARCH.test(host)) return "search:google";
  for (const [h, bucket] of HOST_BUCKETS) if (host === h || host.endsWith(`.${h}`)) return bucket;
  return null;
}

/** utm_source values we know, lower case. Anything else is looked up as a host, then kept as `other:<value>`. */
const UTM_BUCKETS: Readonly<Record<string, VisitSourceBucket>> = {
  google: "search:google",
  bing: "search:bing",
  youtube: "social:youtube",
  yt: "social:youtube",
  instagram: "social:instagram",
  ig: "social:instagram",
  tiktok: "social:tiktok",
  tt: "social:tiktok",
  facebook: "social:facebook",
  fb: "social:facebook",
  whatsapp: "social:whatsapp",
  wa: "social:whatsapp",
  x: "social:x",
  twitter: "social:x",
  telegram: "social:telegram",
  tg: "social:telegram",
  belajar: "belajar",
  "dakwah-lens": "main",
};

/** A utm value as stored: trimmed, lower case, at most UTM_MAX characters, or null when empty. */
export function cleanUtm(v: string | null | undefined): string | null {
  const s = (v ?? "").trim().toLowerCase().slice(0, UTM_MAX);
  return s || null;
}

/** Safe for the `other:` suffix: letters, digits, dot, dash, underscore. */
const tail = (s: string) => s.replace(/[^a-z0-9._-]+/g, "-").slice(0, UTM_MAX);

export type VisitSource = {
  /** A bucket, or `other:<host>` / `other:<utm_source>`. */
  source: string;
  /** The referrer's host (normalised), or null when there was none. */
  refHost: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
};

/** The referrer's host and path, or null when there is no usable referrer. android-app://<package>/ gives the package. */
function parseReferrer(referrer: string): { host: string; path: string } | null {
  if (!referrer) return null;
  let u: URL;
  try {
    u = new URL(referrer);
  } catch {
    return null;
  }
  if (!["http:", "https:", "android-app:", "ios-app:"].includes(u.protocol)) return null;
  const host = normaliseHost(u.hostname);
  return host ? { host, path: u.pathname || "/" } : null;
}

const underBelajar = (path: string) => path === BELAJAR_PATH || path.startsWith(`${BELAJAR_PATH}/`);

/**
 * Where the page just opened came from, or null when it is no arrival: a reload or Back/Forward (the referrer
 * is the old one, and that visit was counted already), or a link from another page of the same app.
 *
 * `referrer` is document.referrer, `search` the page address's query, `app` the app this page belongs to,
 * `navigationType` what Navigation Timing says, `selfHost` the page's own hostname when it is known.
 *
 * utm_source wins over the referrer. The one exception is our share button's `utm_source=share`, which says
 * only that someone shared it: its utm_medium names the network when it can (whatsapp), else the referrer
 * does, else it stays `share`.
 */
export function visitSourceOf(i: {
  referrer: string;
  search: string;
  app: VisitApp;
  navigationType?: string;
  selfHost?: string;
}): VisitSource | null {
  if (i.navigationType === "reload" || i.navigationType === "back_forward") return null;
  const ref = parseReferrer(i.referrer);
  const own = new Set<string>(OWN_HOSTS);
  if (i.selfHost) own.add(normaliseHost(i.selfHost));

  let fromReferrer: string;
  if (!ref) fromReferrer = "direct";
  else if (own.has(ref.host)) {
    const from: VisitApp = underBelajar(ref.path) ? "belajar" : "main";
    if (from === i.app) return null;
    fromReferrer = from;
  } else fromReferrer = bucketOfHost(ref.host) ?? `other:${tail(ref.host)}`;

  const q = new URLSearchParams(i.search);
  const utmSource = cleanUtm(q.get("utm_source"));
  const utmMedium = cleanUtm(q.get("utm_medium"));
  const utmCampaign = cleanUtm(q.get("utm_campaign"));

  let source = fromReferrer;
  if (utmSource === "share") {
    const viaMedium = utmMedium ? (UTM_BUCKETS[utmMedium] ?? bucketOfHost(utmMedium)) : null;
    source = viaMedium ?? (fromReferrer === "direct" ? "share" : fromReferrer);
  } else if (utmSource) {
    source = UTM_BUCKETS[utmSource] ?? bucketOfHost(normaliseHost(utmSource)) ?? `other:${tail(utmSource)}`;
  }
  return { source, refHost: ref?.host ?? null, utmSource, utmMedium, utmCampaign };
}

/** A source as Belajar keeps it: one of VISIT_SOURCES, every `other:…` and anything unknown folded into `other`. */
export function foldSource(source: string | null | undefined): VisitSourceBucket {
  return (VISIT_SOURCES as readonly string[]).includes(source ?? "") ? (source as VisitSourceBucket) : "other";
}
