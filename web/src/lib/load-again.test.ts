import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { backToPlace, loadAgain, thenLoadAgain } from "./load-again";

/** As much of a browser as this needs. */
function browser(pathname: string, scrollY: number) {
  const kept = new Map<string, string>();
  const window = {
    scrollY,
    performance: { timeOrigin: 1 },
    location: { pathname, reload: vi.fn(() => void window.performance.timeOrigin++) },
    history: { scrollRestoration: "auto", replaceState: (_: unknown, __: string, to: string) => void (window.location.pathname = to) },
    sessionStorage: {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
      removeItem: (k: string) => void kept.delete(k),
    },
    scrollTo: vi.fn(),
    document: { readyState: "complete" },
    addEventListener: vi.fn(),
  };
  vi.stubGlobal("window", window);
  return window;
}

afterEach(() => vi.unstubAllGlobals());

describe("a form of /admin that is sent", () => {
  it("loads the page again when the server has taken it, not before", async () => {
    const done: string[] = [];
    let taken = () => {};
    const action = () => new Promise<void>((ok) => (taken = () => (done.push("saved"), ok())));
    const sent = thenLoadAgain(action, () => done.push("loaded again"))(new FormData());
    expect(done).toEqual([]);
    taken();
    await sent;
    expect(done).toEqual(["saved", "loaded again"]);
  });

  it("stays as it is when the server refuses", async () => {
    const load = vi.fn();
    await expect(thenLoadAgain(() => Promise.reject(new Error("vendor_required")), load)(new FormData())).rejects.toThrow("vendor_required");
    expect(load).not.toHaveBeenCalled();
  });

  it("puts the page back at the same height, once", () => {
    const window = browser("/id/admin/rooms", 1240.4);
    loadAgain();
    expect(window.location.reload).toHaveBeenCalledOnce();
    expect(window.history.scrollRestoration).toBe("manual");
    backToPlace();
    backToPlace();
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 1240, behavior: "instant" });
    expect(window.history.scrollRestoration).toBe("auto");
  });

  it("keeps the place while a new form comes up on the page that is about to go", () => {
    const window = browser("/id/admin/users", 577);
    window.location.reload = vi.fn(); // asked for, but the old page is still there
    loadAgain();
    backToPlace();
    expect(window.scrollTo).not.toHaveBeenCalled();
    window.performance.timeOrigin++;
    backToPlace();
    expect(window.scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 577, behavior: "instant" });
  });

  it("does so once more when the rest of the page has come", () => {
    const window = browser("/id/admin/users", 577);
    loadAgain();
    window.document.readyState = "interactive";
    backToPlace();
    expect(window.scrollTo).toHaveBeenCalledOnce();
    expect(window.history.scrollRestoration).toBe("manual");
    const [event, last] = window.addEventListener.mock.calls[0];
    expect(event).toBe("load");
    last();
    expect(window.scrollTo).toHaveBeenCalledTimes(2);
    expect(window.history.scrollRestoration).toBe("auto");
  });

  it("leaves another page where it is", () => {
    const window = browser("/id/admin/system/inbox", 800);
    loadAgain();
    window.location.pathname = "/id/admin/system/rss";
    backToPlace();
    expect(window.scrollTo).not.toHaveBeenCalled();
  });

  // Next 16.2 sometimes doesn't show what such a form has changed (components/SentForm.tsx says more).
  it("is a SentForm on every page", () => {
    const admin = join(__dirname, "../app/[locale]/(classic)/admin");
    const own = ["ManualCostForm.tsx", "UploadFlyerAssetForm.tsx"]; // these deal with the answer themselves
    const bare = readdirSync(admin, { recursive: true, encoding: "utf8" })
      .filter((f) => f.endsWith(".tsx") && !own.some((o) => f.endsWith(o)))
      .filter((f) => /<form\b[^>]*?\saction=\{/.test(readFileSync(join(admin, f), "utf8").replace(/\/\*[^]*?\*\//g, "")));
    expect(bare).toEqual([]);
  });
});
