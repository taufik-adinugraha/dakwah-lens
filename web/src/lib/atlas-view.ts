import { arrivalToSend, type ArrivalInput } from "@/lib/page-view-arrival";

/** `baghdad-3d` (a land) or `ruang-qibli` (a building), the atlas's own addresses. */
const PLACE = /^([a-z]{2,24}-3d|ruang-[a-z]{2,24})$/;

/** The language of the atlas page that reports: the English one lives under /atlas/en/. */
export function atlasLocale(referer: string | null): "id" | "en" {
  return referer && URL.canParse(referer) && new URL(referer).pathname.startsWith("/atlas/en/") ? "en" : "id";
}

/**
 * What the static atlas page sends when it is opened or when someone goes into a place, turned
 * into the page view we store. Untrusted input: anything unexpected gives null, nothing is stored.
 */
export function atlasView(input: unknown): { path: string; arrival: ArrivalInput | null } | null {
  if (typeof input !== "object" || input === null) return null;
  const { at, referrer, href, nav } = input as Record<string, unknown>;
  if (typeof at !== "string") return null;
  if (at) return PLACE.test(at) ? { path: `/atlas/${at}`, arrival: null } : null;
  const short = (v: unknown) => (typeof v === "string" && v.length <= 2048 ? v : "");
  return {
    path: "/atlas",
    arrival: arrivalToSend({ referrer: short(referrer), href: short(href), navigationType: short(nav) || undefined }),
  };
}
