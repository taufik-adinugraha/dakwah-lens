/**
 * What visitors do on a page, besides opening it (owner 2026-12-26: "we can track all activities
 * right? it's important for analysis"). This file is the whole list of what may be stored: an event
 * name, a target of a fixed shape and the page it happened on. Never a word somebody typed, never
 * the text they copied. No imports: the browser, the server and the tests share it.
 *
 * The atlas is a static page outside this app and sends the same shapes (its `hitung.js`).
 */

/**
 * Counting starts here. The privacy page promises that a change in what we collect is announced two
 * weeks before it begins, so nothing is sent or stored earlier, and until then the footer
 * says so beside the privacy link (components/Footer.tsx).
 */
export const ACTIVITY_FROM = Date.parse("2027-01-09T00:00:00+07:00");

const VIDEO = /^[\w-]{11}$/;
/** The atlas's own addresses of a 3D place and a building. */
const PLACE = /^([a-z0-9]{2,24}-3d|ruang-[a-z0-9-]{2,30})$/;
const PLACE_EVENT = /^[a-z0-9]{2,24}-[a-z][a-z0-9-]{1,30}$/;

/** Every event with the shape its target must have; null = it has none. */
const TARGETS = {
  /** A link inside the site: where on the page it stood, and where it leads. */
  open: /^[a-z-]{2,20}:\/[\w./%-]{0,190}$/,
  /** A link away from the site: the platform, or the host. */
  out: /^[a-z0-9.-]{2,60}$/,
  share: /^(whatsapp|telegram|x|facebook|line|email|device)$/,
  copy: /^(link|daleel|text|markdown|selection)$/,
  download: /^(flyer|poster|pdf|text|markdown|file)(:[\w.-]{1,120})?$/,
  video_play: VIDEO,
  video_end: VIDEO,
  search_empty: /^kitab$/,
  /** The seconds a page was in front of the reader, in `seconds`. */
  read: null,
  /** `madinah`, or `madinah-627` for the story of that year. */
  atlas_story: /^[a-z0-9]{2,24}(-\d{1,4})?$/,
  /** `madinah-khandaq`: a playable event, started and played to its end. */
  atlas_event: PLACE_EVENT,
  atlas_event_end: PLACE_EVENT,
  /** The guided walk through a place or a building, and the button that runs through its years. */
  atlas_walk: PLACE,
  atlas_years: PLACE,
  atlas_sound: /^(on|off)$/,
} as const satisfies Record<string, RegExp | null>;

export type ActivityEvent = keyof typeof TARGETS;
export type Activity = { event: ActivityEvent; target: string | null; path: string; seconds: number | null };

/** A page is "read" from five seconds on; more than half an hour in one go is a forgotten tab. */
export const READ_MIN_S = 5;
export const READ_MAX_S = 1800;

const PATH = /^\/[\w./%-]{0,200}$/;

/** One activity as a page sent it, checked. Untrusted input: anything unexpected gives null. */
export function parseActivity(input: unknown): Activity | null {
  if (typeof input !== "object" || input === null) return null;
  const { event, target, path, seconds } = input as Record<string, unknown>;
  if (typeof event !== "string" || !Object.hasOwn(TARGETS, event)) return null;
  if (typeof path !== "string" || !PATH.test(path) || /^\/(admin|api)(\/|$)/.test(path)) return null;
  const shape = TARGETS[event as ActivityEvent];
  if (shape ? typeof target !== "string" || !shape.test(target) : target != null) return null;
  const timed = event === "read";
  if (timed !== (typeof seconds === "number")) return null;
  if (timed && !(Number.isInteger(seconds) && Number(seconds) >= READ_MIN_S && Number(seconds) <= READ_MAX_S)) return null;
  return {
    event: event as ActivityEvent,
    target: shape ? (target as string) : null,
    path,
    seconds: timed ? Number(seconds) : null,
  };
}

/** `/en/briefings/x` → `/briefings/x`: the same page in both languages. */
export const pageOf = (pathname: string) => pathname.replace(/^\/(en|id)(?=\/|$)/, "") || "/";

const PLATFORMS: Array<[RegExp, string]> = [
  [/(^|\.)(youtube(-nocookie)?\.com|youtu\.be)$/, "youtube"],
  [/(^|\.)instagram\.com$/, "instagram"],
  [/(^|\.)tiktok\.com$/, "tiktok"],
  [/(^|\.)facebook\.com$/, "facebook"],
];
const SHARES: Array<[RegExp, string]> = [
  [/^(wa\.me|(api|web)\.whatsapp\.com)\//, "whatsapp"],
  [/^t\.me\/share\//, "telegram"],
  [/^(www\.)?(twitter|x)\.com\/intent\//, "x"],
  [/^(www\.)?facebook\.com\/sharer/, "facebook"],
  [/^line\.me\/R\//, "line"],
];

/** What a downloaded file is, from our own download addresses: `/api/briefings/<slug>/flyer?variant=1`
 *  → `flyer:<slug>.1`, `/api/d/<slug>/khutbah/pdf` → `pdf:<slug>.khutbah`. */
export function fileKind(href: string): string {
  const url = new URL(href, "https://dakwah-lens.id");
  const [, slug, part, name] = /^\/api\/(?:briefings|d)\/([\w-]+)\/(?:([\w-]+)\/)?([\w-]+)$/.exec(url.pathname) ?? [];
  if (!slug) return "file";
  const variant = url.searchParams.get("variant");
  if (name.startsWith("flyer-genz")) return `poster:${slug}`;
  if (name === "flyer") return `flyer:${slug}${variant && /^\d$/.test(variant) ? `.${variant}` : ""}`;
  return ["pdf", "text", "markdown"].includes(name) ? `${name}:${slug}${part ? `.${part}` : ""}` : "file";
}

/** What pressing a link means. `null` = nothing to count (an anchor on the same page, a phone number). */
export function linkActivity(
  link: { href: string; download: boolean; zone: string | null },
  here: { origin: string; pathname: string },
): Pick<Activity, "event" | "target"> | null {
  let url: URL;
  try {
    url = new URL(link.href, here.origin);
  } catch {
    return null;
  }
  if (link.download) return { event: "download", target: fileKind(link.href) };
  if (url.protocol === "mailto:") return /[?&]body=/.test(url.search) ? { event: "share", target: "email" } : null;
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.origin !== here.origin) {
    const share = SHARES.find(([shape]) => shape.test(url.host + url.pathname));
    if (share) return { event: "share", target: share[1] };
    const platform = PLATFORMS.find(([shape]) => shape.test(url.hostname));
    return { event: "out", target: platform ? platform[1] : url.hostname };
  }
  // The atlas has one address a language; the place comes after the #.
  const path = url.pathname.replace(/^\/atlas\/en\//, "/atlas/");
  const place = path === "/atlas/" && /^#[\w-]{2,40}$/.test(url.hash) ? url.hash.slice(1) : "";
  const to = pageOf(path) + place;
  if (to === pageOf(here.pathname) || to.startsWith("/api/")) return null;
  return { event: "open", target: `${link.zone ?? "page"}:${to}` };
}
