import { describe, expect, it } from "vitest";

import { CAPTIONS_OFF, PLAYER_ORIGIN, playerNews, playerUrl } from "@/lib/player-messages";

const frame = {} as MessageEventSource;
const from = (data: unknown, over = {}) => ({ origin: PLAYER_ORIGIN, source: frame, data, ...over });
const told = (info: unknown, event = "infoDelivery") => JSON.stringify({ event, info, id: 1, channel: "widget" });

describe("playerNews", () => {
  it("reads the time, the length and the state from our own player", () => {
    expect(playerNews(from(told({ currentTime: 65.2, duration: 170, playerState: 1 })), frame)).toEqual({
      second: 65.2,
      length: 170,
      state: 1,
    });
    expect(playerNews(from(told(0, "onStateChange")), frame)).toEqual({ state: 0 });
  });

  it("takes nothing from another address or another window", () => {
    const data = told({ currentTime: 170, duration: 170, playerState: 0 });
    for (const origin of ["https://www.youtube.com", "https://evil.example", "https://www.youtube-nocookie.com.evil.example", "null", ""])
      expect(playerNews(from(data, { origin }), frame), origin).toBeNull();
    expect(playerNews(from(data, { source: {} }), frame)).toBeNull();
    expect(playerNews(from(data, { source: null }), null)).toBeNull();
    expect(playerNews(from(data), undefined)).toBeNull();
  });

  it("a message that makes no sense tells nothing", () => {
    for (const data of ["", "{", { event: "infoDelivery" }, 7, null]) expect(playerNews(from(data), frame)).toBeNull();
    for (const data of ["null", "7", '"x"', told(null), told("x"), told({ currentTime: "65", duration: -1 })])
      expect(Object.values(playerNews(from(data), frame) ?? {}).filter((x) => x !== undefined)).toEqual([]);
  });
});

describe("playerUrl", () => {
  it("is the privacy-enhanced player, tells only this site, and starts where the visitor stopped", () => {
    const url = new URL(playerUrl("DT4FA5fBk98", 65, "https://dakwah-lens.id"));
    expect(url.origin + url.pathname).toBe("https://www.youtube-nocookie.com/embed/DT4FA5fBk98");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      enablejsapi: "1",
      origin: "https://dakwah-lens.id",
      start: "65",
    });
    expect(new URL(playerUrl("DT4FA5fBk98", 0, "https://dakwah-lens.id")).searchParams.has("start")).toBe(false);
  });
});

it("the captions message is the one YouTube's player understands", () => {
  expect(JSON.parse(CAPTIONS_OFF)).toEqual({
    event: "command",
    func: "unloadModule",
    args: ["captions"],
    id: 1,
    channel: "widget",
  });
});
