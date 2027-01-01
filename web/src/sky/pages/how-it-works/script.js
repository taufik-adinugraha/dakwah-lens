/* Cara Kerja: the line that lights up step by step, the constellations of tools, and the river of the week */
import { bagian } from "@/sky/engine/bagian";
import { grafik } from "@/sky/engine/grafik";
import { ikon } from "@/sky/engine/ikon";
import { choices } from "@/sky/pages/privacy/choose";

export function start(W) {
  ikon(W);
  bagian(W);
  grafik(W);
  const S = W.Situs,
    { $, $$ } = S,
    B = W.Bagian,
    { hp } = B,
    jalan = B.kelok($(".kelok"));
  W.Ruang.pasang({
    rapat: [1.9, 2.3],
    awan: 1,
    bulanRendah: true,
    lukis(o, dj) {
      jalan(dj);
    },
  });
  W.Ruang.tinta([$(".sumber-kode"), $("#guna")]);
  /* the trail from the newspapers, past the book, to its scroll */
  S.saatUkur(() => {
    const q = $(".dari-ke"),
      w = q.offsetWidth;
    $(".jejak").setAttribute(
      "d",
      hp()
        ? `M110 60C150 130 ${w * 0.3} 150 ${w * 0.42} 172M${w * 0.58} 200C${w * 0.74} 214 ${w - 110} 214 ${w - 92} 246`
        : `M${w * 0.27} 160C${w * 0.33} 120 ${w * 0.37} 130 ${w * 0.41} 168M${w * 0.6} 190C${w * 0.66} 236 ${w * 0.7} 236 ${w * 0.765} 190`,
    );
  });
  /* five constellations: every star has its fixed place */
  const L = {
      7: [
        [7, 34],
        [21, 72],
        [34, 22],
        [50, 60],
        [65, 18],
        [79, 66],
        [92, 30],
      ],
      3: [
        [17, 58],
        [50, 20],
        [83, 62],
      ],
      4: [
        [12, 32],
        [37, 74],
        [62, 24],
        [86, 66],
      ],
      5: [
        [8, 30],
        [29, 72],
        [50, 24],
        [71, 74],
        [91, 34],
      ],
    },
    LH = {
      7: [
        [18, 8],
        [62, 16],
        [84, 34],
        [30, 40],
        [66, 58],
        [20, 70],
        [70, 88],
      ],
      3: [
        [20, 40],
        [52, 14],
        [82, 56],
      ],
      4: [
        [22, 12],
        [68, 30],
        [30, 56],
        [72, 82],
      ],
      5: [
        [20, 10],
        [68, 22],
        [34, 48],
        [78, 66],
        [26, 86],
      ],
    };
  const rs = $$(".rasi5"),
    gn = $("#guna"),
    tb = $$(".rasi5 .titik");
  S.saatUkur(() =>
    rs.forEach((r) => {
      const n = +r.dataset.n,
        m = hp(),
        P = (m ? LH : L)[n],
        t = m ? { 7: 580, 5: 460, 4: 370, 3: 280 }[n] : 270,
        w = $("ul", r).offsetWidth;
      r.style.setProperty("--t", t);
      $$("ul>li", r).forEach((l, i) => {
        l.style.setProperty("--x", P[i][0]);
        l.style.setProperty("--y", P[i][1]);
      });
      $("path", r).setAttribute(
        "d",
        "M" + P.map((p) => `${((p[0] / 100) * w).toFixed(1)} ${((p[1] / 100) * t).toFixed(1)}`).join("L"),
      );
    }),
  );
  /* what a tool is for: under all five constellations, and on a phone under the one that was tapped */
  const { say, inView } = choices(W),
    dekat = $$(".rasi5 .dekat");
  tb.forEach((b) =>
    W.on(b, "click", () => {
      tb.forEach((x) => x.setAttribute("aria-pressed", x === b));
      dekat.forEach((p) => p.replaceChildren());
      const p = hp() ? $(".dekat", b.closest(".rasi5")) : gn;
      say(p, [b.textContent.trim() + ". ", b.dataset.u]);
      inView(p);
    }),
  );

  if ($("#sungai")) sungai(W, $("#sungai"));
}

/* The river: the width of every stream is its number of posts, one scale from the source to the briefings of the week.
   On a phone it flows down. An edition with more themes than fit (HowItWorksView) has no end points: the river then
   ends at the themes. */
function sungai(W, f) {
  const { $, $$ } = W.Situs,
    { hp } = W.Bagian;

  const Z = JSON.parse(f.dataset.isi),
    air = $(".s-air", f),
    sv = $("svg", f),
    jl = $("#s-jelas"),
    GF = W.Grafik,
    NS = "http://www.w3.org/2000/svg",
    V = (t, a, p) => {
      const e = document.createElementNS(NS, t);
      for (const k in a) e.setAttribute(k, a[k]);
      if (p) p.append(e);
      return e;
    },
    nb = $$(".s-n", f),
    br = $$(".s-b", f);
  let siap = false,
    G = {};
  const LJ = Z.ends.reduce((a, b) => a + b, 0);
  GF.saatUkuran(air, () => {
    const tegak = hp(),
      w = air.clientWidth,
      h = air.clientHeight,
      P = tegak ? h : w,
      C = tegak ? w : h,
      T = tegak ? Math.min(200, w * 0.54) : 236,
      k = T / Z.all,
      c = C * (tegak ? 0.47 : 0.5),
      a = c - T / 2,
      xy = (t, q) =>
        tegak ? `${q.toFixed(1)} ${(t * P).toFixed(1)}` : `${(t * P).toFixed(1)} ${q.toFixed(1)}`;
    const pita = (t0, a0, b0, t1, a1, b1) => {
        const m = (t0 + t1) / 2;
        return `M${xy(t0, a0)}C${xy(m, a0)} ${xy(m, a1)} ${xy(t1, a1)}L${xy(t1, b1)}C${xy(m, b1)} ${xy(m, b0)} ${xy(t0, b0)}Z`;
      },
      urat = (t0, q0, t1, q1) => {
        const m = (t0 + t1) / 2;
        return `M${xy(t0, q0)}C${xy(m, q0)} ${xy(m, q1)} ${xy(t1, q1)}`;
      };
    const M = Z.news * k,
      D = Z.within * k,
      L = LJ * k,
      N = D - L,
      gp = tegak ? 12 : 30,
      up = tegak ? Math.max(8, a - 6) : 74,
      /* the last names (190 px, from 22 px before their point) end inside the window */
      tb = tegak ? 0.83 : Math.min(0.86, 1 - 170 / w),
      cl = tegak ? c : c + 8,
      jml = Z.ends.length,
      sela = (i) => C * (jml > 1 ? 0.1 + (0.8 * i) / (jml - 1) : 0.5);
    sv.setAttribute("viewBox", `0 0 ${w} ${h}`);
    sv.replaceChildren();
    const df = V("defs", {}, sv),
      grad = (id, w0, w1, o1, t0, t1) => {
        const g = V(
          "linearGradient",
          {
            id,
            gradientUnits: "userSpaceOnUse",
            x1: tegak ? 0 : t0 * P,
            x2: tegak ? 0 : t1 * P,
            y1: tegak ? t0 * P : 0,
            y2: tegak ? t1 * P : 0,
          },
          df,
        );
        [
          [0, w0, 1],
          [1, w1, o1],
        ].forEach(([o, v, q]) => {
          const s = V("stop", { offset: o, "stop-opacity": q }, g);
          s.style.stopColor = `var(${v})`;
        });
      };
    grad("s-m", "--media", "--h", 1, 0.06, 0.24);
    grad("s-y", "--youtube", "--h", 1, 0.06, 0.24);
    grad("s-l", "--h", "--h", 0, 0.36, 0.64);
    grad("s-n", "--h", "--h", 0, 0.58, 0.84);
    const pt = V("clipPath", { id: "s-c" }, df),
      pr = V(
        "rect",
        {
          x: -20,
          y: -20,
          width: tegak ? w + 40 : siap ? w + 40 : 0,
          height: tegak ? (siap ? h + 40 : 0) : h + 40,
        },
        pt,
      ),
      g0 = V("g", { "clip-path": "url(#s-c)" }, sv),
      kel = (n, d, isi, ur) => {
        const g = V("g", { class: "s-g", "data-k": n }, g0);
        d.forEach((x) => {
          V("path", { d: x, class: "pita-s" }, g).style.fill = isi;
        });
        ur.forEach((u, i) => V("path", { d: u, class: "urat", style: `animation-delay:${-i * 1.7}s` }, g));
      };
    const U = (t0, a0, b0, t1, a1, b1, n) =>
      Array.from({ length: n }, (_, i) => {
        const v = (i + 0.5) / n;
        return urat(t0, a0 + (b0 - a0) * v, t1, a1 + (b1 - a1) * v);
      });
    kel(
      "news",
      [pita(0, a - gp, a - gp + M, 0.24, a, a + M)],
      "url(#s-m)",
      U(0, a - gp, a - gp + M, 0.24, a, a + M, 5),
    );
    kel(
      "youtube",
      [pita(0, a + M + gp, a + T + gp, 0.24, a + M, a + T)],
      "url(#s-y)",
      U(0, a + M + gp, a + T + gp, 0.24, a + M, a + T, 3),
    );
    kel("all", [pita(0.24, a, a + T, 0.36, a, a + T)], "var(--h)", U(0.24, a, a + T, 0.36, a, a + T, 7));
    kel(
      "outside",
      [pita(0.36, a + D, a + T, 0.64, a + D + up, a + T + up)],
      "url(#s-l)",
      U(0.36, a + D, a + T, 0.64, a + D + up, a + T + up, 3),
    );
    kel("within", [pita(0.36, a, a + D, 0.58, a, a + D)], "var(--h)", U(0.36, a, a + D, 0.58, a, a + D, 5));
    if (jml) {
      kel(
        "rest",
        [pita(0.58, a, a + N, 0.84, a - up, a + N - up)],
        "url(#s-n)",
        U(0.58, a, a + N, 0.84, a - up, a + N - up, 3),
      );
      const t4 = 0.7,
        jalur = [],
        pl = [pita(0.58, a + N, a + D, t4, cl - L / 2, cl + L / 2)];
      let s0 = a + N,
        s1 = cl - L / 2;
      Z.ends.forEach((v, i) => {
        const z = v * k;
        pl.push(pita(t4, s1, s1 + z, tb, sela(i) - z / 2, sela(i) + z / 2));
        jalur.push(urat(0.58, s0 + z / 2, t4, s1 + z / 2), urat(t4, s1 + z / 2, tb, sela(i)));
        s0 += z;
        s1 += z;
      });
      kel("chosen", pl, "var(--h)", jalur);
    }
    const taruh = (n, t, q) => {
      const b = nb.find((x) => x.dataset.k === n);
      if (!b) return;
      /* dark letters: the whole label stands on its ribbon, which begins at the edge; and none reaches the pictures */
      const half = b.offsetWidth / 2;
      b.style.left = (tegak ? q : Math.max(Math.min(t * P, P * tb - 30 - half), half + 10)) + "px";
      b.style.top = (tegak ? t * P : q) + "px";
    };
    taruh("news", 0.075, a - gp + M / 2);
    taruh("youtube", 0.075, a + M + gp + (T - M) / 2);
    taruh("all", 0.3, c);
    taruh("outside", tegak ? 0.59 : 0.53, tegak ? C - 62 : a + T + up * 0.74 + 40);
    taruh("within", 0.475, a + D / 2);
    taruh("rest", tegak ? 0.632 : 0.74, tegak ? a + N / 2 - up * 0.1 : a - up * 0.74 - 48);
    taruh("chosen", tegak ? 0.685 : 0.655, tegak ? C - 70 : cl + L / 2 + 44);
    br.forEach((b, i) => {
      b.style.left = (tegak ? sela(i) : P * tb) + "px";
      b.style.top = (tegak ? P * tb : sela(i)) + "px";
    });
    G.r = pr;
    G.tegak = tegak;
    G.j = (tegak ? h : w) + 40;
  });
  function sorot(n) {
    f.classList.toggle("ada", !!n);
    $$(".s-g", sv).forEach((g) => g.classList.toggle("ini", g.dataset.k === n));
    nb.forEach((b) => b.classList.toggle("ini", b.dataset.k === n));
  }
  function sebut(n) {
    const b = nb.find((x) => x.dataset.k === n),
      v = +b.firstChild.dataset.v;
    jl.textContent = W.data.share
      .replace("{n}", GF.angka(v))
      .replace("{what}", b.lastChild.textContent)
      .replace("{percent}", GF.persen((v / Z.all) * 100));
  }
  const aliran = (e) => e.target.closest?.(".s-g")?.dataset.k ?? "";
  W.on(sv, "pointerover", (e) => sorot(aliran(e)));
  W.on(sv, "pointerleave", () => sorot(""));
  W.on(sv, "click", (e) => aliran(e) && sebut(aliran(e)));
  nb.forEach((b) => {
    const n = b.dataset.k;
    W.on(b, "pointerenter", () => {
      sorot(n);
      sebut(n);
    });
    W.on(b, "pointerleave", () => sorot(""));
    W.on(b, "focus", () => {
      sorot(n);
      sebut(n);
    });
    W.on(b, "blur", () => sorot(""));
    W.on(b, "click", () => sebut(n));
  });
  GF.saatTerlihat(air, () => {
    siap = true;
    f.classList.add("jalan");
    GF.Gerak().ke(2200, (u) => {
      if (G.r) G.r.setAttribute(G.tegak ? "height" : "width", G.j * u);
      nb.forEach((b) => {
        const t = parseFloat(G.tegak ? b.style.top : b.style.left) / G.j;
        b.style.opacity = Math.min(1, Math.max(0, (u - t) * 6 + 0.2));
      });
      br.forEach((b) => {
        b.style.opacity = Math.min(1, Math.max(0, (u - 0.82) * 7));
      });
    });
  });
}
