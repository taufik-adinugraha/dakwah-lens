/**
 * The turning globe of "Atlas Dunia Islam" on the home page (owner 2026-12-25: "the globe
 * should appear as hero in main page"). A small sibling of the atlas's own globe: one shader
 * draws the Earth, a 2D canvas on top draws the lands with a Muslim ruler and the city lights
 * of the running year. No library; the data (`public/atlas-globe/`) is built by
 * `tools/beranda_data.mjs` in the atlas's own folder from the same sources as the atlas.
 *
 * Everything here is plain DOM + canvas so it can be drawn and tested without React.
 */

export const YEAR_MIN = 570;
export const YEAR_MAX = 1900;
/** The still picture under the canvas shows this year and this side of the Earth. */
export const YEAR_START = 1240;

type Ring = number[];
export type GlobePlace = {
  i: string;
  n: string;
  c: [number, number];
  /** [year, name before that year] */
  o?: [number, string];
  /** a single event instead of a city: its year, and for how many years its mark shows */
  e?: number;
  v?: number;
  a?: number;
  b?: number;
  /** a large city */
  g?: 1;
  /** gaps: [from, to] years in which the light is out */
  q?: [number, number][];
};
/** [year, 1 = lit / 0 = out, caption, place id, 1 = the year is approximate] */
export type GlobeEvent = [number, 0 | 1, string, string, 0 | 1];
export type GlobeData = {
  s: number;
  names: [string, number][];
  /** [name index, from, to, label point, area, rings as whole-number steps of 1/s degree] */
  lands: [number, number, number, [number, number], number, Ring[]][];
  places: GlobePlace[];
  ev: GlobeEvent[];
};

export type GlobeState = { on?: 1; off?: 1; mark?: number; age: number };

/** Is this place's light on in year y? `age` = years since it changed. */
export function placeState(p: GlobePlace, y: number): GlobeState | null {
  if (p.e != null) {
    const d = Math.abs(y - p.e);
    const w = p.v ?? 30;
    return d <= w ? { mark: 1 - (d / w) * 0.75, age: d } : null;
  }
  if (p.a == null) return null;
  const gaps = p.q ?? [];
  const gap = gaps.find((q) => y >= q[0] && y < q[1]);
  if (gap) return y - gap[0] < 60 ? { off: 1, age: y - gap[0] } : null;
  if (y >= p.a && (p.b == null || y < p.b)) {
    const since = Math.max(p.a, ...gaps.filter((q) => y >= q[1]).map((q) => q[1]));
    return { on: 1, age: y - since };
  }
  if (p.b != null && y >= p.b && y - p.b < 60) return { off: 1, age: y - p.b };
  return null;
}

/** Captions need time to be read: large cities first, then whatever still fits at least
 *  `gap` years away from the ones already chosen. */
export function pickEvents(ev: GlobeEvent[], places: GlobePlace[], gap = 22): GlobeEvent[] {
  const big = new Set(places.filter((p) => p.g).map((p) => p.i));
  const out: GlobeEvent[] = [];
  const order = [...ev].sort((x, y) => Number(big.has(y[3])) - Number(big.has(x[3])) || x[0] - y[0]);
  for (const e of order) if (out.every((o) => Math.abs(o[0] - e[0]) >= gap)) out.push(e);
  return out.sort((x, y) => x[0] - y[0]);
}

/** Which side of the Earth faces the visitor as the years pass: [year, longitude, latitude]. */
const PATH: [number, number, number][] = [
  [570, 46, 22], [680, 40, 24], [790, 30, 25], [900, 42, 24], [1040, 40, 24], [1160, 38, 22],
  [1240, 50, 21], [1300, 66, 17], [1400, 74, 16], [1470, 58, 20], [1530, 74, 15], [1620, 92, 10],
  [1730, 84, 12], [1810, 60, 16], [1900, 58, 18],
];
export function pathAt(y: number): [number, number] {
  let i = 1;
  while (i < PATH.length - 1 && PATH[i][0] < y) i++;
  const a = PATH[i - 1], b = PATH[i];
  const u = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0])));
  const m = (k: 1 | 2, j: number) => {
    const p = PATH[Math.max(0, j - 1)], n = PATH[Math.min(PATH.length - 1, j + 1)];
    return (n[k] - p[k]) / (n[0] - p[0]);
  };
  const w = b[0] - a[0], u2 = u * u, u3 = u2 * u;
  const at = (k: 1 | 2) =>
    (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * w * m(k, i - 1) +
    (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * w * m(k, i);
  return [at(1), at(2)];
}

/** For how many years after its own year a caption stays. */
const CAPTION_YEARS = 3;
const D = Math.PI / 180;
const HUE = ["#e0a83e", "#7fb56b", "#d4714a", "#46aaa2", "#b07ab0", "#d8c27a", "#6f9bd6"];
const vec = (lo: number, la: number): [number, number, number] => {
  const c = Math.cos(la * D);
  return [c * Math.sin(lo * D), Math.sin(la * D), c * Math.cos(lo * D)];
};
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
const FRAG = `precision highp float;
uniform vec2 C;uniform float R;uniform vec2 L;uniform sampler2D T;
void main(){
 vec2 p=(gl_FragCoord.xy-C)/R;float r=dot(p,p),d=sqrt(r);
 if(d>1.){float g=exp(-(d-1.)*26.)*.5*smoothstep(1.08,1.,d);vec3 a=vec3(.42,.78,.74);
  gl_FragColor=vec4(a*g*(.45+.55*clamp(dot(normalize(p),vec2(-.6,.8)),0.,1.)),g*.7);return;}
 float z=sqrt(1.-r),s=sin(L.y),c=cos(L.y);
 float la=asin(clamp(z*s+p.y*c,-1.,1.)),lo=L.x+atan(p.x,z*c-p.y*s);
 vec3 k=texture2D(T,vec2(fract(lo/6.2831853+.5),.5-la/3.14159265)).rgb;
 float l=dot(vec3(p,z),normalize(vec3(-.5,.55,.8)));
 k*=.42+.78*clamp(l,0.,1.);float f=pow(1.-z,3.5);k+=vec3(.20,.42,.40)*f*.9;
 float aa=clamp((1.-d)*R,0.,1.);gl_FragColor=vec4(k*aa,aa);
}`;

type Land = { n: number; a: number; b: number; p: [number, number, number]; ar: number; r: Float32Array[] };

export type GlobeOptions = {
  /** square element; the two canvases are put in it and taken out again on destroy */
  stage: HTMLElement;
  /** the strip of years, or null to leave it out */
  strip: HTMLCanvasElement | null;
  data: GlobeData;
  earthUrl: string;
  /** no motion by itself (prefers-reduced-motion) */
  calm: boolean;
  onYear: (year: number) => void;
  onEvent: (e: GlobeEvent | null) => void;
  onPlaying: (on: boolean) => void;
  onPick: (id: string) => void;
  /** the first full frame is on the canvas */
  onReady: () => void;
};
export type GlobeHandle = {
  setYear: (y: number) => void;
  play: (on: boolean) => void;
  destroy: () => void;
};

/** Returns null when the browser has no WebGL; the still picture then stays. */
export function mountGlobe(o: GlobeOptions): GlobeHandle | null {
  const ball = document.createElement("canvas"), map = document.createElement("canvas");
  const maybeGl = ball.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true });
  const maybe2d = map.getContext("2d");
  if (!maybeGl || !maybe2d) return null;
  const gl: WebGLRenderingContext = maybeGl, g: CanvasRenderingContext2D = maybe2d;
  const shader = (t: number, s: string) => {
    const h = gl.createShader(t)!;
    gl.shaderSource(h, s);
    gl.compileShader(h);
    return h;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  for (const c of [ball, map]) {
    c.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    o.stage.append(c);
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(prog, 0, "a");
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const uC = gl.getUniformLocation(prog, "C"), uR = gl.getUniformLocation(prog, "R"), uL = gl.getUniformLocation(prog, "L");

  const { data } = o;
  const lands: Land[] = data.lands.map(([n, a, b, p, ar, rings]) => ({
    n, a, b, ar, p: vec(p[0], p[1]),
    r: rings.map((q) => {
      const pts: [number, number][] = [];
      let x = 0, y = 0;
      for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; pts.push([x / data.s, y / data.s]); }
      const out: number[] = [];
      pts.forEach((a1, i) => {
        // long edges are cut so that they bend with the ball
        const b1 = pts[(i + 1) % pts.length];
        const k = Math.max(1, Math.ceil(Math.hypot(a1[0] - b1[0], a1[1] - b1[1]) / 4));
        for (let j = 0; j < k; j++) out.push(...vec(a1[0] + ((b1[0] - a1[0]) * j) / k, a1[1] + ((b1[1] - a1[1]) * j) / k));
      });
      return new Float32Array(out);
    }),
  }));
  const spots = data.places.map((p) => ({ p, v: vec(p.c[0], p.c[1]) }));
  const events = pickEvents(data.ev, data.places);

  const css = getComputedStyle(o.stage);
  const sans = css.fontFamily || "system-ui,sans-serif";
  const serif = css.getPropertyValue("--font-fraunces").trim() || "Georgia,serif";

  let year = YEAR_START, lastYear = NaN, playing = false, dirty = true, alive = true, seen = true, ready = false;
  let size = 0, dpr = 1, R = 1, cx = 0, cy = 0;
  let lonOff = 0, latOff = 0, spin = 0, touched = -1e9, hold = 0, rewind: { from: number; t: number } | null = null;
  let m: number[] = [];
  let hits: [number, number, string][] = [];
  let shown: GlobeEvent | null = null;
  let raf = 0, prev = performance.now(), last = 0;

  const proj = (v: readonly number[]) => [
    cx + (m[0] * v[0] + m[2] * v[2]) * R,
    cy - (m[3] * v[0] + m[4] * v[1] + m[5] * v[2]) * R,
    m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
  ];
  const trace = (f: Land) => {
    let any = false;
    g.beginPath();
    for (const r of f.r) {
      const P: number[] = [];
      let front = false;
      for (let i = 0; i < r.length; i += 3) {
        const a = r[i], b = r[i + 1], c = r[i + 2];
        let x = m[0] * a + m[2] * c, y = m[3] * a + m[4] * b + m[5] * c;
        if (m[6] * a + m[7] * b + m[8] * c > 0) front = true;
        else { const h = Math.hypot(x, y) || 1; x /= h; y /= h; }
        P.push(cx + x * R, cy - y * R);
      }
      if (!front) continue;
      any = true;
      g.moveTo(P[0], P[1]);
      for (let i = 2; i < P.length; i += 2) g.lineTo(P[i], P[i + 1]);
      g.closePath();
    }
    return any;
  };
  const lamp = (x: number, y: number, s: GlobeState, big: boolean, now: number, k: number) => {
    const px = (x - cx) / R, py = (y - cy) / R, t = px * px + py * py;
    let ux = px * t, uy = -(1 - t) + py * t;
    const q = Math.hypot(ux, uy) || 1;
    ux /= q; uy /= q;
    if (s.on) {
      const b = (big ? 1.25 : 1) * k, h = 34 * b * Math.min(1, 0.35 + s.age / 6), tw = o.calm ? 1 : 0.94 + 0.06 * Math.sin(now / 420 + x);
      const G = g.createRadialGradient(x, y, 0, x, y, 24 * b);
      G.addColorStop(0, "rgba(255,226,150,.85)"); G.addColorStop(0.25, "rgba(255,200,100,.38)"); G.addColorStop(1, "rgba(255,190,90,0)");
      g.fillStyle = G; g.beginPath(); g.arc(x, y, 24 * b, 0, 7); g.fill();
      const B = g.createLinearGradient(x, y, x + ux * h, y + uy * h);
      B.addColorStop(0, `rgba(255,238,190,${0.95 * tw})`); B.addColorStop(1, "rgba(255,214,130,0)");
      g.strokeStyle = B; g.lineCap = "round"; g.lineWidth = 4 * b; g.beginPath(); g.moveTo(x, y); g.lineTo(x + ux * h, y + uy * h); g.stroke();
      g.fillStyle = "#fffaf0"; g.beginPath(); g.arc(x, y, 3.2 * b, 0, 7); g.fill();
      if (s.age < 14) { g.strokeStyle = `rgba(255,226,150,${1 - s.age / 14})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, (8 + s.age * 2.6) * k, 0, 7); g.stroke(); }
    } else if (s.off) {
      const f = 1 - s.age / 60;
      g.fillStyle = `rgba(30,14,10,${0.55 * f})`; g.beginPath(); g.arc(x, y, 7 * k, 0, 7); g.fill();
      g.strokeStyle = `rgba(255,150,115,${0.95 * f})`; g.lineWidth = 1.8; g.beginPath(); g.arc(x, y, 5 * k, 0, 7); g.stroke();
      if (s.age < 12) { g.lineWidth = 2; g.strokeStyle = `rgba(255,140,105,${1 - s.age / 12})`; g.beginPath(); g.arc(x, y, (26 - s.age * 1.6) * k, 0, 7); g.stroke(); }
    } else {
      g.globalAlpha = s.mark ?? 1; g.fillStyle = "#fff4d8"; g.beginPath(); g.moveTo(x, y - 5); g.lineTo(x + 4.5, y); g.lineTo(x, y + 5); g.lineTo(x - 4.5, y); g.closePath(); g.fill(); g.globalAlpha = 1;
    }
  };

  function draw(now: number) {
    const [plon, plat] = pathAt(year);
    const lon = plon + lonOff, lat = Math.max(-60, Math.min(70, plat + latOff));
    const ca = Math.cos(lon * D), sa = Math.sin(lon * D), cb = Math.cos(lat * D), sb = Math.sin(lat * D);
    m = [ca, 0, -sa, -sb * sa, cb, -sb * ca, cb * sa, sb, cb * ca];
    gl.viewport(0, 0, ball.width, ball.height);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uC, cx * dpr, (size - cy) * dpr); gl.uniform1f(uR, R * dpr); gl.uniform2f(uL, lon * D, lat * D);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, size, size);
    const y = Math.round(year), small = size < 480, k = small ? 0.72 : 1;
    const L = lands.filter((f) => f.a <= y && f.b >= y);
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.lineJoin = "round";
    for (const f of L) {
      if (!trace(f)) continue;
      const c = HUE[data.names[f.n][1]] ?? HUE[0];
      g.globalAlpha = 0.46; g.fillStyle = c; g.fill("evenodd");
      g.globalAlpha = 0.9; g.strokeStyle = c; g.lineWidth = 1.1; g.stroke();
    }
    g.globalAlpha = 1; g.restore();

    const boxes: number[][] = [];
    const clash = (b: number[]) => boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    const P: { p: GlobePlace; s: GlobeState; q: number[] }[] = [];
    hits = [];
    for (const { p, v } of spots) {
      const s = placeState(p, y);
      if (!s) continue;
      const q = proj(v);
      if (q[2] < 0.06) continue;
      P.push({ p, s, q });
      // on a phone a name may cross another light's glow, never its dot, or hardly any would fit
      boxes.push(small ? [q[0] - 4, q[1] - 4, q[0] + 4, q[1] + 4] : [q[0] - 9, q[1] - (s.on ? 24 : 9), q[0] + 9, q[1] + 9]);
      hits.push([q[0], q[1], p.i]);
    }
    for (const { p, s, q } of P) lamp(q[0], q[1], s, !!p.g, now, k);
    P.sort((a, b) => (b.p.g ?? 0) - (a.p.g ?? 0) || (b.s.on ?? 0) - (a.s.on ?? 0) || a.s.age - b.s.age);
    g.textBaseline = "middle"; g.textAlign = "left"; g.lineJoin = "round";
    let left = small ? 8 : 26;
    for (const { p, s, q } of P) {
      if (!left) break;
      if (s.mark && small) continue;
      const t = p.o && y < p.o[0] ? p.o[1] : p.n;
      g.font = `${s.on ? 600 : 500} ${small ? 12 : 13.5}px ${sans}`;
      const w = g.measureText(t).width, d = 12 * k;
      const tries = [[q[0] + d, q[1]], [q[0] - w - d, q[1]], [q[0] - w / 2, q[1] + 19 * k], [q[0] - w / 2, q[1] - (s.on ? 42 : 18) * k]];
      for (const [x, yy] of tries) {
        const b = [x - 3, yy - 9, x + w + 3, yy + 9];
        if (Math.hypot(Math.max(Math.abs(x - cx), Math.abs(x + w - cx)), yy - cy) > R * 0.99 || clash(b)) continue;
        boxes.push(b);
        g.lineWidth = 3.5; g.strokeStyle = "rgba(5,24,26,.82)"; g.strokeText(t, x, yy);
        g.fillStyle = s.on ? "#fff3d2" : s.off ? "#ffc4ae" : "#eef0e4"; g.fillText(t, x, yy);
        hits.push([x + w / 2, yy, p.i]); left--;
        break;
      }
    }
    if (small) return;
    const lit = new Set(P.map((q) => q.p.n));
    for (const f of L) {
      const [name] = data.names[f.n], px = Math.sqrt(f.ar) * D * R;
      if (px < 34 || lit.has(name)) continue;
      const q = proj(f.p);
      if (q[2] < 0.35) continue;
      const z = Math.max(12.5, Math.min(19, px / 6.5));
      g.font = `italic 500 ${z}px ${serif}`;
      const w = g.measureText(name).width, b = [q[0] - w / 2 - 3, q[1] - z * 0.6, q[0] + w / 2 + 3, q[1] + z * 0.6];
      if (w > px * 2.1 || clash(b)) continue;
      boxes.push(b);
      g.lineWidth = 3; g.strokeStyle = "rgba(6,26,26,.6)"; g.strokeText(name, b[0] + 3, q[1]);
      g.fillStyle = "#fbf6e6"; g.fillText(name, b[0] + 3, q[1]);
    }
  }

  /* the strip of years: every city is a bar, gold while its light is on */
  const s2 = o.strip?.getContext("2d") ?? null;
  const lane = new Map<string, number>(), ends: number[] = [];
  for (const p of data.places.filter((q) => q.e == null && q.a != null).sort((a, b) => a.a! - b.a!)) {
    let i = ends.findIndex((e) => e + 14 < p.a!);
    if (i < 0) i = ends.push(0) - 1;
    ends[i] = p.b ?? 1999;
    lane.set(p.i, i);
  }
  let sw = 0, sh = 0;
  function strip() {
    if (!s2 || !o.strip || sw < 40) return;
    const y = Math.round(year), h = (sh - 15) / ends.length, tx = (q: number) => 7 + ((q - YEAR_MIN) / (YEAR_MAX - YEAR_MIN)) * (sw - 14);
    s2.setTransform(dpr, 0, 0, dpr, 0, 0); s2.clearRect(0, 0, sw, sh);
    for (const p of data.places) {
      const i = lane.get(p.i);
      if (i == null) continue;
      const on = !!placeState(p, y)?.on, cut = [p.a!, ...(p.q ?? []).flat(), p.b ?? YEAR_MAX + 6];
      s2.globalAlpha = on ? 1 : 0.3; s2.fillStyle = on ? "#b07a14" : "#0e5a3c";
      for (let j = 0; j < cut.length; j += 2) {
        const x = tx(cut[j]), e = Math.min(sw, tx(cut[j + 1]));
        s2.fillRect(x, i * h + 0.5, Math.max(2, e - x - 1), Math.max(1.5, h - 1.5));
      }
    }
    s2.globalAlpha = 1; s2.fillStyle = "#1b1a17"; s2.fillRect(tx(year) - 1, 0, 2, sh - 14);
    s2.fillStyle = "#5c5a52"; s2.font = `11.5px ${sans}`; s2.textBaseline = "alphabetic";
    for (let q = 600; q <= YEAR_MAX; q += sw < 420 ? 300 : 100) {
      const w = s2.measureText(String(q)).width;
      s2.fillText(String(q), Math.max(0, Math.min(sw - w, tx(q) - w / 2)), sh - 1);
    }
  }

  const setYear = (y: number) => {
    year = Math.max(YEAR_MIN, Math.min(YEAR_MAX, y));
    dirty = true;
    const n = Math.round(year);
    if (n === lastYear) return;
    lastYear = n;
    o.onYear(n);
  };
  const say = (e: GlobeEvent | null) => { if (e !== shown) { shown = e; o.onEvent(e); } };
  const nearest = (y: number) => {
    let b: GlobeEvent | null = null;
    for (const e of data.ev) if (e[0] <= y && y - e[0] <= CAPTION_YEARS) b = e;
    return b;
  };
  const setPlaying = (on: boolean) => { if (on !== playing) { playing = on; o.onPlaying(on); } };

  function tick(now: number) {
    if (!alive) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    if (!seen || document.hidden || !size) return;
    if (playing) {
      if (rewind) {
        rewind.t += dt / 3.2;
        const u = Math.min(1, rewind.t), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        setYear(rewind.from + (YEAR_MIN - rewind.from) * e);
        if (u >= 1) rewind = null;
      } else if (year >= YEAR_MAX) {
        hold += dt;
        if (hold > 3) { hold = 0; rewind = { from: YEAR_MAX, t: 0 }; say(null); }
      } else {
        // Time nearly stands still while a line can be read: a caption never stays on for
        // more than a few years, or "1295, Baghdad runtuh" would be wrong history.
        const y0 = year;
        setYear(year + dt * (shown && year - shown[0] < CAPTION_YEARS ? CAPTION_YEARS / 2.6 : 15));
        const e = events.find((q) => q[0] > y0 && q[0] <= year);
        if (e) { say(e); setYear(e[0]); }
        else if (shown && (year < shown[0] || year - shown[0] >= CAPTION_YEARS)) say(null);
      }
    }
    if (spin) { lonOff += spin * dt; spin *= Math.pow(0.03, dt); if (Math.abs(spin) < 0.5) spin = 0; dirty = true; }
    // a few seconds after a hand let go, the globe eases back to its own path
    if (playing && !drag && now - touched > 6000 && (lonOff || latOff)) {
      const k = Math.exp(-dt * 0.7);
      lonOff = wrap(lonOff) * k; latOff *= k;
      if (Math.abs(lonOff) < 0.05 && Math.abs(latOff) < 0.05) lonOff = latOff = 0;
      dirty = true;
    }
    if (dirty || (!o.calm && now - last > 70)) {
      const wasDirty = dirty;
      last = now; dirty = false;
      draw(now);
      if (wasDirty) strip();
      if (!ready && textured) { ready = true; o.onReady(); }
    }
  }

  /* hands: sideways turns the globe; up and down stays the page's own scroll on a phone */
  let drag: { x: number; y: number; moved: number; v: number; t: number } | null = null;
  const at = (e: PointerEvent) => { const b = o.stage.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const near = (x: number, y: number) => {
    let b: string | null = null, d = 24;
    for (const h of hits) { const q = Math.hypot(h[0] - x, h[1] - y); if (q < d) { d = q; b = h[2]; } }
    return b;
  };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    const [x, y] = at(e);
    if (Math.hypot(x - cx, y - cy) > R) return;
    drag = { x, y, moved: 0, v: 0, t: performance.now() }; spin = 0;
    o.stage.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const [x, y] = at(e);
    if (!drag) { if (e.pointerType === "mouse") o.stage.style.cursor = near(x, y) ? "pointer" : Math.hypot(x - cx, y - cy) < R ? "grab" : ""; return; }
    const now = performance.now(), dx = (x - drag.x) / (R * D), dy = (y - drag.y) / (R * D);
    lonOff -= dx; if (e.pointerType === "mouse") latOff = Math.max(-60, Math.min(60, latOff + dy));
    drag.moved += Math.abs(x - drag.x) + Math.abs(y - drag.y);
    drag.v = -dx / (Math.max(8, now - drag.t) / 1000);
    drag.x = x; drag.y = y; drag.t = now; touched = now; dirty = true;
    if (e.pointerType === "mouse") o.stage.style.cursor = "grabbing";
  };
  const up = (e: PointerEvent) => {
    if (!drag) return;
    const q = drag;
    drag = null; o.stage.style.cursor = "";
    if (e.type === "pointerup" && q.moved < 7) { const id = near(q.x, q.y); if (id) o.onPick(id); return; }
    if (!o.calm && performance.now() - q.t < 60) spin = Math.max(-90, Math.min(90, q.v));
  };
  o.stage.addEventListener("pointerdown", down); o.stage.addEventListener("pointermove", move);
  o.stage.addEventListener("pointerup", up); o.stage.addEventListener("pointercancel", up);

  const measure = () => {
    size = Math.min(o.stage.clientWidth, o.stage.clientHeight); dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [ball, map]) { c.width = c.height = Math.round(size * dpr); }
    R = size * 0.47; cx = cy = size / 2;
    if (o.strip) { sw = o.strip.clientWidth; sh = o.strip.clientHeight; o.strip.width = Math.round(sw * dpr); o.strip.height = Math.round(sh * dpr); }
    dirty = true;
  };
  const ro = new ResizeObserver(measure);
  ro.observe(o.stage); if (o.strip) ro.observe(o.strip);
  const io = new IntersectionObserver((q) => { seen = q[q.length - 1].isIntersecting; prev = performance.now(); }, { rootMargin: "80px" });
  io.observe(o.stage);
  void document.fonts?.ready.then(() => { dirty = true; });

  let textured = false;
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([14, 46, 52]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const img = new Image();
  img.onload = () => {
    if (!alive) return;
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    textured = true; dirty = true;
  };
  img.src = o.earthUrl;

  measure(); setYear(YEAR_START);
  if (o.calm) say(nearest(YEAR_START)); else setPlaying(true);
  raf = requestAnimationFrame(tick);

  return {
    setYear: (y) => { setPlaying(false); rewind = null; setYear(y); say(nearest(Math.round(year))); touched = performance.now(); },
    play: (on) => { if (on && year >= YEAR_MAX) setYear(YEAR_MIN); hold = 0; rewind = null; setPlaying(on); },
    destroy: () => {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
      o.stage.removeEventListener("pointerdown", down); o.stage.removeEventListener("pointermove", move);
      o.stage.removeEventListener("pointerup", up); o.stage.removeEventListener("pointercancel", up);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      ball.remove(); map.remove();
    },
  };
}
