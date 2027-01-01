import { start as quiet } from "../login/quiet";

const NS = "http://www.w3.org/2000/svg";

/* The kite whose thread has snapped: it drifts by itself, can be pulled and thrown, and its tail and the loose thread go
   with the wind. A tap turns it round once. */
export function start(W) {
  quiet(W);
  const S = W.Situs,
    { $, TENANG } = S,
    D = document,
    sky = $(".layangan"),
    kite = $("#layang"),
    tail = $("#ekor"),
    thread = $("#benang"),
    /* `n` points, `j` apart */
    chain = (n, j) => ({ n, j, p: Array.from({ length: n }, () => [0, 0, 0, 0]) }),
    T = chain(15, 21),
    B = chain(20, 19);
  sky.removeAttribute("viewBox");
  const bows = [4, 7, 10, 13].map((i, n) => {
    const g = D.createElementNS(NS, "g");
    g.innerHTML = `<path d="M0 0-19-11V11ZM0 0 19-11V11Z" fill="url(#${n % 2 ? "ly-merah" : "ly-krem"})"/><circle r="4.2" fill="url(#ly-emas)"/>`;
    $("#pitanya").append(g);
    return [i, g];
  });
  let w = 0,
    h = 0,
    k = 1,
    x = 0,
    y = 0,
    vx = 0,
    vy = 0,
    lean = 0,
    last = 0,
    running = 0,
    held = null,
    turn = 0,
    clock = 0;
  const phone = () => w < 760,
    /** A point of the kite, on the page. */
    corner = (a, b) => {
      const c = Math.cos(lean),
        s = Math.sin(lean);
      return [x + (a * c - b * s) * k, y + (a * s + b * c) * k];
    },
    where = () =>
      phone()
        ? [w * (0.46 + 0.07 * Math.sin(clock * 0.33)), h * 0.22 + h * 0.012 * Math.sin(clock * 0.61 + 1)]
        : [w * (0.735 + 0.05 * Math.sin(clock * 0.33)), h * 0.36 + h * 0.035 * Math.sin(clock * 0.61 + 1)];

  function follow(R, from, dt, wind, weight) {
    const p = R.p;
    for (let i = 1; i < R.n; i++) {
      const q = p[i],
        dx = (q[0] - q[2]) * 0.975,
        dy = (q[1] - q[3]) * 0.975;
      q[2] = q[0];
      q[3] = q[1];
      q[0] += dx + (wind + Math.sin(clock * 1.7 + i * 0.55) * 130) * dt * dt;
      q[1] += dy + (weight + Math.sin(clock * 2.3 + i * 0.8) * 90) * dt * dt;
    }
    [p[0][0], p[0][1]] = from;
    /* on a phone the tail ends above the title */
    const short = R === T ? Math.min(0.84, Math.max(0.36, (h * 0.61 - 230 - 170 * k) / (315 * k))) : 0.84,
      j = R.j * k * (phone() ? short : 1);
    for (let u = 0; u < 5; u++)
      for (let i = 1; i < R.n; i++) {
        const m = p[i - 1],
          q = p[i],
          dx = q[0] - m[0],
          dy = q[1] - m[1],
          d = Math.hypot(dx, dy) || 1,
          f = (d - j) / d;
        if (i === 1) {
          q[0] -= dx * f;
          q[1] -= dy * f;
        } else {
          m[0] += dx * f * 0.5;
          m[1] += dy * f * 0.5;
          q[0] -= dx * f * 0.5;
          q[1] -= dy * f * 0.5;
        }
      }
  }
  const line = (p) => {
    let d = `M${p[0][0].toFixed(1)} ${p[0][1].toFixed(1)}`;
    for (let i = 1; i < p.length - 1; i++)
      d += `Q${p[i][0].toFixed(1)} ${p[i][1].toFixed(1)} ${((p[i][0] + p[i + 1][0]) / 2).toFixed(1)} ${((p[i][1] + p[i + 1][1]) / 2).toFixed(1)}`;
    return d;
  };
  function draw() {
    kite.setAttribute(
      "transform",
      `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(lean * 57.2958 + turn).toFixed(2)}) scale(${k.toFixed(3)})`,
    );
    tail.setAttribute("d", line(T.p));
    tail.setAttribute("stroke-width", (5.5 * k).toFixed(1));
    thread.setAttribute("d", line(B.p));
    bows.forEach(([i, g]) => {
      const a = T.p[i],
        b = T.p[i - 1];
      g.setAttribute(
        "transform",
        `translate(${a[0].toFixed(1)} ${a[1].toFixed(1)}) rotate(${(Math.atan2(a[1] - b[1], a[0] - b[0]) * 57.2958 - 90).toFixed(1)}) scale(${k.toFixed(3)})`,
      );
    });
  }
  function step(dt) {
    clock += dt;
    const to = held ? held.to : where(),
      pull = held ? 90 : 7,
      brake = held ? 15 : 3.4;
    vx += ((to[0] - x) * pull - vx * brake) * dt;
    vy += ((to[1] - y) * pull - vy * brake) * dt;
    x += vx * dt;
    y += vy * dt;
    const wish = 0.15 * Math.sin(clock * 0.43) - 0.17 + Math.max(-0.6, Math.min(0.6, vx / 900));
    lean += (wish - lean) * Math.min(1, dt * 4);
    if (turn) {
      turn += dt * 330;
      if (turn >= 360) turn = 0;
    }
    const wind = 190 - vx * 0.5;
    follow(T, corner(0, 170), dt, wind, 420);
    follow(B, corner(0, -40), dt, wind * 0.8, 330);
  }
  function go(t) {
    running = 0;
    if (D.hidden) return;
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    step(dt);
    draw();
    running = W.requestAnimationFrame(go);
  }
  const wake = () => {
    if (running || TENANG) return;
    last = performance.now();
    running = W.requestAnimationFrame(go);
  };
  function measure() {
    const { width, height } = sky.getBoundingClientRect();
    if (!width || !height || (width === w && height === h)) return;
    const first = !w;
    w = width;
    h = height;
    k = Math.min(1, Math.max(0.46, Math.min(h * (phone() ? 0.25 : 0.44), w * 0.62) / 330));
    if (first || TENANG) {
      [x, y] = where();
      [T, B].forEach((R, i) => {
        const a = corner(0, i ? -40 : 170);
        R.p.forEach((q, n) => {
          q[0] = q[2] = a[0] - n * 5;
          q[1] = q[3] = a[1] + n * R.j * k * 0.9;
        });
      });
      for (let i = 0; i < 150; i++) step(0.016);
    }
    draw();
  }

  /* ---------- pulled and let go ---------- */
  const at = (e) => {
    const r = sky.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  W.on(kite, "pointerdown", (e) => {
    if (TENANG || e.button) return;
    e.preventDefault();
    const p = at(e);
    held = { id: e.pointerId, d: [x - p[0], y - p[1]], to: [x, y], far: 0, p };
    kite.classList.add("pegang");
    try {
      kite.setPointerCapture(e.pointerId);
    } catch {
      /* the finger has gone already */
    }
  });
  W.on(kite, "pointermove", (e) => {
    if (!held || e.pointerId !== held.id) return;
    const p = at(e);
    held.far = Math.max(held.far, Math.hypot(p[0] - held.p[0], p[1] - held.p[1]));
    held.to = [Math.max(0, Math.min(w, p[0] + held.d[0])), Math.max(0, Math.min(h, p[1] + held.d[1]))];
  });
  const release = (e) => {
    if (!held || e.pointerId !== held.id) return;
    if (held.far < 6 && !turn) turn = 0.01;
    held = null;
    kite.classList.remove("pegang");
  };
  W.on(kite, "pointerup", release);
  W.on(kite, "pointercancel", release);
  W.on(D, "visibilitychange", wake);
  S.saatUkur(measure);
  measure();
  wake();
}
