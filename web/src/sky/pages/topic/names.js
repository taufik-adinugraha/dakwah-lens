/* Where the names of the layers stand on the hill, so that each can be read whatever the week was like: inside its layer
 * where the whole name fits, else beside the layer on the sky, clear of the hill, its numbers and the object on top.
 * Every place and box is the middle and the size, in the chart's own pixels. */

/** The height of a curve of engine/grafik.js (`garis`) at every x. */
export function curve(P) {
  const n = P.length,
    d = P.slice(1).map((q, i) => (q[1] - P[i][1]) / (q[0] - P[i][0] || 1)),
    m = P.map((_, i) => (i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
  return (x) => {
    const next = P.findIndex((q) => q[0] >= x),
      k = next < 0 ? n - 2 : Math.max(0, next - 1),
      [a, b] = [P[k], P[k + 1]],
      h = b[0] - a[0] || 1,
      t = Math.min(1, Math.max(0, (x - a[0]) / h)),
      u = 1 - t;
    return u ** 3 * a[1] + 3 * u * u * t * (a[1] + (m[k] * h) / 3) + 3 * u * t * t * (b[1] - (m[k + 1] * h) / 3) + t ** 3 * b[1];
  };
}

const span = (x, wide) => Array.from({ length: 13 }, (_, i) => x - wide / 2 + (wide * i) / 12);
const meet = (a, b) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;

/**
 * `floor`: the height of the ground; `tops`: the upper edge of every layer, from below, each a list of points; `names`:
 * the size of each name; `numbers` and `object`: what stands on the hill already; `until`: where the hatched days begin.
 */
export function placeNames({ w, floor, tops, names, numbers, object, until }) {
  const edge = tops.map(curve),
    ridge = edge.at(-1),
    placed = [];
  return names.map((name, i) => {
    const under = i ? edge[i - 1] : () => floor;
    let best = null;
    for (let x = Math.max(w * 0.05, 6) + name.w / 2; x <= until - 6 - name.w / 2; x += 2) {
      const xs = span(x, name.w + 12),
        top = Math.max(...xs.map(edge[i])),
        room = Math.min(...xs.map(under)) - top;
      if (room >= name.h + 10 && (!best || room > best.room)) best = { room, x, y: top + room / 2 };
    }
    if (best) return { inside: true, x: best.x, y: best.y };

    // The thickest of the layer is what the name should stand near.
    const [ax, ay] = tops[i].reduce((a, p) => (under(p[0]) - p[1] > under(a[0]) - a[1] ? p : a));
    let near = { cost: Infinity, x: w / 2, y: 0 };
    for (let x = name.w / 2; x <= w - name.w / 2; x += 2) {
      const box = { x, w: name.w + 16, h: name.h + 4 };
      let bottom = Math.min(...span(x, box.w).map(ridge)) - 4;
      // Above every number and every name that is in the way, from the lowest up.
      for (const other of [...numbers, ...placed].sort((a, b) => b.y - a.y))
        if (meet({ ...box, y: bottom - box.h / 2 }, other)) bottom = other.y - other.h / 2;
      box.y = bottom - box.h / 2;
      const cost =
        Math.hypot(Math.max(0, Math.abs(x - ax) - name.w / 2), Math.max(0, Math.abs(box.y - ay) - name.h / 2)) +
        (meet(box, object) ? 1e4 : 0);
      if (cost < near.cost) near = { cost, x, y: box.y, box };
    }
    if (near.box) placed.push(near.box);
    return { inside: false, x: near.x, y: near.y };
  });
}
