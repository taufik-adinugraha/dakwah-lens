/* The foot of the page on a phone: a winding road of light; scrolling walks along it.
   One curve in space (x by z) is worked out once; the road, its branches, the drawings and the mosque are all projected
   from the same eye: r = D0 / distance, X = middle + x·r, Y = horizon + K·r. One unit of z = one drawing. Drawing j stands
   at z = j and is nearest when c = j. Event on document: "kaki:langkah" {j, nama, href, arah, tiba}.
   Without this script (or with reduced motion) the same links stand as a plain list, see styles/kaki_jalan.css. */
export function kaki_jalan(W) {
  const D = document,
    akar = D.documentElement,
    kaki = D.querySelector(".kaki-lapang"),
    nav = kaki && kaki.querySelector(".jalan");
  if (!nav) return;
  const jepit = (v, a, b) => (v < a ? a : v > b ? b : v),
    halus = (a, b, v) => {
      v = jepit((v - a) / (b - a), 0, 1);
      return v * v * (3 - 2 * v);
    },
    baca = "baca" in akar.dataset;
  const tapak = kaki.querySelector(".tapak"),
    kv = kaki.querySelector(".kj canvas"),
    g = kv.getContext("2d"),
    rumah = kaki.querySelector(".rumah"),
    jauh = rumah.querySelector(".jauh"),
    dekat = rumah.querySelector(".dekat"),
    tutup = kaki.querySelector(".penutup");
  const D0 = 1.25,
    AKHIR = 7.9,
    RE = 0.4,
    ZM = AKHIR - D0 + D0 / RE,
    Z0 = -2,
    DZ = 0.01,
    N = Math.round((ZM - Z0) / DZ) + 1;
  const T = [...nav.querySelectorAll("a")]
    .map((a) => {
      const s = a.querySelector(".ih"),
        j = +s.dataset.j;
      return {
        a,
        s,
        j,
        i: a.querySelector("i"),
        n: a.querySelector("span"),
        sisi: j % 2 ? 1 : -1,
        l: +s.dataset.l,
        r: +s.dataset.r,
        op: -1,
      };
    })
    .sort((p, q) => p.j - q.j);
  let hidup = false,
    tampak = false,
    G = null,
    c = -0.88,
    cT = -0.88,
    jalan = false,
    tL = 0,
    kini = null,
    denyut = -1,
    jam = 0,
    warna = [];
  const X = new Float32Array(N),
    H = new Float32Array(N),
    BINTIK = [];

  const ufuk = () => Math.round(nav.clientHeight * 0.29);
  /* ---------- sizes, and the curve in space ---------- */
  function ukur() {
    if (!hidup) return;
    const w = nav.clientWidth,
      h = nav.clientHeight,
      hl = tapak.clientHeight;
    if (!w || !h) return;
    const q = jepit(Math.min(w / 390, h / 720), 0.92, 1.12),
      hor = ufuk(),
      K = h * 0.785 - hor,
      lm = Math.min(w * 0.84, 380),
      hw = w * 0.082,
      A = w * 0.15,
      B = w * 0.295,
      pintu = (62 * lm) / 236 / RE;
    G = {
      w,
      h,
      hl,
      q,
      hor,
      K,
      lm,
      P: kaki.offsetHeight - hl,
      y0: 0,
      E: 300,
      jarak: jepit((h - 610) * 0.36, 22, 84),
    };
    atas();
    for (let i = 0; i < N; i++) {
      const z = Z0 + i * DZ;
      X[i] = A * Math.cos(Math.PI * z) * (1 - halus(7.2, 9, z)) + w * 0.02 * Math.sin(z * 1.9 + 1);
      H[i] = hw + (pintu - hw) * Math.pow(halus(ZM - 1.7, ZM + 0.15, z), 1.6);
    }
    /* from the edge of the road, touching its direction, to the corner of the drawing: the drawing's own line goes on from there */
    for (const t of T) {
      const s = t.sisi,
        za = t.j - 0.36,
        x = B * s,
        tepi = (z) => {
          const i = Math.round((z - Z0) / DZ);
          return X[i] + s * H[i];
        },
        a = tepi(za),
        m = (tepi(za + 0.02) - tepi(za - 0.02)) / 0.04,
        u = x + (s < 0 ? t.r : t.l) * q,
        L = [
          [a, za],
          [a + m * 0.2, za + 0.2],
          [u - s * 62, t.j],
          [u, t.j],
        ];
      t.x = x;
      t.luar = x + (s < 0 ? t.l : t.r) * q;
      t.cb = [];
      for (let k = 0; k <= 18; k++) {
        const v = k / 18,
          e = 1 - v,
          b = [e * e * e, 3 * e * e * v, 3 * e * v * v, v * v * v];
        t.cb.push([0, 1].map((o) => L.reduce((n, p, i) => n + p[o] * b[i], 0)));
      }
    }
    /* small lights on the ground, so walking is felt */
    BINTIK.length = 0;
    for (let i = 0; i < 46; i++) {
      const a = Math.sin(i * 127.1 + 3) * 43758.5,
        b = Math.sin(i * 311.7 + 9) * 24634.6,
        z = -0.6 + ((i + a - Math.floor(a)) / 46) * 9.4,
        k = Math.round((z - Z0) / DZ),
        s = i % 2 ? 1 : -1;
      BINTIK.push([X[k] + s * (H[k] + w * 0.06 + (b - Math.floor(b)) * w * 0.62), z]);
    }
    const k = Math.min(2, window.devicePixelRatio || 1),
      ch = hl - hor;
    if (kv.width !== Math.round(w * k) || kv.height !== Math.round(ch * k)) {
      kv.width = Math.round(w * k);
      kv.height = Math.round(ch * k);
    }
    G.k = k;
    G.ch = ch;
    kaki.style.setProperty("--ufuk", hor + "px");
    kaki.style.setProperty("--q", q.toFixed(3));
    kaki.style.setProperty("--teks", Math.round(hor + K * RE + G.jarak) + "px");
    rumah.style.width = lm + "px";
    rumah.style.height = (lm * 164) / 236 + "px";
    cat();
    for (const t of T) t.lb = t.n.offsetWidth;
    minta();
  }
  const atas = () => {
    if (G) G.y0 = kaki.getBoundingClientRect().top + window.scrollY;
  };
  const rgb = (s) => {
    const m = s.trim();
    if (m[0] === "#") {
      const h = m.length < 5 ? m.replace(/[^#]/g, "$&$&") : m;
      return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    }
    return m
      .match(/[\d.]+/g)
      .slice(0, 3)
      .map(Number);
  };
  function cat() {
    const s = getComputedStyle(kaki);
    warna = ["--w1", "--w3", "--w2"].map((n) => rgb(s.getPropertyValue(n)));
  }
  /* along the road the light changes from the first colour to the third, then to the colour of the mosque */
  const nada = (z, a) => {
    const u = jepit(z / 7, 0, 1),
      v = halus(7.4, ZM - 0.3, z),
      p = warna;
    return `rgba(${[0, 1, 2].map((i) => Math.round((p[0][i] + (p[1][i] - p[0][i]) * u) * (1 - v) + p[2][i] * v)).join()},${a})`;
  };

  /* ---------- painting ---------- */
  function pita(P, lebar) {
    /* a line whose thickness goes with its distance */
    const n = P.length;
    if (n < 2) return;
    const a = [],
      b = [];
    for (let i = 0; i < n; i++) {
      const p = P[i ? i - 1 : 0],
        q = P[i < n - 1 ? i + 1 : n - 1],
        dx = q[0] - p[0],
        dy = q[1] - p[1],
        l = Math.hypot(dx, dy) || 1,
        t = lebar(P[i][2], i / (n - 1)) / 2;
      a.push([P[i][0] - (dy / l) * t, P[i][1] + (dx / l) * t]);
      b.push([P[i][0] + (dy / l) * t, P[i][1] - (dx / l) * t]);
    }
    g.beginPath();
    a.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    for (let i = n - 1; i >= 0; i--) g.lineTo(b[i][0], b[i][1]);
    g.fill();
  }
  const cahaya = (P, k, f, s, ujung) => {
    const e = (r) =>
      Math.pow(r, 0.72) *
      (s ? Math.sqrt(Math.max(0, Math.sin(Math.PI * jepit((r - s[0]) / (s[1] - s[0]), 0, 1)))) : 1);
    for (const [t, a] of [
      [19, 0.045],
      [11, 0.075],
      [5.4, 0.2],
      [2.3, 1],
    ]) {
      g.globalAlpha = a * k;
      pita(P, (r, v) =>
        Math.max(
          s || t > 3 ? 0 : 0.9,
          t * (f || 1) * e(r) * (ujung && t > 3 ? Math.sqrt(halus(0, 0.3, v) * halus(1, 0.72, v)) : 1),
        ),
      );
    }
    g.globalAlpha = 1;
  };
  function lukis() {
    const { w, K, k, ch } = G,
      zc = c - D0,
      m = w / 2,
      r = (z) => D0 / (z - zc),
      sampai = halus(7.12, 7.62, c),
      rm = r(ZM);
    const L = [],
      R = [];
    let i = Math.max(0, Math.ceil((zc + D0 / ((ch + 60) / K) - Z0) / DZ)); /* start just below the screen */
    while (i < N) {
      const q = r(Z0 + i * DZ),
        y = K * q;
      L.push([m + (X[i] - H[i]) * q, y, q]);
      R.push([m + (X[i] + H[i]) * q, y, q]);
      if (i === N - 1) break;
      i = Math.min(N - 1, i + jepit(Math.floor((4 * D0) / (y * q * DZ)), 1, 5));
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, w, ch);
    const y1 = K * rm,
      gr = (a) => {
        const s = g.createLinearGradient(0, y1, 0, ch);
        for (let j = 0; j <= 8; j++) {
          const y = y1 + ((ch - y1) * j) / 8;
          s.addColorStop(j / 8, nada(zc + (D0 * K) / y, a(y / ch)));
        }
        return s;
      };
    /* the surface of the road: thin, brighter far away */
    g.fillStyle = gr((v) => 0.34 - 0.24 * v);
    g.beginPath();
    L.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.fill();
    g.fillStyle = "#fff";
    g.globalAlpha = 0.022;
    const M = L.map((p, i) => [(p[0] + R[i][0]) / 2, p[1], p[2]]);
    for (const b of [0.1, 0.07, 0.04]) pita(M, (q) => w * b * q); /* a wet shine in the middle */
    g.fillStyle = nada(9, 1);
    for (const [x, z] of BINTIK) {
      const q = r(z);
      if (z - zc < 0.5 || q < 0.16) continue;
      const X = m + x * q,
        Y = K * q;
      if (X < -4 || X > w + 4 || Y > ch) continue;
      g.globalAlpha = 0.42 * halus(0.16, 0.34, q);
      g.beginPath();
      g.arc(X, Y, Math.min(2.4, 1.5 * q), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    /* a branch to every drawing */
    for (const t of T) {
      if (t.ket < 0.02) continue;
      const P = t.cb
        .filter((p) => p[1] - zc > 0.3)
        .map(([x, z]) => {
          const q = r(z);
          return [m + x * q, K * q, q];
        });
      g.fillStyle = nada(t.j, 1);
      cahaya(P, t.ket, 1, 0, 1);
      const q = r(t.j),
        x0 = m + t.luar * q,
        y = K * q,
        x1 = x0 + t.sisi * 70 * q,
        s = g.createLinearGradient(x0, 0, x1, 0);
      s.addColorStop(0, nada(t.j, 0.9));
      s.addColorStop(1, nada(t.j, 0));
      g.fillStyle = s;
      g.globalAlpha = t.ket;
      g.fillRect(Math.min(x0, x1), y - 1.1 * q, Math.abs(x1 - x0), Math.max(0.9, 2.3 * q));
      g.globalAlpha = 1;
    }
    g.fillStyle = gr(() => 1);
    cahaya(L, 1);
    cahaya(R, 1);
    /* a pulse: a gleam runs along both edges of the road, from near to the mosque */
    if (denyut >= 0) {
      const u = denyut,
        a = Math.pow(1.5, 1 - u) * Math.pow(rm, u),
        dr = [a * 0.74, a * 1.3],
        pot = (P) => P.filter((p) => p[2] < dr[1] && p[2] > dr[0]),
        k1 = halus(0, 0.08, u);
      g.fillStyle = "#fff";
      for (const P of [L, R]) {
        cahaya(pot(P), k1, 1.7, dr);
      }
      const Y = K * a,
        j = L.find((p) => p[2] <= a),
        o = R.find((p) => p[2] <= a);
      if (j) {
        const x = (j[0] + o[0]) / 2,
          l = Math.max(26, (o[0] - j[0]) * 1.5),
          s = g.createRadialGradient(0, 0, 0, 0, 0, l);
        s.addColorStop(0, `rgba(${warna[2]},.36)`);
        s.addColorStop(1, `rgba(${warna[2]},0)`);
        g.save();
        g.translate(x, Y);
        g.scale(1, 0.42);
        g.globalAlpha = k1;
        g.fillStyle = s;
        g.fillRect(-l, -l, l * 2, l * 2);
        g.restore();
      }
    }
    /* at the end the road dissolves before its text */
    if (sampai > 0) {
      const y = K * RE + 4,
        s = g.createLinearGradient(0, y, 0, y + G.jarak + 8);
      s.addColorStop(0, "rgba(0,0,0,0)");
      s.addColorStop(1, `rgba(0,0,0,${sampai})`);
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = s;
      g.fillRect(0, y, w, ch - y);
      g.globalCompositeOperation = "source-over";
    }
  }
  function letak() {
    const { w, hor, K, lm } = G,
      zc = c - D0,
      m = w / 2;
    for (const t of T) {
      const d = t.j - zc,
        r = d > 0.5 ? D0 / d : 9,
        /* gone before the edge of the screen would cut it */
        ada = halus(0.25, 0.4, r) * (1 - halus(1.05, 1.24, r)),
        gb = ada * (0.58 + 0.42 * halus(0.28, 0.85, r)),
        ket = +gb.toFixed(3);
      t.ket = ket;
      if (ket !== t.op) {
        t.op = ket;
        t.a.style.opacity = ket ? 1 : 0;
        t.s.style.opacity = ket;
        t.a.classList.toggle("ada", ket > 0.16);
      }
      if (!ket) {
        if (!t.jauh) {
          t.jauh = 1;
          t.a.style.transform = `translate(${m}px,${Math.round(hor + K * (d > D0 ? 0.3 : 1))}px)`;
        }
        continue;
      }
      t.jauh = 0;
      /* a name never touches the road: a long one moves outward */
      const e = 0.5 + 0.5 * r,
        s = t.sisi,
        x = m + t.x * r,
        y = K * r,
        b = (t.lb * e) / 2,
        tepi = (Y) => {
          const z = zc + (D0 * K) / Y,
            i = jepit(Math.round((z - Z0) / DZ), 0, N - 1);
          return m + ((X[i] + s * H[i]) * Y) / K;
        },
        u = [8, 18, 30].map((v) => tepi(y + v * e)),
        bt = (s < 0 ? Math.min(...u) : Math.max(...u)) + s * (10 + 22 * r);
      let nx = s < 0 ? Math.min(x, bt - b) : Math.max(x, bt + b);
      nx = jepit(nx, b + 4, w - b - 4) - x;
      t.a.style.transform = `translate(${(m + t.x * r).toFixed(2)}px,${(hor + K * r).toFixed(2)}px)`;
      t.s.style.transform = `scale(${r.toFixed(4)})`;
      t.i.style.transform = `scale(${Math.max(r, 0.42).toFixed(4)})`;
      t.i.style.opacity = (0.1 + 0.26 * halus(0.6, 1, r)).toFixed(3) * ada;
      t.n.style.transform = `translate(${nx.toFixed(1)}px,${(5 + 9 * r).toFixed(1)}px) scale(${e.toFixed(4)}) translateX(-50%)`;
      t.n.style.opacity = (halus(0.325, 0.375, r) * (1 - halus(1.05, 1.24, r))).toFixed(3);
    }
    const r = D0 / (ZM - zc),
      s = r / RE,
      dk = halus(0.3, 0.8, s);
    rumah.style.transform = `translate(${(m - lm / 2).toFixed(2)}px,${(hor + K * r - (lm * 164) / 236).toFixed(2)}px) scale(${s.toFixed(4)})`;
    jauh.style.opacity = ((1 - dk) * 0.85).toFixed(3);
    dekat.style.opacity = (0.35 + 0.65 * dk).toFixed(3);
    const p = halus(7.58, 7.87, c);
    if (p !== G.p) {
      G.p = p;
      tutup.style.opacity = p;
      tutup.style.visibility = p > 0.02 ? "visible" : "hidden";
    }
  }

  /* ---------- scrolling becomes walking ---------- */
  /* at each drawing the step slows a little; the page itself scrolls as always */
  const langkah = (t) => {
    const s = AKHIR / G.P,
      w = t < 0 ? (t < -G.E ? (-G.E * s) / 2 : t * s + (t * t * s) / (2 * G.E)) : Math.min(AKHIR, t * s);
    return w - (0.45 * Math.sin(2 * Math.PI * w)) / (2 * Math.PI);
  };
  function bingkai(t) {
    jalan = false;
    if (!hidup || !tampak || !G) return;
    const dt = Math.min(0.05, (t - tL) / 1000 || 0.016);
    tL = t;
    cT = langkah(window.scrollY - G.y0);
    const b = cT - c;
    c = baca || Math.abs(b) < 0.0008 || Math.abs(b) > 3 ? cT : c + b * (1 - Math.exp(-dt * 15));
    if (denyut >= 0) {
      denyut += dt / 2.3;
      if (denyut >= 1) {
        denyut = -1;
        kilau();
      }
    }
    letak();
    lukis();
    const n = c > 7.45 ? 8 : jepit(Math.round(c), 0, 7);
    if (n !== kini) {
      const a = kini == null ? 0 : Math.sign(n - kini);
      kini = n;
      const q = T[n];
      if (a)
        D.dispatchEvent(
          new CustomEvent("kaki:langkah", {
            detail: { j: n, nama: q ? q.n.textContent : "", href: q ? q.a.href : "", arah: a, tiba: n === 8 },
          }),
        );
    }
    if (c !== cT || denyut >= 0) minta();
  }
  function minta() {
    if (!jalan && hidup && tampak) {
      jalan = true;
      W.requestAnimationFrame(bingkai);
    }
  }
  const kilau = () =>
    rumah.animate([{ opacity: 0.3 }, { opacity: 1, offset: 0.22 }, { opacity: 0.3 }], {
      duration: 1500,
      easing: "ease-out",
      pseudoElement: "::before",
    });
  const berdenyut = () => {
    clearTimeout(jam);
    if (!hidup || !tampak || baca || D.hidden) return;
    jam = W.setTimeout(() => {
      if (denyut < 0) {
        denyut = 0;
        tL = performance.now();
        minta();
      }
      berdenyut();
    }, 6200);
  };

  /* a link that gets the focus from the keyboard is brought to the front */
  W.on(nav, "focusin", (e) => {
    const t = T.find((q) => q.a === e.target);
    if (!hidup || !G || !t || !t.a.matches(":focus-visible")) return;
    atas();
    window.scrollTo({ top: G.y0 + Math.max(1, (t.j / AKHIR) * G.P), behavior: "auto" });
  });

  /* the sky's own horizon (hills, palms, clouds, sun) stands at the end of the road while the foot is on the screen */
  /* situs.js asks where the foot of the page is, to put its horizon there and to choose the colour of the text above it: the answer is the horizon of this road. While the road is walked, the sky is held there */
  if (W.Situs) {
    const po = W.Situs.posisi;
    W.Situs.posisi = (e) => {
      const p = po(e);
      if (hidup && e === kaki) p.y += ufuk();
      return p;
    };
  }
  function langit() {
    const S = W.Situs;
    let yA = -1;
    if (!S) return;
    S.atur((o) => {
      const L = o.lapang;
      if (!hidup || !G || !L || L.hor > S.H * 3 || S.darat) return;
      /* S.darat: the ground already belongs to the foot itself (lapang.js, mendarat) */
      const hB = G.y0 - S.y,
        k = hB > 0 ? 1 - halus(S.H * 0.55, S.H, hB) : 1,
        tn = L.hor,
        d = ((hB > 0 ? hB : Math.min(0, hB + G.P)) + G.hor - tn) * k;
      if (Math.abs(d) < 0.5) return;
      L.hor += d;
      L.tanah += d;
      if (L.darat) L.darat.y += d;
      if (L.mt && Math.abs(L.mt[1] - tn) < S.H * 0.6) L.mt = [L.mt[0], L.mt[1] + d];
      for (const a of L.awan) if (a.kabut) a.y += d;
      /* the site's header follows the sky after it was moved */
      if (o.langit && yA !== S.y) {
        yA = S.y;
        akar.style.setProperty(
          "--l-atas",
          `rgb(${W.Lapang.warnaDi(o.langit, 0.5, Math.max(0, ((L.hor - 40) / S.H) * L.rapat)).map((v) => Math.round(v * 255))})`,
        );
      }
    });
    S.saatUkur(ukur);
  }

  /* ---------- on and off ---------- */
  const hp = matchMedia("(max-width:759px)"),
    tenang = matchMedia("(prefers-reduced-motion:reduce)");
  function atur() {
    const mau = hp.matches && !tenang.matches;
    if (mau === hidup) {
      ukur();
      return;
    }
    hidup = mau;
    kaki.classList.toggle("berjalan", mau);
    T.forEach((t) => {
      if (mau) t.a.style.setProperty("--j", t.j);
      else t.a.style.removeProperty("--j");
      t.a.style.zIndex = mau ? 9 - t.j : "";
    });
    if (mau) {
      ukur();
      if (G) c = cT = langkah(window.scrollY - G.y0); /* on paper the foot isn't drawn and has no size */
    } else
      for (const t of T) {
        [t.a, t.s, t.i, t.n].forEach((e) => {
          e.style.transform = e.style.opacity = "";
        });
        t.op = -1;
        t.jauh = 0;
        t.a.classList.remove("ada");
      }
    if (!mau) {
      rumah.removeAttribute("style");
      tutup.removeAttribute("style");
      G = null;
    }
    W.Situs && W.Situs.ukur();
  }
  W.on(hp, "change", atur);
  W.on(tenang, "change", atur);
  W.on(window, "scroll", minta, { passive: true });
  W.on(window, "resize", ukur);
  W.on(document, "cahaya", () => {
    cat();
    minta();
  });
  new W.IntersectionObserver((e) => {
    tampak = e.at(-1).isIntersecting;
    nav.classList.toggle("lihat-kaki", tampak);
    if (tampak) {
      atas();
      tL = performance.now();
      minta();
    }
    berdenyut();
  }).observe(kaki);
  W.on(document, "visibilitychange", berdenyut);
  W.KakiJalan = {
    get c() {
      return c;
    },
    get G() {
      return G;
    },
    T,
    denyut() {
      denyut = 0;
      minta();
    },
    ke: (j) => window.scrollTo(0, G.y0 + (j / AKHIR) * G.P),
  };
  atur();
  W.setTimeout(langit, 0);
}
