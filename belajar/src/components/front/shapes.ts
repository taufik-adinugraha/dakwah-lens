/**
 * The drawings of the front page, computed on the server: the star of an ayah, the jar that fills with
 * words, and the tree whose leaves are the grammar concepts. The numbers are the approved design's
 * (2026-12-29); the same input always gives the same drawing, so the server and the browser agree.
 */
const f1 = (v: number) => v.toFixed(1);

/** The eight-pointed star of an ayah, in a box of 52 x 52. */
export function star(r = 24): string {
  const points = Array.from({ length: 16 }, (_, i) => {
    const q = i % 2 ? r * 0.8 : r;
    return `${f1(26 + q * Math.sin((i * Math.PI) / 8))} ${f1(26 - q * Math.cos((i * Math.PI) / 8))}`;
  });
  return `M${points.join("L")}Z`;
}

/** Arabic-Indic figures, as the mushaf numbers its ayat. */
export const arabicNumber = (n: number) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));

/** A row of numbers that looks random and is always the same for the same seed (mulberry32). */
function dice(seed: number): (from: number, to: number) => number {
  let a = seed;
  return (from, to) => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return from + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (to - from);
  };
}

export type JarWord = { x: number; y: number; size: number; turn: number; delay: number; part: number; text: string };
export type JarDust = { x: number; y: number; r: number; delay: number };
export type JarDrawing = { glow: number; words: JarWord[]; dust: JarDust[] };

/** Letters that take room on the line: without the vowel signs. */
const lettersOf = (word: string) => word.replace(/\p{Mn}/gu, "").length;

/**
 * A jar filled with `words` up to `percent` of its height, box 120 x 156. No liquid: only the words, one
 * on top of the other. `part` is how high a word lies, so that pulling the graph takes the upper ones out.
 */
export function jar(words: readonly string[], percent: number, seed: number): JarDrawing {
  const g = dice(seed);
  const pile = words.map((w) => [g(0, 1), w] as const).sort((a, b) => a[0] - b[0]);
  const top = 143 - (143 - 40) * (percent / 100);
  const out: JarWord[] = [];
  let y = 141;
  let n = 0;
  while (y > top + 8 && pile.length) {
    let x = 19 + g(0, 6);
    while (x < 95) {
      const text = pile[n++ % pile.length][1];
      const size = g(9.5, 12.5);
      const width = lettersOf(text) * size * 0.46 + 3;
      if (x + width > 103) break;
      out.push({ x: x + width / 2, y: y + g(-2, 2), size, turn: g(-13, 13), delay: g(0, 6), part: Math.round(((143 - y) / 103) * 100), text });
      x += width + g(1, 3);
    }
    y -= g(11.5, 13.5);
  }
  const dust = Array.from({ length: 9 }, () => ({ x: g(24, 96), y: g(Math.max(34, top - 26), top + 16), r: [0.8, 1.1, 1.6][Math.floor(g(0, 3))], delay: g(0, 5) }));
  return { glow: Math.round((143 - top) * 1.12), words: out, dust };
}

export type Leaf<T> = { concept: T; left: string; top: string; turn: number };
export type TreeDrawing<T> = { leaves: Leaf<T>[]; fibres: string; branches: { d: string; w: string }[] };

const TREE = { w: 600, h: 600 };
const HEART = { x: 300, y: 300 };
type Point = { x: number; y: number };
const far = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.y - q.y);

/**
 * The tree, box 600 x 600: one leaf per concept on a spiral, each on the branch nearest to the trunk, the
 * sharaf ones together on the right. The trunk is a bundle of lines: every leaf has a fibre of its own
 * from the root.
 */
export function tree<T extends { kind: string }>(concepts: readonly T[]): TreeDrawing<T> {
  const n = concepts.length;
  const at: Point[] = Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt((i + 0.7) / (n + 0.4));
    const a = i * 2.399963 + 0.6;
    return { x: 300 + r * 276 * Math.cos(a), y: 214 + r * 196 * Math.sin(a) };
  });
  const near = (i: number) => far(at[i], HEART);
  const byHeart = (a: number, b: number) => near(a) - near(b);
  const all = at.map((_, i) => i);
  const sharaf = concepts.filter((c) => c.kind === "sharaf");
  const others = concepts.filter((c) => c.kind !== "sharaf");
  const right = [...all].sort((a, b) => at[b].x - at[a].x).slice(0, sharaf.length);
  const left = all.filter((i) => !right.includes(i));
  const place = new Map<number, T>();
  right.sort(byHeart).forEach((i, k) => place.set(i, sharaf[k]));
  left.sort(byHeart).forEach((i, k) => place.set(i, others[k]));

  /* the parent of each leaf: another leaf nearer to the trunk, or the trunk (-1) */
  const order = [...all].sort(byHeart);
  const parent = new Map<number, number>();
  const placed: number[] = [];
  for (const i of order) {
    let best = -1;
    let cost = far(at[i], HEART);
    for (const j of placed) {
      if (near(j) >= near(i) * 0.86) continue;
      const c = far(at[i], at[j]) + near(j) * 0.22;
      if (c < cost) [best, cost] = [j, c];
    }
    parent.set(i, best);
    placed.push(i);
  }
  const weight = all.map(() => 1);
  for (const i of [...order].reverse()) {
    const p = parent.get(i)!;
    if (p >= 0) weight[p] += weight[i];
  }

  const first = order
    .filter((i) => parent.get(i) === -1)
    .sort((a, b) => Math.atan2(at[a].x - HEART.x, HEART.y + 70 - at[a].y) - Math.atan2(at[b].x - HEART.x, HEART.y + 70 - at[b].y));
  let fibres = "";
  let k = 0;
  for (const i of first) {
    const { x, y } = at[i];
    for (let q = 0; q < weight[i]; q++) {
      const g = k++ - (n - 1) / 2;
      const up = 300 + g * 0.78;
      const down = 300 + g * 2.5 + (g / 18) ** 3 * 16;
      const mid = Math.max(338, y + 46);
      fibres +=
        `M${f1(down)} ${Math.round(503 - Math.abs(g) * 0.5)}C${f1(300 + g * 1.15)} 462 ${f1(up)} 420 ${f1(up)} ${Math.round(Math.max(mid, 392))}` +
        `C${f1(up)} ${Math.round(mid - 34)} ${f1((up + x) / 2)} ${Math.round(y + (mid - y) * 0.36)} ${Math.round(x)} ${Math.round(y)}`;
    }
  }
  const branches = order.flatMap((i) => {
    const j = parent.get(i)!;
    if (j < 0) return [];
    const [p, q] = [at[j], at[i]];
    return [
      {
        d: `M${Math.round(p.x)} ${Math.round(p.y)}Q${Math.round(p.x * 0.55 + q.x * 0.45)} ${Math.round(p.y * 0.35 + q.y * 0.65 + 10)} ${Math.round(q.x)} ${Math.round(q.y)}`,
        w: f1(0.7 + Math.sqrt(weight[i]) * 2.1),
      },
    ];
  });
  const leaves = order.map((i) => {
    const j = parent.get(i)!;
    const p = j < 0 ? HEART : at[j];
    return {
      concept: place.get(i)!,
      left: `${((at[i].x / TREE.w) * 100).toFixed(2)}%`,
      top: `${((at[i].y / TREE.h) * 100).toFixed(2)}%`,
      turn: Math.round((Math.atan2(at[i].y - p.y, at[i].x - p.x) * 180) / Math.PI),
    };
  });
  return { leaves, fibres, branches };
}
