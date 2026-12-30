/* Transparansi: every ribbon is as wide as its rupiah (one scale for in and out), every spark of light is Rp 100.000.
   `W.data` holds the months (books.ts) and the sentences; the same numbers stand in the table on the scroll. */
import { track } from "@/lib/track";
import { b_bersama } from "@/sky/engine/b_bersama";
import { bagian } from "@/sky/engine/bagian";
import { ikon } from "@/sky/engine/ikon";

export function start(W) {
  ikon(W);
  bagian(W);
  b_bersama(W);
  W.Ruang.pasang({ rapat: [2.4, 2.4], awan: 0, bulanRendah: true });
  if (W.data) aliran(W, W.data);
  const { $ } = W.Situs,
    b = $("#bagikan");
  W.on(b, "click", async () => {
    const url = b.dataset.url;
    if (navigator.share) {
      try {
        await navigator.share({ title: "Dakwah-Lens", url });
        track("share", "device");
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    await W.B.salin(url, b);
    track("copy", "link");
  });
}

/* the stream of money and its line of months */
function aliran(W, { months, words }) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    B = W.Bagian,
    D = document;
  const rb = (n) => (n < 0 ? "−" : "") + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+$)/g, "."),
    rp = (n) => "Rp\u00a0" + rb(n),
    isi = (kata, v) => kata.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  /* n: name, bl: name without the year, p: short name, m: in, k: out, d: the sentence of its donations, a: how far it has grown.
     It opens standing still at the last month, with the sums as they are; the months only pass when somebody asks for it. */
  const M = months.map((b) => ({
      n: b.name,
      bl: b.month,
      p: b.short,
      m: b.in,
      k: b.out,
      d: b.donations,
      a: 1,
    })),
    N = M.length;
  const al = $("#aliran"),
    sv = $("#sungai"),
    cv = $("#butir"),
    c = cv.getContext("2d"),
    nm = $("#n-masuk"),
    nk = $("#n-keluar"),
    ns = $("#n-saldo"),
    nt0 = ns.closest(".saldo"),
    ks = $("#k-saldo"),
    ur = $("#uraian"),
    rg = $("#bulan"),
    wk = $("#waktu");
  let kini = N - 1,
    G = null,
    sorot = null,
    /* the clock that lets the months pass */
    jd = 0;

  /* ---------- the drawing ---------- */
  const gb = {
      batang: B.el("path", { class: "batang-u k-masuk" }, sv),
      kurang: B.el("path", { class: "kurang" }, sv),
    },
    pita = [];
  M.forEach((b, i) =>
    ["m", "k"].forEach((j) => {
      if (b[j])
        pita.push({
          i,
          j,
          v: b[j],
          e: B.el("path", { class: "pita " + (j === "m" ? "masuk" : "keluar") }, sv),
          l: B.el("path", { class: "licin" }, sv),
          t: B.el("text", { class: "nm-b" }, sv),
        });
    }),
  );
  const butir = [];
  pita.forEach((p, q) => {
    const n = Math.round(p.v / 1e5);
    for (let i = 0; i < n; i++)
      butir.push({
        p,
        u: (i * 0.618 + q * 0.137) % 1,
        l: 0.1 + 0.8 * ((i * 0.7548 + q * 0.31) % 1),
        s: 0.85 + ((i * 0.377) % 1) * 0.4,
      });
  });
  const P = (a, l) => (G.tegak ? [l, a] : [a, l]),
    f = (v) => v.toFixed(1),
    tk = (a, l) => P(a, l).map(f).join(" ");
  const tepi = (a0, l0, a1, l1) => `C${tk((a0 + a1) / 2, l0)} ${tk((a0 + a1) / 2, l1)} ${tk(a1, l1)}`;
  const bidang = (a0, x0, y0, a1, x1, y1) =>
    `M${tk(a0, x0)}${tepi(a0, x0, a1, x1)}L${tk(a1, y1)}${tepi(a1, y1, a0, y0)}Z`;
  function ukur() {
    const w = al.clientWidth,
      h = al.clientHeight,
      tegak = S.W < 760,
      pj = tegak ? h : w,
      lb = tegak ? w : h - 50,
      ruang = 5,
      sisi = { m: pita.filter((p) => p.j === "m"), k: pita.filter((p) => p.j === "k") },
      /* a name always has room beside its ribbon, unless there are very many months */
      terbanyak = Math.max(sisi.m.length, sisi.k.length, 1),
      min = Math.min(tegak ? 27 : 19, (lb + ruang) / terbanyak - ruang - 0.5),
      terbesar = Math.max(1, ...Object.values(sisi).map((a) => a.reduce((x, p) => x + p.v, 0)));
    const muat = (s) =>
      Math.max(
        ...Object.values(sisi).map((a) => a.reduce((x, p) => x + Math.max(min, p.v * s) + ruang, -ruang)),
      ) <= lb;
    let lo = 0,
      hi = lb / terbesar;
    for (let k = 0; k < 30; k++) {
      const q = (lo + hi) / 2;
      muat(q) ? (lo = q) : (hi = q);
    }
    G = {
      w,
      h,
      tegak,
      s: lo,
      a0: tegak ? 50 : 118,
      a1: pj * (tegak ? 0.37 : 0.385),
      b0: pj * (tegak ? 0.63 : 0.615),
      b1: pj - (tegak ? 50 : 118),
      tengah: tegak ? lb / 2 : 50 + lb / 2,
    };
    for (const a of Object.values(sisi)) {
      const j = a.reduce((x, p) => x + Math.max(min, p.v * lo) + ruang, -ruang);
      let y = G.tengah - j / 2;
      for (const p of a) {
        const q = Math.max(min, p.v * lo);
        p.x = y + q / 2;
        y += q + ruang;
      }
    }
    const d = Math.min(2, devicePixelRatio || 1);
    cv.width = w * d;
    cv.height = h * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    wk.style.setProperty("--lp", wk.clientWidth / N + "px");
    gambar();
  }
  function gambar() {
    if (!G) return;
    const jm = M.reduce((x, b) => x + b.m * b.a, 0),
      jk = M.reduce((x, b) => x + b.k * b.a, 0),
      hm = jm * G.s,
      hk = jk * G.s,
      ta = G.tengah - hm / 2,
      tb = G.tengah - Math.max(hm, hk) / 2;
    let ya = ta,
      yb = tb;
    for (const p of pita) {
      const t = p.v * G.s * M[p.i].a,
        m = p.j === "m",
        q0 = p.x - t / 2,
        r0 = m ? ya : yb;
      p.g = m ? [G.a0, q0, G.a1, r0, t] : [G.b0, r0, G.b1, q0, t];
      const [a0, x0, a1, x1] = p.g;
      p.e.setAttribute("d", t < 0.3 ? "" : bidang(a0, x0, x0 + t, a1, x1, x1 + t));
      p.l.setAttribute("d", t < 6 ? "" : `M${tk(a0, x0 + 1)}${tepi(a0, x0 + 1, a1, x1 + 1)}`);
      if (m) ya += t;
      else yb += t;
      const te = p.t,
        aktif = p.i === kini || p === sorot,
        [x, y] = P(m ? G.a0 - 12 : G.b1 + 12, p.x);
      te.setAttribute("x", f(x));
      te.setAttribute("y", f(y));
      te.setAttribute("text-anchor", G.tegak ? "middle" : m ? "end" : "start");
      const isi = G.tegak || !aktif ? M[p.i].p : m ? rb(p.v) + "  " + M[p.i].p : M[p.i].p + "  " + rb(p.v);
      if (te.textContent !== isi) te.textContent = isi;
      te.setAttribute("class", "nm-b" + (aktif ? " kini" : p.i > kini ? " nanti" : ""));
      p.e.classList.toggle("kini", aktif);
    }
    gb.batang.setAttribute("d", hm < 0.3 ? "" : bidang(G.a1, ta, ta + hm, G.b0, tb, tb + hm));
    const kr = hk - hm,
      tg = (G.a1 + G.b0) / 2;
    gb.kurang.setAttribute(
      "d",
      kr < 2
        ? ""
        : `M${tk(G.b0, tb + hm + 1)}${tepi(G.b0, tb + hm + 1, tg, tb + hm + kr / 2)}${tepi(tg, tb + hm + kr / 2, G.b0, tb + hk - 1)}`,
    );
    nm.textContent = "Rp " + rb(jm);
    nk.textContent = "Rp " + rb(jk);
    ns.textContent = (jm - jk < -0.5 ? "−" : "") + "Rp\u00a0" + rb(Math.abs(jm - jk));
    const tb0 = Math.max(hm, hk),
      u = Math.max(0, Math.min(1, (tb0 - 80) / 60));
    nt0.style.setProperty(
      "--naik",
      G.tegak ? "0px" : (-(tb0 / 2 + 52) * (1 - u * u * (3 - 2 * u))).toFixed(1) + "px",
    );
  }
  function hujan(t) {
    c.clearRect(0, 0, G.w, G.h);
    c.fillStyle = "#fff";
    for (const b of butir) {
      const g = b.p.g;
      if (!g || g[4] < 4 || M[b.p.i].a < 0.5) continue;
      const u = TENANG ? b.u : (b.u + t * 0.085 * b.s) % 1,
        e = u * u * (3 - 2 * u),
        a = g[0] + (g[2] - g[0]) * (1.5 * u * (1 - u) * (1 - u) + 1.5 * u * u * (1 - u) + u * u * u),
        l = g[1] + (g[3] - g[1]) * e + g[4] * b.l,
        [x, y] = P(a, l);
      c.globalAlpha = 0.92 * Math.min(1, u * 9, (1 - u) * 9);
      c.beginPath();
      c.arc(x, y, 1.55 * b.s, 0, 6.3);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /* ---------- the months ---------- */
  const kol = $$("li", wk);
  W.Ruang.tinta($$("li span", wk).concat(ur));
  function tulis() {
    const b = M[Math.max(0, kini)];
    kol.forEach((l, i) => {
      l.classList.toggle("kini", i === kini);
      l.classList.toggle("nanti", i > kini);
    });
    wk.style.setProperty("--k", Math.max(0, kini));
    ks.textContent = kini < 0 ? words.balance : isi(words.balance_until, { month: b.bl });
    const t = sorot ? M[sorot.i] : b;
    ur.setAttribute("aria-live", jd ? "off" : "polite");
    ur.textContent =
      sorot && sorot.j === "m" ? t.d : isi(words.month_line, { month: t.n, in: rp(t.m), out: rp(t.k) });
    const s = M.slice(0, kini + 1).reduce((x, q) => x + q.m - q.k, 0);
    rg.setAttribute(
      "aria-valuetext",
      isi(words.month_value, {
        month: b.n,
        in: rb(b.m),
        out: rb(b.k),
        balance: (s < 0 ? words.minus + " " : "") + rb(Math.abs(s)),
      }),
    );
  }
  function ke(i) {
    kini = Math.max(-1, Math.min(N - 1, i));
    rg.value = Math.max(0, kini);
    if (TENANG) {
      M.forEach((b, k) => {
        b.a = k <= kini ? 1 : 0;
      });
    }
    tulis();
    gambar();
    S.minta(1);
  }
  const henti = () => {
      clearInterval(jd);
      jd = 0;
    },
    putar = () => {
      henti();
      if (TENANG) return ke(N - 1);
      ke(-1);
      jd = W.setInterval(() => {
        if (D.hidden) return;
        ke(kini + 1);
        if (kini >= N - 1) henti();
      }, 620);
    };
  W.on(rg, "input", () => {
    henti();
    sorot = null;
    ke(+rg.value);
  });
  W.on(rg, "pointerdown", henti);
  W.on($("#putar"), "click", putar);
  pita.forEach((p) => {
    W.on(p.e, "pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      sorot = p;
      tulis();
      gambar();
    });
    W.on(p.e, "pointerleave", () => {
      if (sorot === p) {
        sorot = null;
        tulis();
        gambar();
      }
    });
    W.on(p.e, "click", () => {
      henti();
      sorot = p;
      ke(Math.max(kini, p.i));
    });
  });

  S.saatUkur(ukur);
  let tl = 0;
  S.atur(() => {
    if (!G) return;
    const t = performance.now(),
      dj = Math.min(0.1, (t - tl) / 1000);
    tl = t;
    if (!TENANG) {
      let g = false;
      M.forEach((b, i) => {
        const q = i <= kini ? 1 : 0;
        if (b.a === q) return;
        b.a += (q - b.a) * (1 - Math.exp(-dj * 5.5));
        if (Math.abs(q - b.a) < 0.003) b.a = q;
        g = true;
      });
      if (g) gambar();
    }
    const p = al._y || (al._y = S.posisi(al).y);
    if (S.y < p + G.h) hujan(W.Ruang.jam);
  });
  S.saatUkur(() => {
    al._y = 0;
  });
  ke(N - 1);
}
