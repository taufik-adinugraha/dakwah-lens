import { readFileSync } from "node:fs";
import path from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { opensCard } from "./card-sound";
import { kosakataBatchHref, kosakataBatchTestHref, kosakataHref, kosakataLevelTestHref, kosakataPathHref, kosakataWordHref } from "./routes";

// A Kosakata card plays its word when it opens (owner 2027-01-01). What a browser lets it do is checked in a real
// one (scripts/ci/screenshots.mjs); here, what the tap on the way to it does, with a player that only notes.
const read = (p: string) => readFileSync(path.join(process.cwd(), p), "utf8");

describe("the links that open a card", () => {
  it("a word of the list and a batch of the path, in either language; not a test, a map or a list", () => {
    for (const href of [kosakataWordHref(1), kosakataWordHref(4832), kosakataBatchHref(0, 1), kosakataBatchHref(5, 100)]) {
      expect(opensCard(`/belajar/id${href}`), href).toBe(true);
      expect(opensCard(`/belajar/en${href}/`), href).toBe(true);
    }
    for (const href of [kosakataHref(), kosakataPathHref(), kosakataBatchTestHref(1, 2), kosakataLevelTestHref(1), "/kosakata/ism"]) {
      expect(opensCard(`/belajar/id${href}`), href).toBe(false);
    }
  });
});

describe("waking the sound, and waiting for a touch", () => {
  const made: { src: string; paused: boolean; plays: number }[] = [];
  const setUp = async (answer: () => Promise<void>) => {
    vi.resetModules();
    made.length = 0;
    vi.stubGlobal(
      "Audio",
      class {
        src = "";
        paused = true;
        plays = 0;
        constructor() {
          made.push(this);
        }
        play() {
          this.plays += 1;
          return answer();
        }
      },
    );
    vi.stubGlobal("URL", { createObjectURL: () => "blob:silence" });
    return import("./card-sound");
  };
  afterEach(() => vi.unstubAllGlobals());

  it("one element for the visit; the silence plays inside the tap, once the browser has said yes never again", async () => {
    const { cardAudio, wakeCardAudio } = await setUp(() => Promise.resolve());
    wakeCardAudio();
    await Promise.resolve();
    wakeCardAudio();
    expect(cardAudio()).toBe(cardAudio());
    expect(made).toHaveLength(1);
    expect(made[0]).toMatchObject({ src: "blob:silence", plays: 1 });
  });

  it("a browser that says no is asked again at the next tap; a word that plays is left alone", async () => {
    const { wakeCardAudio } = await setUp(() => Promise.reject(new Error("no")));
    wakeCardAudio();
    await new Promise((r) => setTimeout(r, 0));
    wakeCardAudio();
    expect(made[0].plays).toBe(2);
    made[0].paused = false;
    made[0].src = "word.mp3";
    wakeCardAudio();
    expect(made[0]).toMatchObject({ src: "word.mp3", plays: 2 });
  });

  it("the first touch plays; one on a button or a link only ends the wait", async () => {
    const { firstTouch } = await setUp(() => Promise.resolve());
    class El {
      constructor(private acts: boolean) {}
      closest = () => (this.acts ? this : null);
    }
    vi.stubGlobal("Element", El);
    const on = new Map<string, (e: unknown) => void>();
    vi.stubGlobal("document", {
      addEventListener: (type: string, fn: (e: unknown) => void) => on.set(type, fn),
      removeEventListener: (type: string) => on.delete(type),
    });
    const fn = vi.fn();
    firstTouch(fn);
    expect([...on.keys()].sort()).toEqual(["click", "keydown", "touchend"]);
    on.get("touchend")!({ target: new El(false) });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(on.size).toBe(0);
    firstTouch(fn);
    on.get("click")!({ target: new El(true) });
    expect(fn).toHaveBeenCalledTimes(1);
    expect(on.size).toBe(0);
    firstTouch(fn)();
    expect(on.size).toBe(0);
  });
});

describe("where it is used", () => {
  it("the path's card once it is known which one it is, and the word's page; never a list of a hundred words", () => {
    const batch = read("src/components/kosakata/BatchLearn.tsx");
    expect(batch.match(/autoPlay=\{open\}/g)).toHaveLength(2);
    expect(batch).toContain("<ClipPlayerProvider card prefetch=");
    const word = read("src/app/[locale]/kosakata/kata/[rank]/page.tsx");
    expect(word).toContain("<ClipPlayerProvider card prefetch=");
    expect(word).toMatch(/^\s+autoPlay$/m);
    expect(read("src/app/[locale]/kosakata/page.tsx")).not.toContain("autoPlay");
    expect(read("src/app/[locale]/kosakata/layout.tsx")).toContain("<CardSound />");
  });
});
