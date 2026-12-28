/** Marks the history entry an open window stands on. */
const MARK = "dlOverlay";

/**
 * The phone's Back closes the open window and leaves the page where it was.
 *
 * Opening puts one entry with the same address on the history; Back steps off
 * it, and that closes the window. Every other way to close (the X, Escape, a
 * press beside it) goes through close(), which takes the same step back, so no
 * empty entry stays behind.
 *
 * The entry carries Next's own router state along (`__NA`), as the router
 * reloads the page for an entry without it.
 */
export function backCloses(win: Pick<Window, "history" | "addEventListener" | "removeEventListener">, onClose: () => void) {
  const { history } = win;
  let leaving = false;
  // Still marked after a reload with the window open: the step is already there.
  if (!history.state?.[MARK]) history.pushState({ ...history.state, [MARK]: true }, "");
  win.addEventListener("popstate", onClose);
  return {
    close() {
      if (leaving) return; // a double press must not step off the page itself
      leaving = true;
      if (history.state?.[MARK]) history.back();
      else onClose();
    },
    stop() {
      win.removeEventListener("popstate", onClose);
    },
  };
}
