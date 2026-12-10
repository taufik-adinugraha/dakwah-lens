/**
 * The arrival part of a page view: what the browser sends on the first page of a visit, and what of it the
 * server keeps. Pure, so the browser, the server action and the tests share it.
 *
 * The browser sends the referrer without its query or fragment, and only the utm_* parameters of its own
 * address. The server keeps less still: the referrer's host, the three utm values, and the bucket
 * (web/src/lib/visit-source.ts). Never the full address (UU PDP).
 */
import { visitSourceOf, type VisitSource } from "./visit-source";

const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;

/** What the browser sends: the referrer cut to origin + path, and the utm_* parameters alone. */
export type ArrivalInput = { referrer: string; search: string };

/**
 * In the browser, on the first page of a visit: what to send, or null when this page is no arrival (a reload,
 * Back/Forward, or a link from another page of the main site).
 */
export function arrivalToSend(i: {
  referrer: string;
  href: string;
  navigationType?: string;
}): ArrivalInput | null {
  let page: URL;
  try {
    page = new URL(i.href);
  } catch {
    return null;
  }
  const utm = new URLSearchParams();
  for (const k of UTM_KEYS) {
    const v = page.searchParams.get(k);
    if (v) utm.set(k, v.slice(0, 200));
  }
  const search = utm.toString() ? `?${utm.toString()}` : "";
  let referrer = "";
  try {
    if (i.referrer) {
      const r = new URL(i.referrer);
      referrer = `${r.protocol}//${r.host}${r.pathname}`.slice(0, 1024);
    }
  } catch {
    referrer = "";
  }
  const source = visitSourceOf({
    referrer,
    search,
    app: "main",
    navigationType: i.navigationType,
    selfHost: page.hostname,
  });
  return source ? { referrer, search } : null;
}

/** The columns an arrival fills, or null for a page view that is no arrival (or a malformed one). */
export function arrivalColumns(input: unknown): VisitSource | null {
  // Untrusted input to a server action: two bounded strings, or nothing. (No zod: this module also runs in
  // the browser, on every page.)
  if (typeof input !== "object" || input === null) return null;
  const { referrer, search } = input as Record<string, unknown>;
  if (typeof referrer !== "string" || referrer.length > 1024) return null;
  if (typeof search !== "string" || search.length > 1024) return null;
  return visitSourceOf({ referrer, search, app: "main" });
}
