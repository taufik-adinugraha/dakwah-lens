/**
 * Fiqh and tafsir of the week: one open book each, and one article at a time in its light. Its (at most four)
 * articles are drawings on a line that runs around the book; when a bright line has reached the next drawing, a leaf
 * turns and the next article rises from the page.
 *
 * KB: where the cut-out picture of the book lies in the frame it was rendered in. KM: the camera of that picture
 * (the trial's buat/ilmu/spek.py). A leaf is computed with the same formulas, so it falls exactly on the page.
 */
export function lightBooks(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    D = document,
    NS = "http://www.w3.org/2000/svg";
  const KB = [0.01641, 0.34063, 0.96719, 0.34687],
    KM = { el: 0.5, zm: 1.24, gs: 0.06 },
    FI = 0.13,
    KERTAS = { pagi: [236, 222, 182], siang: [231, 229, 214], sore: [234, 204, 160], malam: [221, 212, 188] };
  const cE = Math.cos(KM.el),
    sE = Math.sin(KM.el),
    halus = (x) => {
      x = Math.max(0, Math.min(1, x));
      return x * x * x * (x * (6 * x - 15) + 10);
    },
    tinggi = (x) => {
      const t = Math.max(0, Math.min(1.24, x)) / 0.2;
      return 0.085 + 0.125 * t * Math.exp(1 - t) - 0.04 * Math.max(0, Math.min(1.24, x));
    };
  $$(".ilmu").forEach((el, no) => {
    const art = $$("article", el),
      tb = $$(".pilih-ilmu button", el),
      li = $$(".pilih-ilmu li", el),
      n = art.length,
      tombol = $(".aksi .tombol", el),
      img = $(".buku img", el),
      cv = $(".daun", el),
      g = cv.getContext("2d"),
      svg = $(".lintas", el),
      garis = $(".garis", svg),
      lr = $(".lari", svg),
      gi = $(".ikon", svg),
      st = $("[role=status]", el),
      arah = $$(".arah", el);
    const ik = tb.map(() => {
        const p = D.createElementNS(NS, "path");
        gi.append(p);
        return p;
      }),
      /* as long as reading it takes */
      LAMA = art.map((a) => Math.max(8, a.textContent.trim().split(/\s+/).length * 0.29) * 1000);
    /* one tab each; without scripts all articles stand below each other */
    $(".pilih-ilmu", el).setAttribute("role", "tablist");
    li.forEach((l) => l.setAttribute("role", "presentation"));
    art.forEach((a, j) => {
      a.setAttribute("role", "tabpanel");
      a.setAttribute("aria-labelledby", tb[j].id);
      tb[j].setAttribute("role", "tab");
    });
    arah.forEach((a) => (a.hidden = n < 2));
    let k = 0,
      ruas = [],
      an = null,
      sisa = no ? 0.45 : 0,
      tahan = false,
      dekat = false,
      pilihSendiri = false,
      U = null,
      daun = [],
      raf = 0,
      lalu = 0;
    /* places: the picture of the book first, then the line around it */
    S.saatUkur(() => {
      const w = el.clientWidth,
        hp = w < 480,
        sk = hp ? 0.64 : 0.84,
        bk = img.closest(".buku"),
        yb = bk.offsetTop,
        tg = img.offsetWidth * (+img.getAttribute("height") / +img.getAttribute("width")),
        bw = yb + tg,
        X = w / 2,
        rx = w * 0.497,
        f = (v) => v.toFixed(1);
      const yo = bw + (hp ? 34 : 46),
        yi = yo + (hp ? 11 : 20),
        ym = yb + tg * 0.6,
        P = tb.map((_, j) => [
          X + (n > 1 ? (-0.385 + (0.77 * j) / (n - 1)) * Math.min(1, 0.4 + n * 0.15) : 0) * w,
          j && j < n - 1 ? yi : yo,
        ]),
        lw = (j) => W.Ikon.w(tb[j].dataset.g, sk);
      el.style.setProperty("--yb", (yb + tg * 0.52).toFixed(0));
      el.style.setProperty(
        "--sd",
        ((Math.atan((img.offsetWidth * 0.47) / (3 * (yb + tg * 0.52) * 0.94)) * 180) / Math.PI).toFixed(2),
      );
      el.style.setProperty("--tl", Math.round(yi - bw + 40));
      el.style.setProperty("--lk", Math.round(w * 0.252));
      el.style.setProperty("--ti", Math.round(50 * sk + 8));
      P.forEach(([x, y], j) => {
        li[j].style.setProperty("--x", f(x));
        li[j].style.setProperty("--y", f(y));
        ik[j].setAttribute("d", "M" + W.Ikon.d(tb[j].dataset.g, x, y, sk));
      });
      const sb = (a, b) => {
          const u = (b[0] - a[0]) * 0.5;
          return `M${f(a[0])} ${f(a[1])}C${f(a[0] + u)} ${f(a[1])} ${f(b[0] - u)} ${f(b[1])} ${f(b[0])} ${f(b[1])}`;
        },
        ka = P[n - 1][0] + lw(n - 1),
        ki = P[0][0] - lw(0),
        t = (w * 0.5 + rx - ka) * 0.8;
      ruas = P.slice(1).map((_, j) => sb([P[j][0] + lw(j), P[j][1]], [P[j + 1][0] - lw(j + 1), P[j + 1][1]]));
      ruas.push(
        `M${f(ka)} ${f(yo)}C${f(ka + t)} ${f(yo)} ${f(X + rx)} ${f(yo - (yo - ym) * 0.45)} ${f(X + rx)} ${f(ym)}A${f(rx)} ${f((yo - ym) * 0.8)} 0 0 0 ${f(X - rx)} ${f(ym)}C${f(X - rx)} ${f(yo - (yo - ym) * 0.45)} ${f(ki - t)} ${f(yo)} ${f(ki)} ${f(yo)}`,
      );
      garis.setAttribute("d", ruas.join(""));
      lr.setAttribute("d", ruas[k]);
      /* the canvas of the leaves: as wide as the picture, and higher, for a leaf that stands up */
      const r = Math.min(2, devicePixelRatio || 1),
        naik = img.offsetWidth * 0.46;
      cv.style.left = bk.offsetLeft + "px";
      cv.style.top = yb - naik + "px";
      cv.style.width = img.offsetWidth + "px";
      cv.style.height = tg + naik + "px";
      cv.width = img.offsetWidth * r;
      cv.height = (tg + naik) * r;
      U = { w: img.offsetWidth, h: tg, naik, r };
      gambarDaun(performance.now());
    });
    const titik = (x, y, z) => {
      const v = cE * y - sE * z,
        q = 7.2 / (7.2 - (sE * y + cE * z)),
        L = 2.54 * KM.zm;
      return [
        (((x * q) / L + 0.5 - KB[0]) / KB[2]) * U.w,
        ((0.5 - (v * q - KM.gs) / L - KB[1]) / KB[3]) * U.h + U.naik,
      ];
    };
    /* a leaf at the angle v (0 left .. 1 right): the point a along the leaf, z down the page */
    const letakDaun = (v, a, z) => {
      let al = Math.PI - FI + (2 * FI - Math.PI) * v;
      const s0 = Math.sin(al);
      al += 0.13 * z * s0;
      const q = Math.min(1.255, a),
        h = Math.cos(al) * (tinggi(q) + 0.012) + Math.sin(al) * (0.36 * q * q - 0.12 * q);
      return [a * Math.cos(al) - h * Math.sin(al), a * Math.sin(al) + h * Math.cos(al), z];
    };
    function lukisDaun(v) {
      const c = KERTAS[W.Ruang.cahaya()] || KERTAS.siang,
        N = 18,
        Z = 5,
        zz = (j) => -0.856 + (1.712 * j) / Z,
        sk = U.w / 470,
        s = Math.sin(Math.PI * v);
      /* its shadow on the page where it will fall */
      const sisi = v < 0.5 ? -1 : 1,
        pj = 1.2 * Math.abs(Math.cos(Math.PI * v)) + 0.12,
        q = [
          [0.02, -0.86],
          [pj, -0.86],
          [pj, 0.86],
          [0.02, 0.86],
        ].map(([x, z]) => titik(sisi * x, tinggi(x), z));
      const gr = g.createLinearGradient(q[0][0], 0, q[1][0], 0);
      gr.addColorStop(0, `rgba(40,20,4,${0.34 * s})`);
      gr.addColorStop(0.75, `rgba(40,20,4,${0.16 * s})`);
      gr.addColorStop(1, "rgba(40,20,4,0)");
      g.fillStyle = gr;
      g.beginPath();
      q.forEach((p, j) => g[j ? "lineTo" : "moveTo"](p[0], p[1]));
      g.fill();
      for (let i = 0; i < N; i++) {
        const a0 = (1.255 * i) / N,
          a1 = (1.255 * (i + 1)) / N,
          p = letakDaun(v, a0, 0),
          p2 = letakDaun(v, a1, 0),
          ny = Math.abs((p2[0] - p[0]) / Math.hypot(p2[0] - p[0], p2[1] - p[1])),
          hangat = Math.exp(-a0 * a0 * 2.4) * (0.4 + 0.6 * s),
          t = (0.7 + 0.3 * ny) * (0.8 + 0.2 * Math.min(1, a0 / 0.13)) + 0.12 * hangat;
        g.fillStyle = g.strokeStyle = `rgb(${c.map((u, j) => Math.min(255, u * t + hangat * [22, 14, -8][j]) | 0)})`;
        g.lineWidth = 0.8;
        g.beginPath();
        for (let j = 0; j <= Z; j++) {
          const [x, y] = titik(...letakDaun(v, a0, zz(j)));
          g[j ? "lineTo" : "moveTo"](x, y);
        }
        for (let j = Z; j >= 0; j--) {
          const [x, y] = titik(...letakDaun(v, a1, zz(j)));
          g.lineTo(x, y);
        }
        g.closePath();
        g.fill();
        g.stroke();
      }
      /* its lines of writing, only a shade of ink */
      g.strokeStyle = "rgba(52,34,18,.42)";
      g.lineWidth = 3.1 * sk;
      g.lineCap = "round";
      for (let b = 0; b < 8; b++) {
        const z = -0.64 + b * 0.185;
        let a = 0.16;
        for (let m = 0; a < 1.06; m++) {
          const l = 0.07 + 0.09 * (((b * 7 + m * 5) % 9) / 9),
            e = Math.min(1.1, a + l);
          g.beginPath();
          for (let u = 0; u <= 3; u++) {
            const [x, y] = titik(...letakDaun(v, a + ((e - a) * u) / 3, z));
            g[u ? "lineTo" : "moveTo"](x, y);
          }
          g.stroke();
          a = e + 0.042;
        }
      }
      g.strokeStyle = "rgba(120,86,44,.5)";
      g.lineWidth = 1;
      g.beginPath();
      for (let j = 0; j <= Z; j++) {
        const [x, y] = titik(...letakDaun(v, 1.255, zz(j)));
        g[j ? "lineTo" : "moveTo"](x, y);
      }
      g.stroke();
    }
    /* grains of light that rise from the page */
    const butir = Array.from({ length: 15 }, (_, i) => {
      const a = (v) => {
        const q = Math.sin((i + 1) * v + no * 3.7) * 43758.5453;
        return q - Math.floor(q);
      };
      return {
        x: (a(12.98) - 0.5) * 1.9,
        z: (a(78.23) - 0.5) * 1.1,
        l: 5 + 5 * a(39.42),
        f: a(4.14) * 10,
        r: 0.7 + 1.3 * a(9.71),
        g: a(27.1) * 6.3,
      };
    });
    const kilau = D.createElement("canvas");
    kilau.width = kilau.height = 48;
    {
      const q = kilau.getContext("2d"),
        w = q.createRadialGradient(24, 24, 0, 24, 24, 24);
      w.addColorStop(0, "rgba(255,252,236,1)");
      w.addColorStop(0.16, "rgba(255,240,196,.92)");
      w.addColorStop(0.34, "rgba(255,222,146,.30)");
      w.addColorStop(0.66, "rgba(255,214,130,.07)");
      w.addColorStop(1, "rgba(255,214,130,0)");
      q.fillStyle = w;
      q.fillRect(0, 0, 48, 48);
    }
    function gambarDaun(t) {
      if (!U) return;
      g.setTransform(U.r, 0, 0, U.r, 0, 0);
      g.clearRect(0, 0, U.w, U.h + U.naik);
      if (!TENANG && dekat)
        for (const b of butir) {
          const u = ((t / 1000 + b.f) % b.l) / b.l,
            [x, y] = titik(b.x * (1 + 0.25 * u) + 0.05 * Math.sin(t / 900 + b.g), 0.12 + 1.5 * u, b.z),
            a = Math.sin(Math.PI * u) * 0.85 * Math.max(0, Math.min(1, (U.naik + 4 - y) / 26));
          /* never above the words of the page */
          if (a < 0.01) continue;
          const R = b.r * 5;
          g.globalAlpha = a;
          g.drawImage(kilau, x - R, y - R, 2 * R, 2 * R);
        }
      g.globalAlpha = 1;
      daun = daun.filter((d) => t < d.t + d.l);
      const L = daun
        .filter((d) => t >= d.t)
        .map((d) => {
          const u = halus((t - d.t) / d.l);
          return d.a > 0 ? u : 1 - u;
        });
      L.filter((v) => v < 0.5)
        .sort((a, b) => a - b)
        .concat(L.filter((v) => v >= 0.5).sort((a, b) => b - a))
        .forEach((v) => {
          if (v > 0.002 && v < 0.998) lukisDaun(v);
        });
    }
    const putar = (t) => {
        raf = 0;
        if (t - lalu > 14) {
          lalu = t;
          gambarDaun(t);
        }
        if (dekat && !D.hidden) raf = W.requestAnimationFrame(putar);
      },
      hidupkan = () => {
        if (!raf && dekat && !TENANG) raf = W.requestAnimationFrame(putar);
      };
    /* the bright line on its way to the next drawing: when it is there, the article changes */
    function jalan() {
      if (an) {
        sisa = an.effect.getComputedTiming().progress || sisa;
        an.onfinish = null;
        an.cancel();
        an = null;
      }
      if (TENANG || !dekat || tahan || pilihSendiri || D.hidden || !lr.animate) return;
      an = lr.animate([{ strokeDashoffset: 1010 }, { strokeDashoffset: 0 }], {
        duration: LAMA[k],
        fill: "both",
      });
      an.currentTime = LAMA[k] * Math.min(0.98, sisa);
      an.onfinish = () => {
        an.cancel();
        an = null;
        sisa = 0;
        ganti((k + 1) % n, 0);
      };
    }
    function ganti(b, sendiri, ar) {
      if (sendiri) pilihSendiri = true;
      if (b === k) {
        jalan();
        return;
      }
      const dulu = k,
        beda = Math.abs(b - k),
        maju = ar || (!sendiri && 1) || (b > k ? 1 : -1);
      k = b;
      sisa = 0;
      art.forEach((a, j) => {
        a.classList.toggle("kini", j === k);
        a.classList.toggle("pergi", j === dulu);
        a.classList.toggle("datang", j === k);
      });
      W.setTimeout(() => art[dulu].classList.remove("pergi"), 360);
      rupa();
      if (sendiri)
        st.textContent = $(".pilih-ilmu", el)
          .dataset.kata.replace("{name}", tb[k].textContent)
          .replace("{n}", k + 1)
          .replace("{all}", n)
          .replace("{text}", art[k].dataset.b);
      if (!TENANG && dekat) {
        const t = performance.now(),
          m = ar || !sendiri ? 1 : Math.min(3, beda);
        for (let j = 0; j < m; j++) daun.push({ t: t + j * 130, l: 1050, a: maju });
        hidupkan();
      }
      jalan();
    }
    function rupa() {
      tb.forEach((x, j) => {
        x.setAttribute("aria-selected", j === k);
        x.tabIndex = j === k ? 0 : -1;
        ik[j].classList.toggle("pilih", j === k);
      });
      tombol.href = $("a", art[k]).href;
      tombol.textContent = art[k].dataset.tombol;
      tombol.setAttribute("aria-describedby", art[k].id);
      if (ruas[k]) lr.setAttribute("d", ruas[k]);
    }
    const geserKe = (a) => ganti((k + a + n) % n, 1, a);
    rupa();
    tb.forEach((x, j) =>
      W.on(x, "click", () => {
        if (!seret) ganti(j, 1);
      }),
    );
    W.on(arah[0], "click", () => geserKe(-1));
    W.on(arah[1], "click", () => geserKe(1));
    W.on(el, "keydown", (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const a = { ArrowRight: 1, ArrowLeft: -1 }[e.key],
        u = { Home: 0, End: n - 1 }[e.key];
      if (a) geserKe(a);
      else if (u != null && e.target.closest(".pilih-ilmu")) ganti(u, 1);
      else return;
      e.preventDefault();
      if (e.target.closest(".pilih-ilmu")) tb[k].focus();
    });
    /* a finger to the side */
    let xa = null,
      ya = 0,
      seret = false;
    W.on(el, "pointerdown", (e) => {
      xa = e.pointerType === "mouse" ? null : e.clientX;
      ya = e.clientY;
    });
    W.on(el, "pointerup", (e) => {
      if (xa === null) return;
      const d = e.clientX - xa;
      xa = null;
      if (Math.abs(d) > 44 && Math.abs(d) > 1.5 * Math.abs(e.clientY - ya)) {
        seret = true;
        W.setTimeout(() => {
          seret = false;
        }, 80);
        geserKe(d < 0 ? 1 : -1);
      }
    });
    W.on(
      el,
      "click",
      (e) => {
        if (seret) e.preventDefault();
      },
      true,
    );
    /* It waits while the pointer or the focus is here; somebody who chose is left alone until this part has gone by. */
    let diAtas = false,
      fokus = false;
    const cek = () => {
      const v = diAtas || fokus;
      if (v !== tahan) {
        tahan = v;
        jalan();
      }
    };
    W.on(el, "pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        diAtas = true;
        cek();
      }
    });
    W.on(el, "pointerleave", () => {
      diAtas = false;
      cek();
    });
    W.on(el, "focusin", (e) => {
      fokus = e.target.matches(":focus-visible");
      cek();
    });
    W.on(el, "focusout", () => {
      fokus = false;
      cek();
    });
    W.on(document, "visibilitychange", () => {
      jalan();
      hidupkan();
    });
    if (window.IntersectionObserver)
      new W.IntersectionObserver(
        (e) => {
          const v = e[e.length - 1].isIntersecting;
          if (v === dekat) return;
          dekat = v;
          if (!v) {
            pilihSendiri = false;
            daun = [];
            gambarDaun(performance.now());
          }
          jalan();
          hidupkan();
        },
        { rootMargin: "-22% 0px -22% 0px" },
      ).observe(el);
  });
}
