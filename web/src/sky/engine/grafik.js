/* Graphs one can touch, one form for all pages (`W.Grafik`, styles/grafik.css):
   hari(el, { hari: ["2026-12-22", …], seri: [{ n, v: […] }], biasa, sementara, satuan, pilih, tinggi: [laptop, phone],
     onPilih, onHari })  →  { atur(seri, biasa, tulis), pilih(i), biasa(b) }        day after day, one band or many
     no days: label: ["5–12 Nov", …]; other numbers: tulis: (v) => persen(v) + "%"
   nada(el, { data: { semua: { positif, netral, negatif }, … }, kini, satuan, biasa: { negatif: 40.3 }, klik })  →  { ke(k | {…}) }
   sinar(el, { isi: [{ n, v, u, k: "small line" }], satuan, klik, tulis })  →  { atur(isi) }                 lengths side by side
   naik(el, { titik: [[x, percent], …], ujung, kini, skala: […], satuanX, dari, onGeser(x, p), onTarik(x) })
     →  { ke(x), x, nilai(x) }                                     one line from zero with a bead one can pull
   saklar(el, [["semua", "Semua"], …], (k) => …, { nama, kini })                                a row of choices
   All: draw themselves once when they come into view, answer pointer, finger and arrow keys, have a real table for
   screen readers, and stand still with reduced motion. */
export function grafik(W) {
  const D = document,
    TENANG = matchMedia("(prefers-reduced-motion:reduce)").matches,
    NS = "http://www.w3.org/2000/svg";
  const angka = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "."),
    persen = (v) => (Math.round(v * 10) / 10).toString().replace(".", ","),
    jepit = (v, a, b) => Math.min(b, Math.max(a, v));
  const E = (t, k, i) => {
    const e = D.createElement(t);
    if (k) e.className = k;
    if (i != null) e.textContent = i;
    return e;
  };
  const V = (t, a) => {
    const e = D.createElementNS(NS, t);
    for (const k in a || {}) e.setAttribute(k, a[k]);
    return e;
  };
  const HR = ["Ahad", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
    BL = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const tgl = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return { h: HR[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], d, b: BL[m - 1] };
  };
  /* one movement: from the present state to the new one */
  function Gerak(pasang) {
    let id = 0,
      kini = 1;
    return {
      get kini() {
        return kini;
      },
      ke(lama, f) {
        cancelAnimationFrame(id);
        if (TENANG || D.hidden || lama <= 0) {
          kini = 1;
          f(1);
          return;
        }
        const t0 = performance.now();
        kini = 0;
        const g = (t) => {
          const u = jepit((t - t0) / lama, 0, 1);
          kini = u;
          f(u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
          if (u < 1) id = W.requestAnimationFrame(g);
        };
        id = W.requestAnimationFrame(g);
      },
    };
  }
  function saatTerlihat(el, f) {
    let sudah = false;
    const g = () => {
      if (sudah) return;
      sudah = true;
      f();
    };
    if (TENANG || !W.IntersectionObserver) {
      g();
      return;
    }
    const o = new W.IntersectionObserver(
      (e) => {
        if (e.some((x) => x.isIntersecting)) {
          o.disconnect();
          g();
        }
      },
      { threshold: 0.3 },
    );
    o.observe(el);
  }
  function saatUkuran(el, f) {
    let w = 0;
    const g = () => {
      const b = Math.round(el.clientWidth);
      if (b && b !== w) {
        w = b;
        f(b);
      }
    };
    g();
    if (W.ResizeObserver) new W.ResizeObserver(g).observe(el);
    else W.on(window, "resize", g);
  }
  /* a curve that never goes past its numbers (monotone), from left to right */
  function lengkung(P) {
    const n = P.length;
    if (n < 2) return "";
    const m = [],
      d = [];
    for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0] || 1));
    for (let i = 0; i < n; i++)
      m.push(
        i === 0
          ? d[0]
          : i === n - 1
            ? d[n - 2]
            : d[i - 1] * d[i] <= 0
              ? 0
              : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]),
      );
    let s = "";
    for (let i = 0; i < n - 1; i++) {
      const h = (P[i + 1][0] - P[i][0]) / 3;
      s += `C${(P[i][0] + h).toFixed(1)} ${(P[i][1] + m[i] * h).toFixed(1)} ${(P[i + 1][0] - h).toFixed(1)} ${(P[i + 1][1] - m[i + 1] * h).toFixed(1)} ${P[i + 1][0].toFixed(1)} ${P[i + 1][1].toFixed(1)}`;
    }
    return s;
  }
  const garis = (P) => "M" + P[0].map((v) => v.toFixed(1)).join(" ") + lengkung(P),
    pita = (A, B) => {
      const r = B.slice().reverse();
      return garis(A) + "L" + r[0].map((v) => v.toFixed(1)).join(" ") + lengkung(r) + "Z";
    };
  function tabel(el, judul, kepala, baris) {
    let t = el.querySelector("table.sr");
    if (!t) {
      t = E("table", "sr");
      el.append(t);
    }
    const c = E("caption", "", judul),
      h = E("thead"),
      b = E("tbody"),
      r = E("tr");
    kepala.forEach((k) => {
      const x = E("th", "", k);
      x.scope = "col";
      r.append(x);
    });
    h.append(r);
    baris.forEach((q) => {
      const r = E("tr");
      q.forEach((v, i) => {
        const x = E(i ? "td" : "th", "", v);
        if (!i) x.scope = "row";
        r.append(x);
      });
      b.append(r);
    });
    t.replaceChildren(c, h, b);
  }
  let nomor = 0;

  /* ---------- day after day: a stream of many bands, or one hill on the zero line ---------- */
  function hari(el, o) {
    el.classList.add("grafik", "g-harian");
    const id = "g" + ++nomor,
      H = o.label || o.hari,
      n = H.length,
      hr = o.label
        ? o.label.map((t) => ({ t }))
        : H.map(tgl).map((t) => ({ ...t, t: `${t.h} ${t.d} ${t.b}` })),
      sat = o.satuan || "unggahan",
      banyak = o.seri.length > 1;
    let S = o.seri,
      w = 0,
      h = 0,
      pil = o.pilih != null ? o.pilih : banyak ? -1 : 0,
      hk = -1,
      sorot = -1,
      B = o.biasa || null,
      siap = false,
      tl = o.tulis || angka;
    const bd = E("div", "bidang"),
      svg = V("svg", { "aria-hidden": "true" }),
      df = V("defs"),
      gp = V("g"),
      nol = V("line", { class: "g-nol" }),
      bi = V("path", { class: "g-biasa" }),
      bk = V("path", { class: "g-bukit" }),
      vl = V("line", { class: "g-garis" }),
      ttk = V("circle", { r: 6, class: "g-ttk" }),
      sb = E("p", "g-sebut"),
      kh = E("div", "g-hari"),
      lb = E("div"),
      nl = E("div"),
      ucap = E("p", "sr");
    ucap.setAttribute("aria-live", "polite");
    bd.tabIndex = 0;
    bd.setAttribute("role", "group");
    bd.setAttribute(
      "aria-label",
      (el.getAttribute("aria-label") || "Grafik") +
        ". Panah kiri dan kanan: " +
        (o.label ? "pekan" : "hari") +
        (banyak ? ". Panah atas dan bawah: topik. Enter: ikuti topik itu." : "."),
    );
    const smt = o.sementara || 0;
    df.innerHTML = `<linearGradient id="${id}-m" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".10" stop-color="#b4b4b4"/><stop offset="1" stop-color="#8c8c8c"/></linearGradient><mask id="${id}-k" maskUnits="userSpaceOnUse"><rect fill="#fff"/><rect fill="url(#${id}-m)"/></mask><linearGradient id="${id}-b" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:var(--h);stop-opacity:.72"/><stop offset=".55" style="stop-color:var(--h);stop-opacity:.24"/><stop offset="1" style="stop-color:var(--h);stop-opacity:.02"/></linearGradient><clipPath id="${id}-c"><rect x="-20" y="-60" height="2000" width="0"/></clipPath>`;
    gp.setAttribute("mask", `url(#${id}-k)`);
    const isi = V("g", { "clip-path": `url(#${id}-c)` });
    gp.append(bk);
    isi.append(gp, bi);
    svg.append(df, isi, nol, vl, ttk);
    ttk.style.opacity = 0;
    ttk.style.fill = "var(--h)";
    bd.append(svg, lb, nl, sb);
    el.append(bd, kh, ucap);
    hr.forEach((t, i) =>
      kh.append(E("span", "", o.label ? t.t : `${t.h} ${t.d}${i === 0 || t.d === 1 ? " " + t.b : ""}`)),
    );
    /* colours of the bands: the seven largest have their own (--s1 … --s7 in grafik.css; neighbours pass the test for colour blindness), the others are clear glass */
    const pt = [],
      wr = [],
      tp = [],
      gd = [];
    let urut = [],
      g = Gerak(),
      dari = null,
      ke = null,
      kini = null;
    function susunan() {
      urut = S.map((s, i) => [i, s.v.reduce((a, b) => a + b, 0)])
        .sort((a, b) => b[1] - a[1])
        .map((x) => x[0]);
      const atas = [],
        bawah = [];
      let a = 0,
        b = 0;
      urut.forEach((i) => {
        const t = S[i].v.reduce((x, y) => x + y, 0);
        if (a <= b) {
          atas.unshift(i);
          a += t;
        } else {
          bawah.push(i);
          b += t;
        }
      });
      return atas.concat(bawah);
    }
    const tumpuk = susunan();
    S.forEach((s, i) => {
      const p = V("path", { class: "g-pita", "data-i": i }),
        r = urut.indexOf(i);
      wr[i] = !banyak ? "var(--h)" : r < 7 ? `var(--s${r + 1})` : "var(--s8)";
      if (banyak && r < 7) {
        const q = V("linearGradient", {
          id: `${id}-p${i}`,
          gradientUnits: "userSpaceOnUse",
          x1: 0,
          y1: 0,
          x2: 100,
          y2: 0,
        });
        q.innerHTML = `<stop offset="0" style="stop-color:color-mix(in oklab,${wr[i]} 80%,#000)"/><stop offset=".42" style="stop-color:${wr[i]}"/><stop offset="1" style="stop-color:color-mix(in oklab,${wr[i]} 84%,#fff)"/>`;
        df.append(q);
        gd.push(q);
        p.style.fill = `url(#${id}-p${i})`;
      } else p.style.fill = banyak ? wr[i] : `url(#${id}-b)`;
      pt.push(p);
      const te = V("path", { class: r < 7 ? "g-tepi" : "g-tepi g-tipis" });
      if (r < 7) te.style.stroke = `color-mix(in oklab,${wr[i]} 38%,#fff)`;
      tp.push(te);
      gp.insertBefore(p, bk);
      if (banyak) gp.insertBefore(te, bk);
      const l = E("span", "g-label", s.n);
      l.style.opacity = 0;
      l.style.color = `var(--st${r + 1})`;
      lb.append(l);
    });
    for (let k = 0; k < n; k++) {
      const b = E("span", "g-nilai");
      b.style.opacity = 0;
      nl.append(b);
    }
    const X = (k) => (w * (k + 0.5)) / n,
      total = (k) => S.reduce((a, s) => a + s.v[k], 0);
    /* the state: for each series [top[], bottom[], visible] */
    let dasar = 0,
      skala = 1;
    function target() {
      const m = Math.max(1, ...H.map((_, k) => total(k))),
        Q = [];
      if (pil < 0) {
        const ks = (h - 12) / m,
          y = H.map((_, k) => h / 2 - (total(k) * ks) / 2);
        tumpuk.forEach((i) => {
          const a = [],
            b = [];
          for (let k = 0; k < n; k++) {
            a.push(y[k]);
            y[k] += S[i].v[k] * ks;
            b.push(y[k]);
          }
          Q[i] = [a, b, 1];
        });
        skala = ks;
        dasar = h;
      } else {
        const mx = Math.max(1, ...S[pil].v, ...(B || [0])),
          ks = (h - 62) / mx;
        dasar = h - 1;
        skala = ks;
        S.forEach((s, i) => {
          Q[i] = [
            H.map((_, k) => dasar - (i === pil ? s.v[k] * ks : 0)),
            H.map(() => dasar),
            i === pil ? 1 : 0,
          ];
        });
      }
      return Q;
    }
    function lukis() {
      S.forEach((s, i) => {
        const [a, b, t] = kini[i],
          tipis = pil < 0 ? (urut.indexOf(i) < 7 ? 1.1 : 0.7) : 0;
        pt[i].setAttribute(
          "d",
          pita(
            ujung(a.map((y, k) => Math.min(y + tipis, (y + b[k]) / 2))),
            ujung(b.map((y, k) => Math.max(y - tipis, (y + a[k]) / 2))),
          ),
        );
        pt[i].style.opacity = t * (pil >= 0 ? (banyak ? 0.8 : 1) : sorot >= 0 && sorot !== i ? 0.3 : 1);
        if (banyak) {
          tp[i].setAttribute("d", garis(ujung(a.map((y, k) => Math.min(y + tipis, (y + b[k]) / 2)))));
          tp[i].style.opacity = pil >= 0 ? 0 : t * (sorot >= 0 && sorot !== i ? 0.25 : 1);
        }
        pt[i].style.pointerEvents = t > 0.5 && banyak ? "" : "none";
      });
      if (pil >= 0) {
        bk.setAttribute("d", garis(ujung(kini[pil][0])));
        if (banyak) {
          bk.style.stroke = `color-mix(in srgb,${wr[pil]} 55%,#fff)`;
          ttk.style.fill = wr[pil];
        }
      }
    }
    const ujung = (a) =>
      [[0, a[0] + (a[0] - a[1]) * 0]].concat(
        a.map((y, k) => [X(k), y]),
        [[w, a[n - 1]]],
      );
    function gerak(lama) {
      const T = target();
      if (!kini || !kini.length) kini = T.map((q) => [q[0].slice(), q[1].slice(), q[2]]);
      dari = kini.map((q) => [q[0].slice(), q[1].slice(), q[2]]);
      ke = T;
      const nb = pil >= 0,
        y0n = nb ? 1 : 0,
        bk0 = +bk.style.opacity || 0,
        nn = +nol.style.opacity || 0;
      nol.setAttribute("y1", h);
      nol.setAttribute("y2", h);
      label(false);
      g.ke(lama, (u) => {
        kini = ke.map((q, i) => [
          q[0].map((y, k) => dari[i][0][k] + (y - dari[i][0][k]) * u),
          q[1].map((y, k) => dari[i][1][k] + (y - dari[i][1][k]) * u),
          dari[i][2] + (q[2] - dari[i][2]) * u,
        ]);
        bk.style.opacity = bk0 + (y0n - bk0) * u;
        nol.style.opacity = nn + ((nb ? 0.62 : 0) - nn) * u;
        lukis();
        if (u === 1) {
          label(true);
          if (hk >= 0) tunjuk(hk, sorot);
        }
      });
      biasa();
    }
    function biasa() {
      if (B && pil >= 0) {
        bi.setAttribute("d", garis(ujung(B.map((v) => dasar - v * skala))));
        bi.style.opacity = 1;
      } else bi.style.opacity = 0;
    }
    /* names inside the bands: only the six largest, and only when the whole name fits into its band before the hatched day: one line, two lines, or its first word; numbers on each top when there is one band */
    const lega = (i, l, lw) => {
      const [a, b] = ke[i],
        lj = w / n,
        akhir = (w * (n - smt)) / n - 8,
        z = [-1, 0, 0];
      for (let x = lw / 2 + 8; x <= akhir - lw / 2; x += 5) {
        let at = -1e9,
          bw = 1e9;
        for (let q = 0; q <= 10; q++) {
          const v = jepit((x - lw / 2 + (lw * q) / 10) / lj - 0.5, 0, n - 1),
            p = Math.floor(v),
            r = Math.min(n - 1, p + 1),
            u = v - p;
          at = Math.max(at, a[p] + (a[r] - a[p]) * u);
          bw = Math.min(bw, b[p] + (b[r] - b[p]) * u);
        }
        if (bw - at > z[0]) {
          z[0] = bw - at;
          z[1] = x;
          z[2] = (at + bw) / 2;
        }
      }
      return z;
    };
    const duaBaris = (t) => {
      const k = t.split(" ");
      let m = null;
      for (let i = 1; i < k.length; i++) {
        const a = k.slice(0, i).join(" "),
          b = k.slice(i).join(" "),
          d = Math.abs(a.length - b.length);
        if (!m || d < m[0]) m = [d, a + "\n" + b];
      }
      return m && m[1];
    };
    function label(t) {
      [...lb.children].forEach((l, i) => {
        l.style.opacity = 0;
        if (!t || pil >= 0 || !siap || !w || urut.indexOf(i) > 5) return;
        const nm = S[i].n,
          bagi = duaBaris(nm),
          depan = nm.split(/,| dan | di /)[0],
          C = [
            [nm, 1],
            [bagi, 2],
            [depan, 1],
          ].filter((c) => c[0]);
        for (const [tx, br] of C) {
          l.textContent = tx;
          for (const f of [18, 16.5, 15, 14]) {
            l.style.fontSize = f + "px";
            const [z, x, y] = lega(i, l, l.offsetWidth);
            if (z < br * f * 1.14 + 5) continue;
            l.style.translate = `${x - l.offsetWidth / 2}px ${y - l.offsetHeight / 2}px`;
            l.style.opacity = 1;
            return;
          }
        }
      });
      [...nl.children].forEach((b, k) => {
        if (!t || pil < 0 || !siap) {
          b.style.opacity = 0;
          return;
        }
        b.textContent = tl(S[pil].v[k]);
        b.style.left = X(k) + "px";
        b.style.top = dasar - S[pil].v[k] * skala - 9 + "px";
        b.style.opacity = 1;
      });
    }
    function tunjuk(k, i) {
      if (!kini) return;
      hk = k;
      sorot = i;
      el.classList.toggle("ada-hari", k >= 0);
      [...kh.children].forEach((e, j) => e.classList.toggle("kini", j === k));
      lb.style.opacity = k >= 0 && pil < 0 ? 0 : 1;
      if (k < 0) {
        ttk.style.opacity = sb.style.opacity = 0;
        lukis();
        namai();
        if (o.onHari) o.onHari(-1);
        return;
      }
      const x = X(k),
        s = pil >= 0 ? S[pil] : i >= 0 ? S[i] : null,
        v = s ? s.v[k] : total(k);
      vl.setAttribute("x1", x);
      vl.setAttribute("x2", x);
      vl.setAttribute("y1", pil >= 0 ? dasar - v * skala + 7 : 0);
      vl.setAttribute("y2", h);
      if (pil >= 0) {
        ttk.setAttribute("cx", x);
        ttk.setAttribute("cy", dasar - v * skala);
        ttk.style.opacity = 1;
      } else ttk.style.opacity = 0;
      const t = hr[k].t;
      bacaan(k, s, v);
      if (s && pil < 0 && kini[i][1][k] - kini[i][0][k] >= 19) {
        sb.textContent = angka(v);
        sb.style.color = `var(--st${urut.indexOf(i) + 1},#fff)`;
        sb.style.translate = `calc(${x}px + ${x > w * 0.86 ? "-9px - 100%" : "9px"}) calc(${(kini[i][0][k] + kini[i][1][k]) / 2}px - 50%)`;
        sb.style.opacity = 1;
      } else sb.style.opacity = 0;
      ucap.textContent = `${t}: ${tl(v)} ${sat}${s && banyak ? ", " + s.n : ""}`;
      lukis();
      if (o.onHari) o.onHari(k, pil >= 0 ? pil : i);
    }
    const kena = (x, y) => {
      if (!kini) return [-1, -1];
      const k = jepit(Math.floor((x / w) * n), 0, n - 1);
      if (pil >= 0) return [k, -1];
      let j = -1;
      const u = jepit((x / w) * n - 0.5, 0, n - 1),
        a = Math.floor(u),
        b = Math.min(n - 1, a + 1),
        f = u - a;
      S.forEach((_, i) => {
        const at = kini[i][0][a] * (1 - f) + kini[i][0][b] * f,
          bw = kini[i][1][a] * (1 - f) + kini[i][1][b] * f;
        if (y >= at && y < bw) j = i;
      });
      return [k, j];
    };
    let tekan = null;
    const letak = (e) => {
      const r = bd.getBoundingClientRect();
      return kena(e.clientX - r.left, e.clientY - r.top);
    };
    W.on(bd, "pointermove", (e) => {
      if (e.pointerType !== "mouse" && !tekan) return;
      if (tekan && Math.abs(e.clientX - tekan[0]) > 8) tekan[2] = 1;
      tunjuk(...letak(e));
    });
    W.on(bd, "pointerdown", (e) => {
      tekan = [e.clientX, e.clientY, 0];
      if (e.pointerType !== "mouse") tunjuk(...letak(e));
    });
    W.on(window, "pointerup", () => {
      W.setTimeout(() => {
        tekan = null;
      }, 0);
    });
    W.on(window, "pointercancel", () => {
      tekan = null;
    });
    W.on(bd, "pointerleave", (e) => {
      if (e.pointerType === "mouse") tunjuk(-1, -1);
    });
    W.on(bd, "click", (e) => {
      if (tekan && tekan[2]) return;
      const [k, i] = letak(e);
      if (pil < 0 && i >= 0) {
        pilih(i);
        tunjuk(k, -1);
      } else if (banyak && pil >= 0) {
        /* tapped again: all of them are back */
        pilih(-1);
        tunjuk(-1, -1);
      }
    });
    W.on(bd, "keydown", (e) => {
      const a = e.key;
      if (a === "ArrowRight" || a === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        tunjuk(
          jepit((hk < 0 ? (a === "ArrowRight" ? -1 : n) : hk) + (a === "ArrowRight" ? 1 : -1), 0, n - 1),
          sorot,
        );
      } else if (banyak && pil < 0 && (a === "ArrowDown" || a === "ArrowUp")) {
        e.preventDefault();
        const p = tumpuk.indexOf(sorot);
        tunjuk(hk < 0 ? 0 : hk, tumpuk[jepit(p + (a === "ArrowDown" ? 1 : -1), 0, tumpuk.length - 1)]);
      } else if (a === "Enter" && pil < 0 && sorot >= 0) {
        e.preventDefault();
        pilih(sorot);
      } else if (a === "Escape" && banyak && pil >= 0) {
        e.preventDefault();
        e.stopPropagation();
        pilih(-1);
      }
    });
    W.on(bd, "blur", () => tunjuk(-1, -1));
    /* the row with the name: from one topic to the next */
    let nm = null,
      balik = null;
    if (banyak) {
      const b = E("div", "g-pilih"),
        P = (d, t, k) => {
          const x = E("button", "geser");
          x.type = "button";
          x.setAttribute("aria-label", t);
          x.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="${d}"/></svg>`;
          W.on(x, "click", () => {
            const p = urut.indexOf(pil),
              m = urut.length;
            pilih(k > 0 ? (p >= m - 1 ? -1 : urut[p + 1]) : p < 0 ? urut[m - 1] : p === 0 ? -1 : urut[p - 1]);
          });
          return x;
        };
      nm = E("p", "nama-g");
      b.append(
        P("M30 9.5 17 24l13 14.5", "Topik sebelumnya", -1),
        nm,
        P("M18 9.5 31 24 18 38.5", "Topik berikutnya", 1),
      );
      balik = lepas(o.kembali || "Tampilkan semua topik", () => {
        pilih(-1);
        bd.focus({ preventScroll: true });
        tunjuk(-1, -1);
      });
      el.append(b, balik.p);
    }
    function bacaan(k, s, v) {
      if (nm)
        nm.replaceChildren(
          E("b", "", pil >= 0 ? S[pil].n : s ? s.n : "Semua topik"),
          E("small", "", `${angka(v)} ${sat}, ${hr[k].t}`),
        );
    }
    function namai() {
      if (!nm) return;
      if (pil < 0)
        nm.replaceChildren(
          E("b", "", o.semua || "Semua topik"),
          E("small", "", o.ajakan || "Klik satu pita"),
        );
      else
        nm.replaceChildren(
          E("b", "", S[pil].n),
          E("small", "", angka(S[pil].v.reduce((a, b) => a + b, 0)) + " " + sat),
        );
    }
    function pilih(i) {
      pil = i;
      sorot = -1;
      namai();
      if (balik) balik.tampak(i >= 0);
      if (nm) ucap.textContent = nm.textContent;
      gerak(750);
      if (hk >= 0) el.classList.remove("ada-hari");
      if (o.onPilih) o.onPilih(i);
    }
    function data() {
      tabel(
        el,
        el.getAttribute("aria-label") || "Per hari",
        ["", ...hr.map((t) => t.t)],
        S.map((s) => [s.n, ...s.v.map(tl)]),
      );
    }
    saatUkuran(bd, (b) => {
      w = b;
      const t = o.tinggi || (banyak ? [430, 380] : [230, 200]);
      h = innerWidth < 760 ? t[1] : t[0];
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.style.height = h + "px";
      nol.setAttribute("x1", 0);
      nol.setAttribute("x2", w);
      const kotak = (e, x, y, l, t) => {
          e.setAttribute("x", x);
          e.setAttribute("y", y);
          e.setAttribute("width", l);
          e.setAttribute("height", t);
        },
        [q1, q2] = df.querySelectorAll("mask rect"),
        xs = (w * (n - smt)) / n;
      gd.forEach((q) => q.setAttribute("x2", w));
      kotak(df.querySelector("mask"), -20, -20, w + 40, h + 40);
      kotak(q1, 0, -20, xs, h + 40);
      kotak(q2, xs, -20, w - xs, h + 40);
      if (siap) df.querySelector("clipPath rect").setAttribute("width", w + 40);
      kini = null;
      gerak(0);
      if (hk >= 0) tunjuk(hk, sorot);
    });
    namai();
    data();
    const potong = df.querySelector("clipPath rect"),
      g2 = Gerak();
    saatTerlihat(bd, () => {
      siap = true;
      g2.ke(1700, (u) => {
        potong.setAttribute("width", (w + 40) * u);
        if (u === 1) {
          label(true);
        }
      });
    });
    return {
      atur(s, b, t) {
        S = s;
        if (b !== undefined) B = b;
        if (t) tl = t;
        namai();
        data();
        gerak(750);
      },
      biasa(b) {
        B = b;
        gerak(750);
      },
      pilih,
      get dipilih() {
        return pil;
      },
    };
  }

  /* the way back from a part that was tapped: under the graph, seen only while one is chosen; its place is always there */
  function lepas(teks, klik) {
    const p = E("p", "g-lepas"),
      b = E("button", "taut");
    b.type = "button";
    b.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg>';
    b.append(teks);
    b.hidden = true;
    W.on(b, "click", klik);
    p.append(b);
    return { p, tampak: (ya) => (b.hidden = !ya) };
  }

  /* ---------- tone: negative on the left, neutral in the middle, positive on the right, their widths exact ---------- */
  const N3 = ["negatif", "netral", "positif"],
    NM = { negatif: "Negatif", netral: "Netral", positif: "Positif" };
  function nada(el, o) {
    el.classList.add("grafik", "g-nada");
    const id = "g" + ++nomor,
      sat = o.satuan || "berita dan video",
      tb = o.tebal || [34, 26];
    let d = null,
      w = 0,
      L = [0, 0, 0],
      K = [0, 0, 0],
      dipilih = null,
      siap = false;
    const g = Gerak();
    const bd = E("div", "bidang"),
      svg = V("svg", { "aria-hidden": "true" }),
      df = V("defs"),
      kt = E("div", "g-ket"),
      ucap = E("p", "sr");
    ucap.setAttribute("aria-live", "polite");
    df.innerHTML = `<linearGradient id="${id}-g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".16" stop-color="#fff" stop-opacity=".62"/><stop offset=".40" stop-color="#fff" stop-opacity=".06"/><stop offset=".62" stop-color="#001a55" stop-opacity=".10"/><stop offset="1" stop-color="#001a55" stop-opacity=".42"/></linearGradient><clipPath id="${id}-c"><rect/></clipPath>`;
    const gb = N3.map((k) => {
        const q = V("g", { class: "bagian-n", "clip-path": `url(#${id}-c)` }),
          r = V("rect", { rx: 3 });
        r.style.fill = `var(--${k})`;
        q.append(r);
        svg.append(q);
        return [q, r];
      }),
      nol = V("line", { class: "g-nol" }),
      bs = V("g"),
      kc = V("rect", { fill: `url(#${id}-g)` }),
      klip = df.querySelector("clipPath rect");
    kc.style.pointerEvents = "none";
    svg.prepend(df);
    svg.append(kc, nol, bs);
    bd.append(svg);
    const balik = o.klik
      ? lepas(o.kembali || "Tampilkan semua", () => {
          const b = tb3[N3.indexOf(dipilih)];
          klik(dipilih);
          if (b) b.focus({ preventScroll: true });
        })
      : null;
    el.append(bd, kt, ...(balik ? [balik.p] : []), ucap);
    const tb3 = N3.map((k, i) => {
      const b = E("button");
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.append(E("b"), E("span", "", NM[k]));
      W.on(b, "click", () => klik(k));
      W.on(b, "pointerenter", () => terang(i));
      W.on(b, "pointerleave", () => terang(-1));
      W.on(b, "focus", () => terang(i));
      W.on(b, "blur", () => terang(-1));
      kt.append(b);
      W.on(gb[i][0], "click", () => klik(k));
      W.on(gb[i][0], "pointerenter", () => terang(i));
      W.on(gb[i][0], "pointerleave", () => terang(-1));
      return b;
    });
    const jml = () => N3.reduce((a, k) => a + d[k], 0) || 1;
    let tunj = -1;
    function terang(i) {
      tunj = i;
      gb.forEach(([, r], j) => {
        r.style.opacity = (i < 0 && !dipilih) || i === j || dipilih === N3[j] ? 1 : 0.5;
      });
      tulis();
    }
    /* shows this part as the chosen one (null: none of them), without calling o.klik */
    function pilih(k) {
      dipilih = k || null;
      tb3.forEach((b, i) => b.setAttribute("aria-pressed", N3[i] === dipilih));
      if (balik) balik.tampak(!!dipilih);
      terang(-1);
    }
    function klik(k) {
      pilih(dipilih === k ? null : k);
      const j = jml();
      ucap.textContent = `${NM[k]}: ${angka(d[k])} dari ${angka(j)} ${sat}`;
      if (o.klik) o.klik(dipilih);
    }
    /* below each part its percentage; pointed at or tapped: the exact number */
    function tulis() {
      const j = jml();
      tb3.forEach((b, i) => {
        const k = N3[i],
          s = tunj === i || dipilih === k;
        b.firstChild.textContent = s ? angka(d[k]) : persen((d[k] / j) * 100) + "%";
        b.lastChild.textContent = NM[k];
        b.setAttribute("aria-label", `${NM[k]}, ${persen((d[k] / j) * 100)} persen, ${angka(d[k])} ${sat}`);
      });
      letak();
    }
    function letak() {
      if (!w) return;
      const lb = tb3.map((b) => b.offsetWidth),
        x = [];
      let a = 0;
      tb3.forEach((b, i) => {
        x[i] = jepit(a + K[i] / 2 - lb[i] / 2, 0, w - lb[i]);
        a += K[i];
      });
      for (let i = 1; i < 3; i++) x[i] = Math.max(x[i], x[i - 1] + lb[i - 1] + 10);
      if (x[2] + lb[2] > w) {
        x[2] = w - lb[2];
        for (let i = 1; i >= 0; i--) x[i] = Math.min(x[i], x[i + 1] - lb[i] - 10);
      }
      tb3.forEach((b, i) => {
        b.style.translate = x[i] + "px 0";
      });
    }
    function lukis() {
      const t = innerWidth < 760 ? tb[1] : tb[0],
        ats = o.biasa ? 34 : 4,
        sm = K[0] + K[1] + K[2];
      for (const e of [klip, kc]) {
        e.setAttribute("x", 0);
        e.setAttribute("y", ats);
        e.setAttribute("width", Math.max(0, sm));
        e.setAttribute("height", t);
        e.setAttribute("rx", t / 2);
      }
      let a = 0;
      gb.forEach(([, r], i) => {
        r.setAttribute("x", a + (i ? 1.5 : 0));
        r.setAttribute("width", Math.max(0, K[i] - (i === 1 ? 3 : 1.5)));
        r.setAttribute("y", ats);
        r.setAttribute("height", t);
        a += K[i];
      });
      letak();
    }
    function ke(k) {
      d = typeof k === "string" ? o.data[k] : k;
      const j = jml(),
        T = N3.map((q) => (d[q] / j) * w);
      L = K.slice();
      tulis();
      tabel(
        el,
        el.getAttribute("aria-label") || "Nada",
        ["Nada", "Jumlah", "Persen"],
        N3.map((q) => [NM[q], angka(d[q]), persen((d[q] / j) * 100) + "%"]),
      );
      const dt = !siap ? 0 : 800;
      if (!siap) {
        return;
      }
      g.ke(dt, (u) => {
        K = T.map((v, i) => L[i] + (v - L[i]) * u);
        lukis();
      });
    }
    function garisBiasa() {
      bs.replaceChildren();
      if (!o.biasa) return;
      const x = (o.biasa.negatif / 100) * w,
        t = innerWidth < 760 ? tb[1] : tb[0],
        y1 = 34 + t;
      bs.append(V("line", { x1: x, x2: x, y1: 24, y2: y1 + 8, class: "g-nol" }));
      const q = V("text", { x: x, y: 16, "text-anchor": "middle" });
      q.textContent = "biasanya " + persen(o.biasa.negatif) + "%";
      bs.append(q);
      bs.style.opacity = 1;
    }
    saatUkuran(bd, (b) => {
      w = b;
      const t = innerWidth < 760 ? tb[1] : tb[0],
        tg = t + (o.biasa ? 34 : 4) + 10;
      svg.setAttribute("viewBox", `0 0 ${w} ${tg}`);
      svg.style.height = tg + "px";
      kt.classList.toggle("dekat-dekat", w < 420);
      nol.setAttribute("x1", 0);
      nol.setAttribute("x2", w);
      nol.setAttribute("y1", t * 0.92);
      nol.setAttribute("y2", t * 0.92);
      nol.style.opacity = 0;
      garisBiasa();
      if (d) {
        K = N3.map((q) => (d[q] / jml()) * w);
        if (!siap) K = K.map(() => 0);
        lukis();
        tulis();
      }
    });
    ke(o.kini || Object.keys(o.data)[0]);
    saatTerlihat(bd, () => {
      siap = true;
      const j = jml(),
        T = N3.map((q) => (d[q] / j) * w);
      g.ke(1400, (u) => {
        K = T.map((v) => v * u);
        lukis();
      });
    });
    return {
      ke,
      pilih,
      get dipilih() {
        return dipilih;
      },
    };
  }
  /* ---------- rays: the length is the number ---------- */
  function sinar(el, o) {
    el.classList.add("grafik");
    const ol = E("ul", "g-sinar"),
      sat = o.satuan || "unggahan";
    el.append(ol);
    let siap = false,
      isi = o.isi;
    function atur(a) {
      isi = a;
      const m = Math.max(1, ...a.map((x) => x.v));
      while (ol.children.length > a.length) ol.lastChild.remove();
      a.forEach((x, i) => {
        let li = ol.children[i];
        if (!li || li.dataset.n !== x.n) {
          const b = E(x.u ? "a" : o.klik ? "button" : "div", "isi-s");
          if (x.u) b.href = x.u;
          else if (o.klik) {
            b.type = "button";
            W.on(b, "click", () => o.klik(i));
          }
          const r = E("span", "rel-s");
          r.append(E("i"), E("b"));
          b.append(E("span", "nm-s", x.n), r);
          const l = E("li");
          l.dataset.n = x.n;
          l.append(b);
          if (li) li.replaceWith(l);
          else ol.append(l);
          li = l;
        }
        const b = li.firstChild,
          r = b.lastChild;
        r.style.setProperty("--p", siap ? x.v / m : 0);
        r.lastChild.textContent = (o.tulis || angka)(x.v);
        const nm = b.firstChild;
        if (x.k) {
          if (nm.childNodes.length < 2) nm.append(E("small"));
          nm.lastChild.textContent = x.k;
        }
        b.setAttribute("aria-label", `${x.n}${x.k ? ", " + x.k : ""}, ${(o.tulis || angka)(x.v)} ${sat}`);
      });
    }
    atur(isi);
    saatTerlihat(ol, () => {
      siap = true;
      W.requestAnimationFrame(() => atur(isi));
    });
    return { atur };
  }

  /* ---------- switch ---------- */
  function saklar(el, pil, f, o = {}) {
    const fs = E("fieldset", "saklar"),
      id = "s" + ++nomor,
      m = E("span", "manik");
    m.setAttribute("aria-hidden", "true");
    fs.append(E("legend", "", o.nama || "Pilih"));
    const L = pil.map(([k, n], i) => {
      const l = E("label", "", n),
        r = E("input");
      r.type = "radio";
      r.name = id;
      r.value = k;
      r.checked = o.kini ? o.kini === k : !i;
      W.on(r, "change", () => {
        taruh();
        f(k);
      });
      l.append(r);
      fs.append(l);
      return l;
    });
    fs.append(m);
    el.append(fs);
    const taruh = () => {
      const l = L.find((x) => x.lastChild.checked) || L[0];
      m.style.setProperty("--x", l.offsetLeft + l.offsetWidth / 2 + "px");
    };
    saatUkuran(fs, taruh);
    if (D.fonts) D.fonts.ready.then(taruh);
    return {
      ke(k) {
        const l = L.find((x) => x.lastChild.value === k);
        if (l) {
          l.lastChild.checked = true;
          taruh();
          f(k);
        }
      },
    };
  }
  /* ---------- rise: how much one gets from so many steps. One line from zero, one bead to pull ---------- */
  function naik(el, o) {
    el.classList.add("grafik", "g-naik");
    const T = o.titik,
      U = o.ujung || T[T.length - 1][0],
      id = "g" + ++nomor;
    let w = 0,
      h = 0,
      x = o.kini || T[0][0],
      buka = 0,
      siap = false;
    const g = Gerak(),
      g1 = Gerak();
    const nilai = (v) => {
      let i = 1;
      while (i < T.length - 1 && T[i][0] < v) i++;
      const [a, b] = [T[i - 1], T[i]];
      return a[1] + (b[1] - a[1]) * jepit((v - a[0]) / (b[0] - a[0] || 1), 0, 1);
    };
    const bd = E("div", "bidang"),
      svg = V("svg", { "aria-hidden": "true" }),
      df = V("defs"),
      isi = V("path", { class: "g-luas" }),
      isi2 = V("path", { class: "g-luas terisi", "clip-path": `url(#${id}-k)` }),
      gr = V("path", { class: "g-bukit" }),
      nol = V("line", { class: "g-nol" }),
      penuh = V("line", { class: "g-penuh" }),
      vl = V("line", { class: "g-tarik" }),
      bt = V("g", { class: "g-butir" }),
      tx = E("p", "g-atas"),
      bc = E("p", "g-baca"),
      sk = E("div", "g-skala");
    df.innerHTML = `<clipPath id="${id}-k"><rect x="-4" y="-40" height="900" width="0"/></clipPath><clipPath id="${id}-b"><rect x="-20" y="-40" height="900" width="0"/></clipPath>`;
    bt.append(V("circle", { r: 22, class: "g-sentuh" }), V("circle", { r: 11 }));
    const lp = V("g", { "clip-path": `url(#${id}-b)` });
    lp.append(isi, isi2, gr);
    svg.append(df, penuh, lp, nol, vl, bt);
    bd.append(svg, bc, tx);
    el.append(bd, sk);
    (o.skala || []).forEach((v) => {
      const e = E("span", "", angka(v));
      e.style.left = (v / U) * 100 + "%";
      sk.append(e);
    });
    /* the numbers of the scale never cover each other: on a narrow screen their unit goes first (the bead still says it), then the number before */
    const rapikan = () => {
      const n = [...sk.children],
        z = n[n.length - 1];
      if (!z) return;
      n.forEach((e) => {
        e.hidden = false;
      });
      const t = angka(o.skala[n.length - 1]),
        kiri = (e) => e.getBoundingClientRect().left,
        kanan = (e) => e.getBoundingClientRect().right,
        p = n[n.length - 2];
      z.textContent = o.satuanX ? t + " " + o.satuanX : t;
      if (p && kanan(p) + 12 > kiri(z)) z.textContent = t;
      for (let i = n.length - 1, b = kiri(z); i-- > 0;)
        if (kanan(n[i]) + 8 > b) n[i].hidden = true;
        else b = kiri(n[i]);
    };
    bd.tabIndex = 0;
    for (const [k, v] of [
      ["role", "slider"],
      ["aria-valuemin", T[0][0]],
      ["aria-valuemax", U],
      ["aria-label", el.getAttribute("aria-label") || "Grafik"],
    ])
      bd.setAttribute(k, v);
    const X = (v) => (v / U) * w,
      Y = (p) => h - (p / 100) * (h - 6);
    function lukis() {
      if (!w) return;
      const p = nilai(x),
        a = X(x),
        b = Y(p);
      vl.setAttribute("x1", a);
      vl.setAttribute("x2", a);
      vl.setAttribute("y1", b + 12);
      vl.setAttribute("y2", h);
      bt.setAttribute("transform", `translate(${a.toFixed(1)} ${b.toFixed(1)})`);
      df.querySelector("rect").setAttribute("width", a + 4);
      bt.style.opacity = vl.style.opacity = buka;
      const n = Math.round(x);
      bc.replaceChildren(E("b", "", persen(p) + "%"), E("span", "", o.dari || ""));
      tx.textContent = angka(n) + " " + (o.satuanX || "");
      const lt = tx.offsetWidth;
      tx.style.translate = `${jepit(a - lt * 0.5, -6, w - lt + 6).toFixed(1)}px ${(b - 50).toFixed(1)}px`;
      tx.style.opacity = buka;
      bd.setAttribute("aria-valuenow", n);
      bd.setAttribute("aria-valuetext", `${angka(n)} ${o.satuanX || ""}: ${persen(p)}% ${o.dari || ""}`);
      if (o.onGeser) o.onGeser(n, p);
    }
    const ke = (v, lama = 700) => {
      const a = x,
        b = jepit(Math.round(v), T[0][0], U);
      g.ke(lama, (u) => {
        x = a + (b - a) * u;
        lukis();
      });
    };
    let tarik = false;
    const dari = (e) => {
      const r = bd.getBoundingClientRect(),
        v = ((e.clientX - r.left) / r.width) * U;
      ke(v < 100 ? v : Math.round(v / 10) * 10, 0);
      if (o.onTarik) o.onTarik(Math.round(x));
    };
    W.on(bd, "pointerdown", (e) => {
      if (e.button) return;
      tarik = true;
      if (bd.setPointerCapture)
        try {
          bd.setPointerCapture(e.pointerId);
        } catch (_) {}
      dari(e);
    });
    W.on(bd, "pointermove", (e) => {
      if (tarik) dari(e);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((k) =>
      W.on(bd, k, () => {
        tarik = false;
      }),
    );
    W.on(bd, "keydown", (e) => {
      const d = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 100, PageDown: -100 }[
          e.key
        ],
        z = e.key === "Home" ? T[0][0] : e.key === "End" ? U : d ? x + d : null;
      if (z === null) return;
      e.preventDefault();
      e.stopPropagation();
      ke(z, 160);
      if (o.onTarik) o.onTarik(jepit(Math.round(z), T[0][0], U));
    });
    saatUkuran(bd, (b) => {
      w = b;
      const t = o.tinggi || [300, 210];
      h = innerWidth < 760 ? t[1] : t[0];
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.style.height = h + "px";
      const P = [[0, 0], ...T.filter((q) => q[0] <= U)].map(([a, b]) => [X(a), Y(b)]),
        d = "M" + P.map((q) => q.map((v) => v.toFixed(1)).join(" ")).join("L");
      gr.setAttribute("d", d);
      const l = `${d}L${w} ${h}L0 ${h}Z`;
      isi.setAttribute("d", l);
      isi2.setAttribute("d", l);
      for (const [e, y] of [
        [nol, h],
        [penuh, Y(100)],
      ]) {
        e.setAttribute("x1", 0);
        e.setAttribute("x2", w);
        e.setAttribute("y1", y);
        e.setAttribute("y2", y);
      }
      if (siap) df.lastChild.firstChild.setAttribute("width", w + 40);
      rapikan();
      lukis();
    });
    tabel(
      el,
      el.getAttribute("aria-label") || "Grafik",
      [o.satuanX || "", o.dari || ""],
      (o.skala || []).map((v) => [angka(v), persen(nilai(v)) + "%"]),
    );
    saatTerlihat(bd, () => {
      siap = true;
      g1.ke(1500, (u) => {
        df.lastChild.firstChild.setAttribute("width", (w + 40) * u);
        buka = jepit(u * 3 - 2, 0, 1);
        lukis();
      });
    });
    if (D.fonts) D.fonts.ready.then(lukis);
    return {
      ke,
      get x() {
        return x;
      },
      nilai,
    };
  }
  W.Grafik = {
    hari,
    nada,
    sinar,
    naik,
    saklar,
    angka,
    persen,
    tgl,
    saatTerlihat,
    saatUkuran,
    Gerak,
    lengkung,
    garis,
    pita,
    tabel,
    TENANG,
  };
}
