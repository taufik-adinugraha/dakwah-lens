const PLACE = "load-again";

/**
 * Loads this page again; `backToPlace` then puts it at the same height. The browser can't do that itself here: a page
 * under a `loading.tsx` comes in two parts, and the first is so short that it ends up at the foot.
 * `path`: the address the page should then have (default: the same).
 */
export function loadAgain(path?: string) {
  if (path) window.history.replaceState(null, "", path);
  const place = [window.performance.timeOrigin, window.location.pathname, Math.round(window.scrollY), Date.now()];
  window.sessionStorage.setItem(PLACE, JSON.stringify(place));
  window.history.scrollRestoration = "manual";
  window.location.reload();
}

/**
 * For the effect of a form: the page stands again, back to where it was. Only once, and only just after `loadAgain`.
 * While the page is still loading more of it can come in above, so it is done once more when all is there; until then
 * the browser's own attempt stays off.
 */
export function backToPlace() {
  const kept = window.sessionStorage.getItem(PLACE);
  if (!kept) return;
  const [page, path, top, when] = JSON.parse(kept) as [number, string, number, number];
  // Still the old page, on which Next has just put the new list with its forms: the place is for the next one.
  if (page === window.performance.timeOrigin) return;
  window.sessionStorage.removeItem(PLACE);
  const there = path === window.location.pathname && Date.now() - when < 30_000;
  const go = () => there && window.scrollTo({ top, behavior: "instant" });
  const last = () => {
    go();
    window.history.scrollRestoration = "auto";
  };
  if (window.document.readyState === "complete") return last();
  go();
  window.addEventListener("load", last, { once: true });
}

/** `action`, and when the server has taken it, the page once more. Refused (it throws): the page stays as it is. */
export function thenLoadAgain(action: (data: FormData) => Promise<unknown>, load: () => void = loadAgain) {
  return async (data: FormData) => {
    await action(data);
    load();
  };
}
