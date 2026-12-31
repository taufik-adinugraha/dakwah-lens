const PLACE = "load-again";

/**
 * Loads this page again; `backToPlace` then puts it at the same height. The browser can't do that itself here: a page
 * under a `loading.tsx` comes in two parts, and the first is so short that it ends up at the foot.
 * `path`: the address the page should then have (default: the same).
 */
export function loadAgain(path?: string) {
  if (path) window.history.replaceState(null, "", path);
  window.sessionStorage.setItem(PLACE, JSON.stringify([window.location.pathname, Math.round(window.scrollY), Date.now()]));
  window.history.scrollRestoration = "manual";
  window.location.reload();
}

/** For the effect of a form: the page stands again, back to where it was. Only once, and only just after `loadAgain`. */
export function backToPlace() {
  const kept = window.sessionStorage.getItem(PLACE);
  if (!kept) return;
  window.sessionStorage.removeItem(PLACE);
  window.history.scrollRestoration = "auto";
  const [path, top, when] = JSON.parse(kept) as [string, number, number];
  if (path === window.location.pathname && Date.now() - when < 30_000) window.scrollTo({ top, behavior: "instant" });
}

/** `action`, and when the server has taken it, the page once more. Refused (it throws): the page stays as it is. */
export function thenLoadAgain(action: (data: FormData) => Promise<unknown>, load: () => void = loadAgain) {
  return async (data: FormData) => {
    await action(data);
    load();
  };
}
