/* What stands in the middle of two of the rings: the next word as letters of green glass, and the Earth with a light at every
 * place somebody has been. */
const TAU = Math.PI * 2;

/** The word `t` in the canvas `k`, `size` CSS pixels wide. */
export function glassWord(k, t, size, campur) {
  const z = Math.round(size * Math.min(2, devicePixelRatio || 1));
  k.width = k.height = z;
  const g = k.getContext("2d");
  g.direction = "rtl";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  let f = z * 0.5;
  const family = getComputedStyle(k).getPropertyValue("--ar") || "serif",
    set = () => (g.font = `400 ${f}px ${family}`);
  set();
  let m = g.measureText(t);
  f *= Math.min(
    (z * 0.82) / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight),
    (z * 0.66) / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent),
  );
  set();
  m = g.measureText(t);
  const x = z / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
    y = z / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
    N = Math.ceil(Math.max(3, z * 0.03));
  for (let j = N; j > 0; j--) {
    const u = j / N;
    g.fillStyle = `rgb(${Math.round(campur(58, 6, u))},${Math.round(campur(152, 74, u))},${Math.round(campur(54, 34, u))})`;
    g.fillText(t, x + j * 0.22, y + j);
  }
  const e = g.createLinearGradient(0, y - m.actualBoundingBoxAscent, 0, y + m.actualBoundingBoxDescent);
  e.addColorStop(0, "#fbfff4");
  e.addColorStop(0.3, "#d9fbbd");
  e.addColorStop(0.52, "#a8ec82");
  e.addColorStop(0.6, "#efffe0");
  e.addColorStop(0.78, "#a2ea7a");
  e.addColorStop(1, "#6fcb52");
  const b = Math.max(1, z * 0.005);
  g.fillStyle = "#fcfff8";
  g.fillText(t, x - b * 0.4, y - b);
  g.fillStyle = e;
  g.fillText(t, x, y);
}

/** Lights on bumi-atlas.webp, which looks at 40° east, 19° north. `been`: [lon, lat] of each place; `pointed` shines alone and
 *  larger; without it `next` has a thin circle. */
export function lights(k, size, been, next, pointed) {
  const z = Math.round(size * Math.min(2, devicePixelRatio || 1)),
    g = ((k.width = k.height = z), k.getContext("2d")),
    r = z / 2,
    R = Math.PI / 180,
    tilt = 19 * R;
  const place = ([lon, lat]) => {
    const d = (lon - 40) * R,
      f = lat * R,
      front = Math.sin(tilt) * Math.sin(f) + Math.cos(tilt) * Math.cos(f) * Math.cos(d);
    if (front < 0.08) return null;
    return [
      r + Math.cos(f) * Math.sin(d) * r * 0.996,
      r - (Math.cos(tilt) * Math.sin(f) - Math.sin(tilt) * Math.cos(f) * Math.cos(d)) * r * 0.996,
    ];
  };
  const glow = ([x, y], rr, stops) => {
    const h = g.createRadialGradient(x, y, 0, x, y, rr);
    stops.forEach(([o, c]) => h.addColorStop(o, c));
    g.fillStyle = h;
    g.beginPath();
    g.arc(x, y, rr, 0, TAU);
    g.fill();
  };
  g.beginPath();
  g.arc(r, r, r * 0.995, 0, TAU);
  g.clip();
  for (const c of been) {
    const q = c && place(c);
    if (q)
      glow(q, z * 0.055, [
        [0, "#fff"],
        [0.22, "#fff3c4"],
        [0.34, "rgba(255,196,60,.85)"],
        [1, "rgba(255,170,30,0)"],
      ]);
  }
  const q = pointed ? place(pointed) : place(next);
  if (!q) return;
  if (pointed)
    return glow(q, z * 0.12, [
      [0, "#fff"],
      [0.18, "#fff6d0"],
      [0.3, "rgba(255,206,84,.8)"],
      [1, "rgba(255,170,30,0)"],
    ]);
  g.lineWidth = z * 0.011;
  for (const [colour, dy] of [
    ["rgba(0,20,60,.45)", z * 0.004],
    ["#fff", 0],
  ]) {
    g.strokeStyle = colour;
    g.beginPath();
    g.arc(q[0], q[1] + dy, z * 0.03, 0, TAU);
    g.stroke();
  }
}

/** Plays a cut of a recording, one at a time: `cut` is wordVoice() of lib/belajar. */
export function speaker(W) {
  const a = new Audio();
  let turn = 0;
  W.atEnd?.(() => a.pause());
  return ({ voice, from, to }) => {
    const mine = ++turn;
    a.pause();
    a.src = voice;
    a.onloadedmetadata = () => (a.currentTime = from / 1000);
    const watch = () => {
      if (mine !== turn || a.ended) return;
      if (a.currentTime * 1000 >= to - 12) return a.pause();
      W.requestAnimationFrame(watch);
    };
    a.play().then(watch, () => {});
  };
}
