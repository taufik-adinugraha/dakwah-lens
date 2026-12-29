/* The laser on the objects of "Ramai pekan ini": a bright point walks along the lines of an object with a fading tail, then
   its golden part glows for a moment. One object at a time, in turn while the section is in the middle of the screen; the
   one that is touched, pointed at or focused goes first. Still with reduced motion, off the screen, and in a hidden tab. */
import { PATHS } from "./laser_paths";

export function laser(W) {
  const D = document;
  const J = PATHS,
    B = [...D.querySelectorAll(".bt[data-t]")].filter((e) => J[e.dataset.t]),
    TENANG = window.matchMedia("(prefers-reduced-motion:reduce)").matches;
  if (!B.length || TENANG) return;
  const kv = D.createElement("canvas"),
    x = kv.getContext("2d"),
    TEPI = 26,
    EKOR = 330,
    P = {};
  kv.className = "laser";
  kv.setAttribute("aria-hidden", "true");
  /* a soft ball of light: drawn once, then put all along its tail */
  const bola = (...w) => {
    const c = D.createElement("canvas"),
      g = c.getContext("2d"),
      r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    c.width = c.height = 64;
    w.forEach(([t, k]) => r.addColorStop(t, k));
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return c;
  };
  const warna = (c, i) => ({
      garis: i,
      pendar: bola([0, `rgba(${c},.55)`], [0.25, `rgba(${c},.26)`], [0.55, `rgba(${c},.08)`], [1, `rgba(${c},0)`]),
      inti: bola(
        [0, "rgba(255,255,255,1)"],
        [0.16, `rgba(${i},.95)`],
        [0.34, `rgba(${c},.40)`],
        [0.65, `rgba(${c},.10)`],
        [1, `rgba(${c},0)`],
      ),
    }),
    DINGIN = warna("96,176,255", "222,241,255"),
    EMAS = warna("255,164,46", "255,232,176");
  /* the points of a line with the way walked to each */
  const baca = (d) => {
    const n = d.match(/-?\d+/g).map(Number),
      t = [[n[0], n[1], 0]];
    for (let i = 2; i < n.length; i += 2) {
      const a = t[t.length - 1];
      t.push([a[0] + n[i], a[1] + n[i + 1], a[2] + Math.hypot(n[i], n[i + 1])]);
    }
    return t;
  };
  const jalan = (s) =>
    P[s] ||
    (P[s] = J[s].d.map(([d, e, a]) => {
      const t = baca(d);
      return { t, a, l: t[t.length - 1][2], w: e === "em" ? EMAS : DINGIN, em: e === "em" };
    }));
  const di = (t, l) => {
    let a = 0,
      b = t.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      t[m][2] <= l ? (a = m) : (b = m);
    }
    const u = (l - t[a][2]) / (t[b][2] - t[a][2] || 1);
    return [t[a][0] + (t[b][0] - t[a][0]) * u, t[a][1] + (t[b][1] - t[a][1]) * u, a];
  };
  let kini = null,
    mulai = 0,
    rq = 0,
    tunggu = 0,
    tampak = false,
    giliran = -1;
  function pas(e) {
    const b = e.clientWidth,
      t = e.clientHeight,
      [lw, lh] = J[e.dataset.t].k,
      r = Math.min(2, window.devicePixelRatio || 1),
      s = Math.min(b / lw, t / lh),
      kw = Math.round((b + TEPI * 2) * r),
      kh = Math.round((t + TEPI * 2) * r);
    if (kv.width !== kw || kv.height !== kh) {
      kv.width = kw;
      kv.height = kh;
    }
    return { r, s, x: TEPI + (b - lw * s) / 2, y: TEPI + (t - lh * s) / 2 };
  }
  /* h: how far the point has walked, in units of the picture; sisa: 1..0, the gold that still glows afterwards */
  function lukis(e, h, sisa) {
    const g = pas(e),
      q = g.r * g.s,
      px = 1 / g.s,
      bt = Math.min(1.25, 0.8 + g.s * 0.75);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, kv.width, kv.height);
    x.setTransform(q, 0, 0, q, g.x * g.r, g.y * g.r);
    x.globalCompositeOperation = "lighter";
    x.lineJoin = "round";
    const tempel = (c, p, r, a) => {
      x.globalAlpha = a;
      x.drawImage(c, p[0] - r * px, p[1] - r * px, 2 * r * px, 2 * r * px);
    };
    for (const j of jalan(e.dataset.t)) {
      const k = h - j.a,
        L = 7;
      if (k <= 0 || (k - EKOR >= j.l && !(j.em && sisa))) continue;
      if (j.em && k >= j.l && sisa) {
        x.strokeStyle = `rgb(${j.w.garis})`;
        x.lineCap = "round";
        x.globalAlpha = 0.55 * sisa;
        x.lineWidth = 1.5 * px;
        x.beginPath();
        j.t.forEach((p, i) => x[i ? "lineTo" : "moveTo"](p[0], p[1]));
        x.stroke();
        for (let l = 0; l < j.l; l += 13) tempel(j.w.pendar, di(j.t, l), 12 * bt, 0.17 * sisa);
      }
      x.strokeStyle = `rgb(${j.w.garis})`;
      x.lineCap = "butt";
      for (let d = EKOR; d > 0; d -= L) {
        const l1 = Math.min(k - d + L, j.l),
          l0 = Math.max(k - d, 0);
        if (l1 <= l0) continue;
        const f = 1 - (d - L / 2) / EKOR,
          a = di(j.t, l0),
          b = di(j.t, l1);
        x.globalAlpha = Math.pow(f, 1.5);
        x.lineWidth = (0.9 + 1.3 * f * f) * bt * px;
        x.beginPath();
        x.moveTo(a[0], a[1]);
        for (let i = a[2] + 1; i <= b[2]; i++) x.lineTo(j.t[i][0], j.t[i][1]);
        x.lineTo(b[0], b[1]);
        x.stroke();
        tempel(j.w.pendar, b, (6 + 8 * f) * bt, 0.42 * f * f);
      }
      if (k < j.l) {
        const p = di(j.t, k),
          m = Math.min(1, k / 30);
        tempel(j.w.pendar, p, 25 * bt, 0.9 * m);
        tempel(j.w.inti, p, 9.5 * bt, m);
      }
    }
    x.globalAlpha = 1;
  }
  const lama = (e) => 1500 + Math.min(1, J[e.dataset.t].p / 3600) * 1400,
    habis = 900;
  function bingkai(t) {
    if (!kini) return;
    if (!mulai) mulai = t;
    const d = t - mulai,
      T = lama(kini),
      p = J[kini.dataset.t].p,
      u = Math.min(1, d / T);
    lukis(
      kini,
      (d < T ? u * u * (3 - 2 * u) * 0.35 + u * 0.65 : 1 + ((d - T) / habis) * 0.3) * p +
        (d > T ? ((d - T) / habis) * EKOR : 0),
      d < T ? 1 : Math.max(0, 1 - (d - T) / habis),
    );
    if (d < T + habis) rq = W.requestAnimationFrame(bingkai);
    else selesai(tampak);
  }
  function selesai(lanjut) {
    window.cancelAnimationFrame(rq);
    if (kini) kini.classList.remove("kena");
    kv.remove();
    kini = null;
    clearTimeout(tunggu);
    if (lanjut) tunggu = W.setTimeout(berikut, giliran === B.length - 1 ? 4200 : 700);
  }
  function jalankan(e) {
    if (kini === e) return;
    selesai(false);
    kini = e;
    mulai = 0;
    e.append(kv);
    e.classList.add("kena");
    rq = W.requestAnimationFrame(bingkai);
  }
  const diTengah = (e) => {
    const r = e.getBoundingClientRect(),
      y = r.top + r.height / 2;
    return y > innerHeight * 0.12 && y < innerHeight * 0.88;
  };
  function berikut() {
    if (!tampak || kini || D.hidden) return;
    for (let i = 1; i <= B.length; i++) {
      const z = (giliran + i) % B.length;
      if (diTengah(B[z])) {
        giliran = z;
        jalankan(B[z]);
        return;
      }
    }
    tunggu = W.setTimeout(berikut, 600);
  }
  const T = B[0].closest("section") || D.body;
  new W.IntersectionObserver(
    (q) => {
      tampak = q[q.length - 1].isIntersecting;
      if (tampak) {
        clearTimeout(tunggu);
        if (!kini) tunggu = W.setTimeout(berikut, 500);
      } else selesai(false);
    },
    { rootMargin: "-30% 0px -30% 0px" },
  ).observe(T);
  W.on(document, "visibilitychange", () => {
    if (D.hidden) selesai(false);
    else if (tampak) tunggu = W.setTimeout(berikut, 600);
  });
  B.forEach((e, i) => {
    const a = e.closest("a") || e,
      m = () => {
        giliran = i;
        jalankan(e);
      };
    W.on(a, "pointerenter", m);
    W.on(a, "focus", () => {
      if (a.matches(":focus-visible")) m();
    });
    W.on(a, "touchstart", m, { passive: true });
  });
  W.IkonLaser = {
    uji(i, u) {
      selesai(false);
      tampak = false;
      kini = B[i];
      B[i].append(kv);
      B[i].classList.add("kena");
      lukis(B[i], u * J[B[i].dataset.t].p, 1);
    },
    get kini() {
      return kini && kini.dataset.t;
    },
  };
}
