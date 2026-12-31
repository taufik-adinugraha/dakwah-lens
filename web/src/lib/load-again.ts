/** Loads this page again and stays at the same height. `path`: the address it should then have (default: the same). */
export function loadAgain(path?: string) {
  if (path) window.history.replaceState(null, "", path);
  window.location.reload();
}

/** `action`, and when the server has taken it, the page once more. Refused (it throws): the page stays as it is. */
export function thenLoadAgain(action: (data: FormData) => Promise<unknown>, load: () => void = loadAgain) {
  return async (data: FormData) => {
    await action(data);
    load();
  };
}
