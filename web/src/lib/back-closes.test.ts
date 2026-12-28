import { describe, expect, it, vi } from "vitest";

import { backCloses } from "./back-closes";

/** A history that steps back like the browser's: the entry goes, then popstate comes. */
function browser(entries: unknown[]) {
  const listeners = new Set<() => void>();
  return {
    entries,
    history: {
      get state() {
        return entries.at(-1);
      },
      pushState: (state: unknown) => void entries.push(state),
      back: () => {
        entries.pop();
        for (const l of [...listeners]) l();
      },
    },
    addEventListener: (_: string, l: () => void) => void listeners.add(l),
    removeEventListener: (_: string, l: () => void) => void listeners.delete(l),
  };
}
type Win = Parameters<typeof backCloses>[0];

const gallery = { __NA: true, tree: "gallery" };

describe("the phone's Back closes the open window", () => {
  it("steps off the window's own entry and stays on the page", () => {
    const win = browser(["home", gallery]);
    const onClose = vi.fn();
    backCloses(win as unknown as Win, onClose);
    expect(win.history.state).toEqual({ ...gallery, dlOverlay: true }); // Next's own state is kept
    win.history.back();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(win.entries).toEqual(["home", gallery]);
  });

  it("leaves no empty step behind when the X closes it, however often it is pressed", () => {
    const win = browser(["home", gallery]);
    const onClose = vi.fn();
    const step = backCloses(win as unknown as Win, onClose);
    step.close();
    step.close();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(win.entries).toEqual(["home", gallery]);
  });

  it("does not add a second step after a reload, and is quiet once the window is gone", () => {
    const win = browser(["home", gallery, { ...gallery, dlOverlay: true }]);
    const onClose = vi.fn();
    const step = backCloses(win as unknown as Win, onClose);
    expect(win.entries).toHaveLength(3);
    step.stop();
    win.history.back();
    expect(onClose).not.toHaveBeenCalled();
  });
});
