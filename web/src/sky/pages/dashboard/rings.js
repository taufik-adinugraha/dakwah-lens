/* The five rings, painted on canvas: a tube of dark glass, the light in it from twelve o'clock on, and a golden bead for
 * every finished level. A ring is whole or in `pieces` (seven ayahs, this week's briefings); then exactly the pieces that are
 * done are lit, in the order of `lit`. */
const TAU = Math.PI * 2;
/** How thick the tube is, as a part of the ring's width. */
const THICK = 0.098;

export function rings({ jepit, campur }) {
  let D = 100;
  const rgb = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`,
    prepare = (k) => {
      const p = Math.min(2, devicePixelRatio || 1),
        s = Math.round(D * 1.3 * p);
      if (k.width !== s) k.width = k.height = s;
      const g = k.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.clearRect(0, 0, s, s);
      g.setTransform(p, 0, 0, p, s / 2, s / 2);
      g.lineCap = "round";
      return g;
    };
  /* the arc of every piece, as angles from twelve o'clock, less its round ends */
  const pieces = (q, t) => {
    const m = q.pieces;
    if (!m) return [[0, TAU, 1]];
    const s = TAU / m,
      c = (t / 2 + t * 0.15) / (D / 2 - t / 2);
    return Array.from({ length: m }, (_, j) => [j * s + c, (j + 1) * s - c]);
  };
  const arc = (g, r, a, b) => {
    g.beginPath();
    g.arc(0, 0, r, a - Math.PI / 2, b - Math.PI / 2 - (b - a >= TAU - 1e-6 ? 1e-4 : 0));
  };
  const cone = (g, stops) => {
    const c = g.createConicGradient(-Math.PI / 2, 0, 0);
    stops.forEach(([o, w]) => c.addColorStop(o, w));
    return c;
  };

  function glass(q) {
    const g = prepare(q.dasar),
      t = D * THICK,
      r = D / 2 - t / 2,
      P = pieces(q, t),
      all = (rr, w, s, dy = 0, d = 0) => {
        g.strokeStyle = s;
        g.lineWidth = w;
        for (const [a, b, round] of P) {
          g.save();
          g.translate(0, dy);
          arc(g, rr, round ? a : a + d, round ? b : b - d);
          g.stroke();
          g.restore();
        }
      };
    all(r, t * 1.16, "rgba(2,12,48,.10)", t * 0.16);
    all(r, t * 1.04, "rgba(2,12,48,.16)", t * 0.1);
    const rim = g.createLinearGradient(-D * 0.36, -D * 0.42, D * 0.36, D * 0.42);
    rim.addColorStop(0, "rgba(255,255,255,.95)");
    rim.addColorStop(0.42, "rgba(196,220,255,.50)");
    rim.addColorStop(0.7, "rgba(170,200,255,.34)");
    rim.addColorStop(1, "rgba(255,255,255,.80)");
    all(r, t, rim);
    const tb = jepit(D * 0.0052, 1.1, 2.2);
    g.globalCompositeOperation = "destination-out";
    all(r, t - tb * 2, "#000");
    g.globalCompositeOperation = "source-over";
    const d = g.createRadialGradient(0, 0, r - t / 2, 0, 0, r + t / 2);
    d.addColorStop(0, "rgba(70,104,176,.62)");
    d.addColorStop(0.16, "rgba(16,32,88,.70)");
    d.addColorStop(0.52, "rgba(5,13,48,.76)");
    d.addColorStop(0.84, "rgba(18,38,100,.70)");
    d.addColorStop(1, "rgba(104,146,220,.62)");
    all(r, t - tb * 2, d);
    for (let j = 0; j < q.marks; j++) {
      const a = (j / q.marks) * TAU - Math.PI / 2;
      g.fillStyle = "rgba(214,230,255,.42)";
      g.beginPath();
      g.arc(Math.cos(a) * r, Math.sin(a) * r, t * (q.marks > 20 ? 0.045 : 0.06), 0, TAU);
      g.fill();
    }
    all(
      r + t * 0.27,
      t * 0.13,
      cone(g, [
        [0, "rgba(255,255,255,.34)"],
        [0.1, "rgba(255,255,255,.06)"],
        [0.3, "rgba(255,255,255,0)"],
        [0.62, "rgba(255,255,255,0)"],
        [0.78, "rgba(255,255,255,.22)"],
        [0.88, "rgba(255,255,255,.62)"],
        [1, "rgba(255,255,255,.34)"],
      ]),
      0,
      0.02,
    );
    all(
      r - t * 0.31,
      t * 0.09,
      cone(g, [
        [0, "rgba(190,216,255,0)"],
        [0.26, "rgba(190,216,255,0)"],
        [0.4, "rgba(190,216,255,.34)"],
        [0.52, "rgba(190,216,255,.06)"],
        [1, "rgba(190,216,255,0)"],
      ]),
      0,
      0.02,
    );
    /* nothing yet: where it begins breathes. Of a ring in pieces only the edge of the first: full light would say it is done */
    if (q.empty && q.pieces) edge(prepare(q.awal), q);
    else if (q.empty) light(prepare(q.awal), q, 0.012);
    else q.awal.width = q.awal.height = 1;
  }

  /* the edge of the piece that comes next */
  function edge(g, q) {
    const t = D * THICK,
      r = D / 2 - t / 2,
      wide = t * 0.86,
      line = jepit(D * 0.0105, 1.5, 3.4),
      [a, b] = pieces(q, t)[q.next[0] ?? 0],
      stroke = (w, colour) => {
        g.strokeStyle = colour;
        g.lineWidth = w;
        arc(g, r, a, b);
        g.stroke();
      };
    g.shadowColor = rgb(q.b.w, 0.85);
    g.shadowBlur = t * 0.5 * (g.canvas.width / (D * 1.3));
    stroke(wide, rgb(q.b.inti, 1));
    g.shadowColor = "transparent";
    g.shadowBlur = 0;
    g.globalCompositeOperation = "destination-out";
    stroke(wide - line * 2, "#000");
    g.globalCompositeOperation = "source-over";
  }

  /* the light, as far as f (0 to 1) */
  function light(g, q, f) {
    if (f <= 0.0005) return;
    const t = D * THICK,
      r = D / 2 - t / 2,
      tl = t * 0.74,
      { w, tua, inti } = q.b,
      B = [];
    if (!q.pieces) B.push([0, TAU * f]);
    else {
      const P = pieces(q, t);
      q.lit.forEach((piece, j) => {
        const u = jepit(f * q.pieces - j, 0, 1),
          [a, b] = P[piece];
        if (u > 0.001) B.push([a, a + (b - a) * u]);
      });
      if (!B.length) return;
    }
    const s = (rr, lw, st, d = 0) => {
      g.strokeStyle = st;
      g.lineWidth = lw;
      for (const [a, b] of B) {
        if (b - a < d * 2) continue;
        arc(g, rr, a + d, b - d);
        g.stroke();
      }
    };
    const px = g.canvas.width / (D * 1.3);
    g.shadowColor = rgb(w, 0.85);
    g.shadowBlur = t * 1.25 * px;
    s(r, t * 0.66, rgb(w, 0.55));
    g.shadowColor = rgb(w, 0.75);
    g.shadowBlur = t * 0.42 * px;
    s(r, t * 0.7, rgb(w, 0.8));
    g.shadowColor = "transparent";
    g.shadowBlur = 0;
    const c = g.createRadialGradient(0, 0, r - tl / 2, 0, 0, r + tl / 2),
      mix = (x, y, u) =>
        rgb(
          x.map((v, i) => Math.round(campur(v, y[i], u))),
          1,
        );
    c.addColorStop(0, mix(tua, w, 0.25));
    c.addColorStop(0.2, mix(tua, w, 0.78));
    c.addColorStop(0.46, mix(w, inti, 0.22));
    c.addColorStop(0.64, mix(w, inti, 0.55));
    c.addColorStop(0.82, mix(w, inti, 0.1));
    c.addColorStop(1, mix(tua, w, 0.55));
    s(r, tl, c);
    /* darker where it begins, brighter at its head */
    const whole = !q.pieces && f > 0.9995;
    if (!q.pieces && !whole) {
      const e = Math.min(1, f);
      s(
        r,
        tl,
        cone(g, [
          [0, rgb(tua, 0.42)],
          [e * 0.55, rgb(tua, 0.1)],
          [Math.max(0.001, e * 0.98), rgb(inti, 0.22)],
          [Math.min(1, e + 0.02), rgb(inti, 0.22)],
          [Math.min(1, e + 0.03), f > 0.97 ? rgb(tua, 0.3) : rgb(tua, 0.42)],
          [1, rgb(tua, 0.42)],
        ]),
      );
    }
    const shine = cone(g, [
      [0, "rgba(255,255,255,.80)"],
      [0.14, "rgba(255,255,255,.42)"],
      [0.34, "rgba(255,255,255,.22)"],
      [0.6, "rgba(255,255,255,.26)"],
      [0.8, "rgba(255,255,255,.70)"],
      [0.9, "rgba(255,255,255,.98)"],
      [1, "rgba(255,255,255,.80)"],
    ]);
    s(r + tl * 0.235, tl * 0.15, shine, whole ? 0 : Math.min(0.03, f * 2));
    s(r - tl * 0.32, tl * 0.07, "rgba(255,255,255,.30)", whole ? 0 : Math.min(0.05, f * 2));
    if (f < 0.9995) {
      const e = B[B.length - 1][1] - Math.PI / 2,
        x = Math.cos(e) * r,
        y = Math.sin(e) * r,
        h = g.createRadialGradient(x, y, 0, x, y, t * 1.15);
      h.addColorStop(0, "rgba(255,255,255,.95)");
      h.addColorStop(0.2, rgb(inti, 0.72));
      h.addColorStop(0.42, rgb(w, 0.26));
      h.addColorStop(1, rgb(w, 0));
      g.fillStyle = h;
      g.beginPath();
      g.arc(x, y, t * 1.15, 0, TAU);
      g.fill();
    }
  }

  /* a golden bead at the edge of the glass for every finished level, side by side at the bottom, near the number */
  function beads(g, m) {
    const R = D / 2 + D * THICK * 0.02,
      r = D * THICK * 0.19,
      j = 0.148;
    for (let i = 0; i < m; i++) {
      const a = Math.PI / 2 + ((m - 1) / 2 - i) * j,
        x = Math.cos(a) * R,
        y = Math.sin(a) * R;
      g.fillStyle = "rgba(3,10,44,.62)";
      g.beginPath();
      g.arc(x, y + r * 0.1, r * 1.32, 0, TAU);
      g.fill();
      const c = g.createRadialGradient(x - r * 0.34, y - r * 0.4, r * 0.05, x, y, r);
      c.addColorStop(0, "#fffef4");
      c.addColorStop(0.26, "#ffe89a");
      c.addColorStop(0.62, "#ffc42c");
      c.addColorStop(1, "#b86a04");
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
      g.strokeStyle = "rgba(255,248,214,.9)";
      g.lineWidth = Math.max(0.7, r * 0.13);
      g.beginPath();
      g.arc(x, y, r * 0.97, Math.PI * 1.05, Math.PI * 1.75);
      g.stroke();
    }
  }

  return {
    size: (d) => (D = d),
    glass,
    fill(q, f, m) {
      const g = prepare(q.nyala);
      light(g, q, f);
      if (m) beads(g, m);
    },
  };
}
