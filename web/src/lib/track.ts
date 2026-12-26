import { ACTIVITY_FROM, pageOf, parseActivity, type ActivityEvent } from "@/lib/activity";

/**
 * Tell the server what the visitor did (lib/activity.ts has the list). Sent as a beacon, so it also
 * leaves when the page is being closed. Never throws: counting must not break a button.
 */
export function track(
  event: ActivityEvent,
  target: string | null = null,
  { path = pageOf(window.location.pathname), seconds }: { path?: string; seconds?: number } = {},
): void {
  try {
    if (Date.now() < ACTIVITY_FROM) return;
    const activity = parseActivity({ event, target, path, seconds });
    if (!activity) return;
    const locale = document.documentElement.lang;
    navigator.sendBeacon?.("/api/activity", JSON.stringify({ ...activity, locale }));
  } catch {
    // not counted
  }
}
