import { describe, expect, it } from "vitest";

import { curve, placeNames, placeNote } from "./names";

type Point = [number, number];
type Box = { x: number; y: number; w: number; h: number };
const apart = (a: Box, b: Box) => Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;

/** The chart of topic/script.js, with its measures on a phone and on a wide screen. */
function hill(layers: number[][], hatched: number, phone: boolean) {
  const [w, h, letter] = phone ? [354, 200, 14.5] : [1080, 270, 17];
  const floor = h - 1;
  const total = layers[0].map((_, k) => layers.reduce((sum, days) => sum + days[k], 0));
  const scale = (h - 40) / Math.max(1, ...total);
  const X = (k: number) => (w * (k + 0.5)) / 7;
  const ends = (a: number[]): Point[] => [[0, a[0]], ...a.map((y, k): Point => [X(k), y]), [w, a[6]]];
  let below = total.map(() => floor);
  const tops = layers.map((days) => ends((below = below.map((b, k) => b - days[k] * scale))));
  const top = total.indexOf(Math.max(...total));
  const size = phone ? 112 : 180;
  const names = ["Media massa", "YouTube", "TikTok"].slice(0, layers.length).map((n) => ({ w: n.length * letter * 0.55, h: letter * 1.1 }));
  const numbers = total.map((n, k) => ({ x: X(k), y: floor - n * scale - 15, w: String(n).length * 11, h: 20 }));
  const object = { x: X(top), y: floor - total[top] * scale - 27 - size / 2, w: size * 0.8, h: size };
  const until = (w * (7 - hatched)) / 7;
  // "masih bisa / bertambah" on a phone, in one line on a wide screen.
  const words = phone ? { w: 72, h: 30 } : { w: 150, h: 18 };
  const note: Box | null = hatched ? placeNote({ w, top: tops.at(-1), note: words, numbers, object, from: until }) : null;
  const taken = note ? [...numbers, note] : numbers;
  const places: { inside: boolean; x: number; y: number }[] = placeNames({ w, floor, tops, names, numbers: taken, object, until });
  return { w, floor, tops, names, numbers: taken, object, until, places, note, top };
}

function check(layers: number[][], hatched: number, phone: boolean) {
  const { w, floor, tops, names, numbers, object, until, places, note, top } = hill(layers, hatched, phone);
  const said = JSON.stringify({ layers, hatched, phone });
  const edges = tops.map(curve);
  const boxes = places.map(({ x, y }, i) => ({ x, y, ...names[i] }));
  // The words about the hatched days are left out only when the object itself stands there.
  if (hatched && top < 7 - hatched) expect(note, said).not.toBeNull();
  if (note) {
    expect(note.x - note.w / 2, said).toBeGreaterThanOrEqual(until);
    expect(note.x + note.w / 2, said).toBeLessThanOrEqual(w);
    for (const j of Array(30).keys()) expect(note.y + note.h / 2, said).toBeLessThan(edges.at(-1)!(note.x - note.w / 2 + (note.w * j) / 29));
    for (const other of numbers) expect(other === note || apart(note, other), said).toBe(true);
    expect(apart(note, object), said).toBe(true);
  }
  places.forEach(({ inside }, i) => {
    const box = boxes[i];
    const xs = Array.from({ length: 30 }, (_, j) => box.x - box.w / 2 + (box.w * j) / 29);
    expect(box.x - box.w / 2, said).toBeGreaterThanOrEqual(0);
    expect(box.x + box.w / 2, said).toBeLessThanOrEqual(w);
    if (inside) {
      expect(box.x + box.w / 2, said).toBeLessThanOrEqual(until);
      // The hill fades away at both ends (topic.css): dark letters on it would be lost there.
      expect(box.x - box.w / 2, said).toBeGreaterThan(w * 0.05 - 0.01);
      expect(box.x + box.w / 2, said).toBeLessThan(w * 0.95 + 0.01);
      for (const x of xs) {
        expect(box.y - box.h / 2, said).toBeGreaterThan(edges[i](x) + 2);
        expect(box.y + box.h / 2, said).toBeLessThan((i ? edges[i - 1](x) : floor) - 2);
      }
    } else {
      for (const x of xs) expect(box.y + box.h / 2, said).toBeLessThan(edges.at(-1)!(x));
      for (const number of numbers) expect(apart(box, number), said).toBe(true);
      for (const other of boxes) expect(other === box || apart(box, other), said).toBe(true);
      expect(apart(box, object), said).toBe(true);
    }
  });
  return places;
}

describe("the names on the hill of a theme", () => {
  it("draws the same curve as the chart", () => {
    const at = curve([[0, 10], [10, 10], [20, 40], [30, 0], [40, 0]]);
    expect([0, 10, 20, 30, 40].map(at)).toEqual([10, 10, 40, 0, 0]);
    // It never goes past its numbers.
    expect(Math.max(...Array.from({ length: 41 }, (_, x) => at(x)))).toBe(40);
  });

  it("puts a name into its layer only where the whole of it fits", () => {
    const wide = check([[38, 26, 10, 15, 14, 13, 15], [9, 5, 0, 0, 0, 1, 0]], 2, true);
    expect(wide.map((p) => p.inside)).toEqual([true, false]);
    // One steep day of a quiet week: beside it.
    expect(check([[0, 0, 0, 0, 0, 1, 0], [0, 0, 0, 0, 0, 0, 1]], 2, true).map((p) => p.inside)).toEqual([false, false]);
  });

  it("keeps a name out of the fading end of a hill that is highest there", () => {
    expect(check([[0, 0, 0, 0, 2, 5, 7], [0, 0, 0, 0, 1, 0, 0]], 0, false).map((p) => p.inside)).toEqual([true, false]);
  });

  it("finds a readable place in every kind of week, on a phone and on a wide screen", () => {
    let seed = 7;
    const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 400; i++) {
      const most = [1, 3, 9, 60, 900][i % 5];
      const day = (busy: number) => (chance() < 0.3 ? 0 : Math.floor(chance() * (most * busy + 1)));
      const layers = [1, 0.4, 0.2].slice(0, i % 7 === 0 ? 3 : 2).map((busy) => Array.from({ length: 7 }, () => day(busy)));
      if (layers.flat().some((n) => n > 0)) check(layers, i % 2 ? 2 : 0, i % 3 !== 0);
    }
  });
});
