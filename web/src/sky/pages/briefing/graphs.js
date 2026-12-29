/* The numbers of a briefing as graphs of glass (engine/batang.js), painted behind their names and numbers, which stay
 * ordinary text. `X`: see Numbers.tsx, numbersData. Returns what draws them, picture by picture. */
export function graphs(W, X) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    akar = document.documentElement,
    GF = W.Grafik,
    BT = W.Batang;

  let warna = {};
  const bacaWarna = () => {
    const s = getComputedStyle(akar);
    for (const k of ["b1", "b2", "e1", "e2", "y1", "y2", "n1", "n2", "n3", "n4", "n5", "n6"])
      warna[k] = BT.rgb(s.getPropertyValue("--" + k).trim());
  };
  bacaWarna();
  const grafik = [],
    bangun = (q) => {
      q.sibuk = 1;
      S.minta(1);
    },
    dekati = (hv, i, h1, dj, q) => {
      if (Math.abs(h1 - hv[i]) > 0.004) {
        hv[i] += (h1 - hv[i]) * (TENANG ? 1 : 1 - Math.exp(-dj * 9));
        q.sibuk = 1;
      } else hv[i] = h1;
      return hv[i];
    };
  /* pointer, keyboard and finger: what is pointed at lights up; a second tap lets go of it */
  const tunjuk = (tb, f) => {
    let tahan = -1;
    const x = (i) => {
      if (tahan !== i) f(tahan);
    };
    tb.forEach((b, i) => {
      W.on(b, "pointerenter", (e) => {
        if (e.pointerType === "mouse") f(i);
      });
      W.on(b, "pointerleave", (e) => {
        if (e.pointerType === "mouse") x(i);
      });
      W.on(b, "focus", () => {
        if (b.matches(":focus-visible")) f(i);
      });
      W.on(b, "blur", () => {
        tahan = -1;
        f(-1);
      });
      W.on(b, "click", () => {
        tahan = tahan === i ? -1 : i;
        f(i === tahan ? i : -1);
      });
    });
  };
  function batang(wadah, o) {
    const cv = $("canvas", wadah),
      sl = $$(".btg", wadah),
      bn = sl.map((s) => $("b", s)),
      P = BT.panggung(cv, {
        mata: (w, h) => (o.rebah ? [0.62, 1 + 560 / h] : [0.5, 1.16]),
        jauh: () => (o.rebah ? 4200 : 1150),
        lantai: 0,
        pantul: 62,
      }),
      nl = sl.map(() => 0),
      hv = sl.map(() => 0),
      gr = GF.Gerak(),
      q = { wadah, P, sibuk: 1, sorot: -1 };
    let L = [],
      v = o.nilai,
      M = o.maks || Math.max(...v) || 1,
      siap = false,
      hb = 0;
    /* the number stands on its block; where the line of the usual passes there, it goes above that line or a little below it */
    const angkaDi = (tg, nk, b) => {
      const p = tg + nk,
        a = p + 9;
      return b <= p || b >= a + hb + 4 ? a : b - p > hb + 6 ? b - hb - 3 : b + 6;
    };
    q.tinggi = (i, n) => ((L[i].h - o.atas) * n) / M;
    q.ukur = () => {
      P.ukur();
      const c = S.posisi(cv);
      L = sl.map((s) => {
        const p = S.posisi(s);
        return { x: p.x - c.x, y: p.y - c.y, w: p.w, h: p.h };
      });
      hb = bn[0].offsetHeight;
      if (!o.rebah) P.atur(L[0].y + L[0].h);
      if (o.ukur) o.ukur(q);
      bangun(q);
    };
    q.ke = (n, m, lama) => {
      const a = nl.slice();
      v = n;
      M = m || Math.max(...n) || 1;
      if (!siap) return;
      gr.ke(lama || 800, (u) => {
        v.forEach((x, i) => {
          nl[i] = a[i] + (x / M - a[i]) * u;
        });
        bangun(q);
      });
    };
    q.lukis = (t, dj) => {
      const B = sl.map((s, i) => {
        const ny = dekati(hv, i, i === q.sorot ? 1 : 0, dj, q),
          p = L[i],
          w = o.warna(i),
          f = i * 0.137;
        if (o.rebah) {
          const l = Math.max(7, (p.w - 58) * nl[i]),
            tb = p.h * 0.8,
            a = p.y + (p.h - tb) / 2 + 2;
          bn[i].style.translate = `${(l + 16).toFixed(1)}px calc(-50% + 2px)`;
          return {
            x0: p.x,
            x1: p.x + l,
            y0: a,
            y1: a + tb,
            z: 26,
            r: Math.min(6, l / 2.2),
            sb: "x",
            w,
            ny,
            f,
            pt: 0,
          };
        }
        const lb = Math.min(o.lebar, p.w * 0.7),
          tg = Math.max(6, (p.h - o.atas) * nl[i]),
          x = p.x + p.w / 2,
          dasar = p.y + p.h;
        bn[i].style.translate =
          `0 ${(-angkaDi(tg, P.naik(dasar - tg, lb * 0.92), o.batas ? o.batas(i) : 0)).toFixed(1)}px`;
        return {
          x0: x - lb / 2,
          x1: x + lb / 2,
          y0: dasar - tg,
          y1: dasar,
          z: lb * 0.92,
          r: Math.min(5, tg / 2.2),
          sb: "y",
          w,
          ny,
          f,
          pt: 1,
        };
      });
      P.gambar(B, t, S.geser3);
    };
    GF.saatTerlihat(wadah, () => {
      siap = true;
      q.ke(v, M, 1400);
    });
    grafik.push(q);
    return q;
  }
  /* the tone: one ring from its top on; the dots outside: how far the negative ones usually reach */
  {
    const w = $("#g-nada"),
      cv = $("canvas", w),
      tb = $$("button", w),
      pb = $(".pusat b", w),
      ps = $(".pusat span", w),
      pk = $(".pusat small", w),
      bi = $(".biasa-n", w),
      P = BT.panggung(cv, { mata: [0.5, 0.62], jauh: 900 }),
      gr = GF.Gerak(),
      q = { wadah: w, P, sibuk: 1, sorot: -1 },
      hv = [0, 0, 0],
      j = X.tones.reduce((a, b) => a + b, 0) || 1,
      kata = (i) => w.dataset.dari.replace("{n}", tb[i].dataset.n).replace("{all}", w.dataset.semua),
      KN = [
        ["n5", "n6"],
        ["n3", "n4"],
        ["n1", "n2"],
      ];
    let u0 = 0,
      C = [0, 0, 1, 1];
    const sempit = matchMedia("(max-width:1180px)");
    const tulis = (i) => {
      q.sorot = i;
      const n = Math.max(0, i);
      pb.textContent = tb[n].firstChild.textContent;
      ps.textContent = tb[n].lastChild.textContent;
      pk.textContent = kata(n);
      tb.forEach((b, k) => b.classList.toggle("kini", k === n));
      bangun(q);
    };
    tb.forEach((b, i) =>
      b.setAttribute("aria-label", `${b.lastChild.textContent}, ${b.firstChild.textContent}, ${kata(i)}`),
    );
    tunjuk(tb, tulis);
    tulis(-1);
    q.ukur = () => {
      P.ukur();
      const m = sempit.matches;
      C = m ? [P.w / 2, 140, 108, 11] : [P.w / 2, P.h / 2, Math.min(134, P.w / 2 - 128), 14];
      const [x, y, R, r] = C,
        a = ((X.usual ?? 0) / 100) * 6.2831853,
        sx = Math.sin(a),
        sy = -Math.cos(a);
      if (!bi) return bangun(q);
      const g = bi.firstChild;
      g.style.setProperty("--x", (x + sx * (R + r + 6)).toFixed(1) + "px");
      g.style.setProperty("--y", (y + sy * (R + r + 6)).toFixed(1) + "px");
      g.style.setProperty("--a", (Math.atan2(sy, sx) * 57.29578).toFixed(1) + "deg");
      const X1 = x + sx * (R + r + 40),
        Y1 = y + sy * (R + r + 40);
      bi.style.paddingLeft =
        Math.min(X1 + 2, P.w - bi.offsetWidth + (parseFloat(bi.style.paddingLeft) || 0)).toFixed(1) + "px";
      bi.style.paddingTop = (Y1 - 6).toFixed(1) + "px";
      bangun(q);
    };
    q.lukis = (t, dj) => {
      let a = 0;
      const B = [],
        [cx, cy, R, r] = C,
        sela = (r + 5) / R,
        m = sempit.matches;
      X.tones.forEach((n, i) => {
        const l = (n / j) * 6.2831853,
          ny = dekati(hv, i, i === q.sorot ? 1 : 0, dj, q),
          a0 = (a + sela) * u0,
          a1 = Math.max(a0 + 0.001, (a + l - sela) * u0);
        if (u0 > 0.01)
          B.push({
            cx,
            cy,
            R,
            r: r * (1 + 0.26 * ny),
            a0,
            a1,
            w: KN[i].map((k) => warna[k]),
            ny,
            f: i * 0.31,
            k: 1,
          });
        const b = tb[i],
          h = a + l / 2,
          z = R + r + 24,
          sx = Math.sin(h),
          sy = -Math.cos(h);
        b.style.translate = m
          ? `${((P.w * (i + 0.5)) / 3 - b.offsetWidth / 2).toFixed(1)}px 324px`
          : `${(cx + sx * z + ((sx - 1) * b.offsetWidth) / 2).toFixed(1)}px ${(cy + sy * z + ((sy - 1) * b.offsetHeight) / 2).toFixed(1)}px`;
        a += l;
      });
      P.gambar(B, t, S.geser3);
    };
    GF.saatTerlihat(w, () =>
      gr.ke(1500, (u) => {
        u0 = u;
        bangun(q);
      }),
    );
    grafik.push(q);
  }
  /* two sources side by side: their shares; pointed at: how many */
  if ($("#g-dua")) {
    const w = $("#g-dua"),
      sl = $$(".btg", w),
      q = batang(w, {
        nilai: X.sources,
        lebar: 46,
        atas: 40,
        warna: (i) => (i % 2 ? [warna.y1, warna.y2] : [warna.b1, warna.b2]),
      });
    tunjuk($$("button", w), (i) => {
      q.sorot = i;
      sl.forEach((s, k) => {
        s.firstChild.textContent = k === i ? s.dataset.n : s.dataset.p;
      });
      bangun(q);
    });
  }
  /* the largest topics */
  if ($("#g-topik"))
    batang($("#g-topik"), {
      rebah: 1,
      nilai: X.topics,
      warna: (i) => (i || !X.topicFirst ? [warna.b1, warna.b2] : [warna.e1, warna.e2]),
    });
  /* the last weeks: how many, or the negative ones with dots as high as usual */
  if ($("#g-tujuh")) {
    const w = $("#g-tujuh"),
      Z = X.weeks,
      akhirnya = X.weeks.posts.length - 1,
      biasa = $(".ket-b", w).dataset.biasa.split("|"),
      kataBiasa = $(".ket-b", w).textContent,
      usual = Z.usual.map((n) => n ?? 0),
      s7 = $("#s-tujuh"),
      sl = $$(".btg", w),
      kt = $(".ket-b", w),
      tb = $$("button", w);
    let neg = false;
    const M = Math.max(...Z.negative, ...usual),
      garis = (q) =>
        sl.forEach((s, i) => {
          const bs = $(".bs", s);
          bs.style.setProperty("--b", neg ? q.tinggi(i, usual[i]).toFixed(1) : 0);
          bs.hidden = !usual[i];
        }),
      q = batang(w, {
        nilai: Z.posts,
        lebar: 62,
        atas: 44,
        ukur: garis,
        batas: (i) => (neg && usual[i] ? q.tinggi(i, usual[i]) : 0),
        warna: (i) => (i === akhirnya ? [warna.e1, warna.e2] : [warna.b1, warna.b2]),
      });
    const tulis = () =>
        sl.forEach((s, i) => {
          $("b", s).textContent = neg ? s.dataset.p : s.dataset.j;
          tb[i].setAttribute(
            "aria-label",
            `${Z.label[i]}: ` +
              (neg
                ? w.dataset.tone.replace("{share}", s.dataset.p).replace("{usual}", biasa[i] || "-")
                : `${s.dataset.j} ${w.dataset.posts}`),
          );
        }),
      akhir = (i) => {
        kt.lastChild.textContent = i < 0 || !biasa[i] ? kataBiasa : `${kataBiasa} ${biasa[i]}`;
      };
    tulis();
    tunjuk(tb, (i) => {
      q.sorot = i;
      akhir(i);
      bangun(q);
    });
    GF.saklar(
      s7,
      [
        ["j", s7.dataset.jumlah],
        ["n", s7.dataset.negatif],
      ],
      (k) => {
        neg = k === "n";
        w.classList.toggle("biasa", neg);
        kt.hidden = !neg;
        tulis();
        q.ke(neg ? Z.negative : Z.posts, neg ? M : 0);
        garis(q);
      },
      { nama: s7.dataset.nama },
    );
  }

  S.geser3 = [0, 0];
  const tuju3 = [0, 0];
  if (!TENANG && matchMedia("(hover: hover)").matches)
    W.on(
      window,
      "pointermove",
      (e) => {
        tuju3[0] = 1 - (e.clientX / S.W) * 2;
        tuju3[1] = e.clientY / S.H - 0.5;
      },
      { passive: true },
    );
  let td = 0;
  S.saatUkur(() => grafik.forEach((g) => g.ukur()));
  W.on(document, "cahaya", () =>
    W.setTimeout(() => {
      bacaWarna();
      grafik.forEach(bangun);
    }, 30),
  );
  /* one round for all of them: only what is in view */
  return function (t, dj) {
    const dx = tuju3[0] - S.geser3[0],
      dy = tuju3[1] - S.geser3[1],
      k = 1 - Math.exp(-dj * 3.4);
    let geser = false;
    if (Math.abs(dx) + Math.abs(dy) > 0.004) {
      S.geser3[0] += dx * k;
      S.geser3[1] += dy * k;
      geser = true;
    }
    const giliran = t - td > 0.062 || TENANG;
    if (giliran) td = t;
    for (const g of grafik) {
      if (!(g.sibuk || geser || giliran)) continue;
      const r = g.wadah.getBoundingClientRect();
      if (r.bottom < -80 || r.top > window.innerHeight + 80 || !r.width) continue;
      g.sibuk = 0;
      g.lukis(t, dj);
    }
  };
}
