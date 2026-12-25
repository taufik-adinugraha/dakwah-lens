import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { pathAt, pickEvents, placeState, YEAR_MAX, YEAR_MIN, type GlobeData } from "./globe";

const data = JSON.parse(readFileSync("public/atlas-globe/dunia.json", "utf8")) as GlobeData;
const at = (id: string, y: number) => placeState(data.places.find((p) => p.i === id)!, y);

describe("the home page globe", () => {
  it("lights and darkens a city in its own years", () => {
    expect(at("baghdad", 761)).toBeNull();
    expect(at("baghdad", 762)?.on).toBe(1);
    expect(at("baghdad", 1257)?.on).toBe(1);
    expect(at("baghdad", 1258)?.off).toBe(1);
    expect(at("baghdad", 1400)).toBeNull();
  });
  it("keeps Baitul Maqdis dark between 1099 and 1187", () => {
    expect(at("baitulmaqdis", 1098)?.on).toBe(1);
    expect(at("baitulmaqdis", 1150)?.on).toBeUndefined();
    expect(at("baitulmaqdis", 1187)?.on).toBe(1);
  });
  it("gives every caption time to be read, and never drops a large city's", () => {
    const ev = pickEvents(data.ev, data.places);
    for (let i = 1; i < ev.length; i++) expect(ev[i][0] - ev[i - 1][0]).toBeGreaterThanOrEqual(22);
    expect(ev.some((e) => e[0] === 1258 && e[2] === "Baghdad runtuh")).toBe(true);
  });
  it("turns calmly: never more than one degree a year", () => {
    for (let y = YEAR_MIN; y < YEAR_MAX; y++) expect(Math.abs(pathAt(y + 1)[0] - pathAt(y)[0])).toBeLessThan(1);
  });
});
