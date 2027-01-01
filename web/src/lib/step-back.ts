/** Marks the history entry an open window stands on (./back-closes.ts). */
export const OPEN_WINDOW = "dlOverlay";

/**
 * Whether the browser's Back stays on this website.
 *
 * `history.length` can't tell: it also counts Google, WhatsApp and the empty page before ours, so a
 * way back that trusts it leads people out of the website. The Navigation API knows; in a browser
 * without it, the page that led here says so, and an open window of this page has a step of its own.
 */
export function backStaysHere(win: Window): boolean {
  const { navigation } = win as Window & { navigation?: { canGoBack: boolean } };
  if (navigation) return navigation.canGoBack;
  if (win.history.length < 2) return false;
  if (win.history.state?.[OPEN_WINDOW]) return true;
  try {
    return new URL(win.document.referrer).origin === win.location.origin;
  } catch {
    return false; // no referrer: a typed address, a shared link, an app
  }
}
