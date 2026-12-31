import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { thenLoadAgain } from "./load-again";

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
