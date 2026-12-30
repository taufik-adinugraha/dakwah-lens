import { describe, expect, it } from "vitest";

import { backStaysHere, OPEN_WINDOW } from "./step-back";

const SITE = "https://dakwah-lens.id";
const win = ({ length = 2, state = null as unknown, referrer = "", navigation = undefined as unknown }) =>
  ({
    history: { length, state },
    document: { referrer },
    location: { origin: SITE },
    ...(navigation ? { navigation } : {}),
  }) as unknown as Window;

describe("whether Back stays on this website", () => {
  it("asks the browser where it knows, whatever the length of the history", () => {
    expect(backStaysHere(win({ navigation: { canGoBack: true } }))).toBe(true);
    // Google, WhatsApp or an empty page came before this one.
    expect(backStaysHere(win({ length: 9, navigation: { canGoBack: false } }))).toBe(false);
  });

  it("goes by the page that led here in a browser that doesn't", () => {
    expect(backStaysHere(win({ referrer: `${SITE}/id/doa` }))).toBe(true);
    expect(backStaysHere(win({ referrer: "https://www.google.com/" }))).toBe(false);
    expect(backStaysHere(win({ referrer: "https://dakwah-lens.id.example.com/" }))).toBe(false);
    expect(backStaysHere(win({ referrer: "" }))).toBe(false);
  });

  it("knows that a new tab has nothing before it, also when one of our pages opened it", () => {
    expect(backStaysHere(win({ length: 1, referrer: `${SITE}/id/doa` }))).toBe(false);
  });

  it("closes an open window of a page somebody landed on from outside", () => {
    const state = { __NA: true, [OPEN_WINDOW]: true };
    expect(backStaysHere(win({ referrer: "https://www.google.com/", state }))).toBe(true);
  });
});
