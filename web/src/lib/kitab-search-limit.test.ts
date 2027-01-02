import { describe, expect, it, vi } from "vitest";

const visitor = vi.hoisted(() => ({ ip: null as string | null }));
vi.mock("@/lib/rate-limit", async (original) => ({
  ...(await original<typeof import("./rate-limit")>()),
  getClientIp: async () => visitor.ip,
}));

import { maySearchKitab } from "./kitab-search-limit";

const asked = async (times: number) => {
  let yes = 0;
  for (let i = 0; i < times; i++) if (await maySearchKitab()) yes++;
  return yes;
};

describe("the limit on the search by meaning", () => {
  it("holds for one address, then for everybody together, and opens again after a minute", async () => {
    vi.useFakeTimers();
    visitor.ip = "10.1.1.1";
    expect(await asked(40)).toBe(30);
    visitor.ip = "10.1.1.2";
    expect(await asked(20)).toBe(20);
    visitor.ip = "10.1.1.3";
    expect(await asked(20)).toBe(10);
    vi.advanceTimersByTime(60_001);
    expect(await asked(5)).toBe(5);
    vi.useRealTimers();
  });
});
