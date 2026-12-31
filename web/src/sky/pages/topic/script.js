/* One theme (/groups/<theme>). Its hill has a layer for each source, all on the same scale; its object sits on the top of
 * the day one points at and walks along. A tone tapped in the graph chooses what the newspaper below shows (Posts.tsx).
 * `W.data`: see View.tsx. */
import { grafik as graphs } from "@/sky/engine/grafik";

import { placeNames, placeNote } from "./names";

export function start(W) {
  graphs(W);
  const S = W.Situs,
    { $, $$ } = S,
    G = W.Grafik,
    D = document,
    R = W.data,
    kata = R.words;

  W.Ruang.pasang({
    rapat: [4.2, 3.7],
    awan: 1,
    bulanRendah: true,
    /* sun and moon a little nearer to the edge, so that their glare isn't behind the number at the far right */
    bulanDi: (n, tn, w, H) =>
      S.W < 760
        ? n === "siang"
          ? [w * 1.2, tn - H * 0.44]
          : [w * 0.84, tn - H * (n === "malam" ? 0.165 : 0.085)]
        : n === "siang"
          ? [w * 1.12, tn - H * 0.44]
          : n === "pagi"
            ? [w * 1.03, tn - H * 0.07]
            : [w * 0.975, tn - H * (n === "malam" ? 0.2 : 0.1)],
  });
  W.Ruang.tinta($$("#dari, .satu-topik, .ket, h2.gelar"));

  /* ---------- the tone, and the newspaper below it ---------- */
  const nada = $("#nada"),
    semua = $("#semua-nada"),
    NADA = { positif: "positive", netral: "neutral", negatif: "negative" };
  if (nada) {
    G.nada(nada, {
      data: { semua: R.tone },
      kini: "semua",
      satuan: kata.unit,
      klik(k) {
        semua.hidden = !k;
        $("#koran").dispatchEvent(new CustomEvent("dl:tone", { detail: k ? NADA[k] : null }));
      },
    });
    /* the chosen part of the graph is let go of, as if tapped again */
    W.on(semua, "click", () => {
      const b = $('#nada button[aria-pressed="true"]');
      if (b) {
        b.click();
        b.focus({ preventScroll: true });
      }
    });
  }
  /* the bars of the topics grow when they come into view */
  const batang = $("#topik");
  if (batang && !S.TENANG) {
    batang.classList.add("tunggu");
    G.saatTerlihat(batang, () => W.requestAnimationFrame(() => batang.classList.remove("tunggu")));
  }

  /* ---------- the hill ---------- */
  const fg = $("#bukit");
  if (!fg) return;
  const benda = $("#benda"),
    dari = $("#dari"),
    awal = $("#awal"),
    LP = R.layers,
    N = R.days.length,
    SMT = R.growing,
    NS = "http://www.w3.org/2000/svg",
    el = (t, k, i) => {
      const e = D.createElement(t);
      if (k) e.className = k;
      if (i != null) e.textContent = i;
      return e;
    },
    sv = (t, a) => {
      const e = D.createElementNS(NS, t);
      for (const k in a || {}) e.setAttribute(k, a[k]);
      return e;
    };
  let pil = -1, // the layer shown alone; -1: all of them
    hari = -1,
    w = 0,
    h = 0,
    siap = false,
    K = LP.map(() => 1); // how full each layer stands, 0 to 1
  const bd = el("div", "bidang"),
    sg = sv("svg", { "aria-hidden": "true" }),
    df = sv("defs"),
    gl = sv("g", { class: "lp" }),
    nol = sv("line", { class: "lp-nol" }),
    kaki = el("div", "lp-kaki"),
    g = G.Gerak(),
    g2 = G.Gerak();
  /* the days that can still grow: the same colour, hatched */
  df.innerHTML =
    '<pattern id="tp-a" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#8c8c8c"/><rect width="2.2" height="8" fill="#fff"/></pattern>' +
    '<mask id="tp-m" maskUnits="userSpaceOnUse" style="mask-type:luminance"><rect fill="#fff"/><rect fill="url(#tp-a)"/></mask>' +
    '<clipPath id="tp-c"><rect x="0" y="-80" height="900" width="0"/></clipPath>';
  const gm = sv("g", { mask: "url(#tp-m)" }),
    gc = sv("g", { "clip-path": "url(#tp-c)" }),
    warna = (k) => (k === "mainstream" ? "var(--media)" : k === "youtube" ? "var(--youtube)" : "var(--h2)"),
    P = LP.map((l) => {
      const p = sv("path");
      p.style.fill = warna(l.platform);
      gm.append(p);
      return p;
    }),
    Q = LP.map(() => sv("path", { class: "lp-licin" }));
  gc.append(gm, ...Q);
  gl.append(gc);
  sg.append(df, gl, nol);
  const atas = R.days.map(() => el("span", "atas-n")),
    di = LP.map(() => el("span", "di-n")),
    nama = LP.map((l) => {
      const e = el("span", "nama-l", l.name);
      e.style.setProperty("--w-l", warna(l.platform));
      return e;
    });
  bd.append(sg, ...atas, ...di, ...nama);
  bd.tabIndex = 0;
  bd.setAttribute("role", "group");
  bd.setAttribute("aria-label", `${fg.getAttribute("aria-label")}. ${kata.keys}`);
  R.days.forEach((s, i) => {
    const t = G.tgl(s);
    kaki.append(el("span", "", `${t.h} ${t.d}${i || innerWidth < 760 ? "" : " " + t.b}`));
  });
  const belum = el("span", "belum", kata.growing);
  if (SMT) bd.append(belum);
  fg.append(bd, kaki);

  const ada = (i) => pil < 0 || pil === i,
    jml = (k) => LP.reduce((a, l, i) => a + (ada(i) ? l.days[k] : 0), 0),
    semuaHari = R.days.map((_, k) => LP.reduce((a, l) => a + l.days[k], 0)),
    MX = Math.max(1, ...semuaHari),
    X = (k) => (w * (k + 0.5)) / N,
    sk = () => (h - 40) / MX,
    tinggi = (k) => jml(k) * sk(),
    puncak = () => {
      const v = R.days.map((_, k) => jml(k));
      return v.indexOf(Math.max(...v));
    },
    ujung = (a) => [[0, a[0]], ...a.map((y, k) => [X(k), y]), [w, a[N - 1]]],
    pd = (e, x, y) => {
      e.style.translate = `calc(${x.toFixed(1)}px - 50%) calc(${y.toFixed(1)}px - 50%)`;
    };
  /** Each layer stands on the ones below it: the upper edge of layer `i`, day by day. */
  const naik = (bawah, i, penuh) => bawah.map((b, k) => b - LP[i].days[k] * sk() * penuh);
  function lukis() {
    let bawah = R.days.map(() => h - 1);
    LP.forEach((l, i) => {
      const y = naik(bawah, i, K[i]);
      P[i].setAttribute("d", G.pita(ujung(y), ujung(bawah)));
      Q[i].setAttribute("d", G.garis(ujung(y)));
      P[i].style.opacity = Math.min(1, K[i] * 3);
      Q[i].style.opacity = K[i];
      bawah = y;
    });
  }
  function tulis() {
    const d = h - 1,
      s = sk(),
      hp = innerWidth < 760,
      p = puncak(),
      di0 = (i, k) => LP.slice(0, i).reduce((a, l, j) => a + (ada(j) ? l.days[k] : 0), 0) * s; // how high the layers below reach
    const angka = atas.map((e, k) => {
      const kiri = (k ? tinggi(k - 1) : 0) - tinggi(k),
        kanan = (k < N - 1 ? tinggi(k + 1) : 0) - tinggi(k),
        geser = (kiri > 26 ? 1 : 0) - (kanan > 26 ? 1 : 0),
        x = X(k) + geser * (hp ? 9 : 13),
        y = d - tinggi(k) - 15 - Math.abs(geser) * 3;
      e.textContent = G.angka(jml(k));
      pd(e, x, y);
      e.style.opacity = siap ? 1 : 0;
      return { x, y, w: e.offsetWidth, h: e.offsetHeight };
    });
    /* the name of a layer: inside it where the whole of it fits, or beside it on the sky (names.js). One layer alone
       needs none: the switch says which it is. */
    const bernama = pil < 0 && LP.length > 1 && hari < 0,
      kotak = benda.offsetWidth,
      object = { x: X(p), y: d - tinggi(p) - 27 - kotak / 2, w: kotak * 0.8, h: kotak },
      batas = (w * (N - SMT)) / N;
    if (SMT && hari < 0) {
      belum.style.width = (w - batas) * 0.94 + "px";
      const huruf = D.createRange();
      huruf.selectNodeContents(belum);
      belum.style.width = Math.ceil(huruf.getBoundingClientRect().width) + 1 + "px";
      const note = placeNote({
        w,
        top: ujung(R.days.map((_, k) => d - tinggi(k))),
        note: { w: belum.offsetWidth, h: belum.offsetHeight },
        numbers: angka,
        object,
        from: batas,
      });
      if (note) {
        pd(belum, note.x, note.y);
        angka.push(note);
      }
      belum.style.opacity = note && siap ? 1 : 0;
    } else belum.style.opacity = 0;
    if (bernama) {
      let bawah = R.days.map(() => d);
      const tempat = placeNames({
        w,
        floor: d,
        tops: LP.map((_, i) => ujung((bawah = naik(bawah, i, 1)))),
        names: nama.map((e) => ({ w: e.offsetWidth, h: e.offsetHeight })),
        numbers: angka,
        object,
        until: batas,
      });
      nama.forEach((e, i) => {
        e.classList.toggle("luar", !tempat[i].inside);
        pd(e, tempat[i].x, tempat[i].y);
      });
    }
    nama.forEach((e) => (e.style.opacity = bernama && siap ? 1 : 0));
    LP.forEach((l, i) => {
      const v = hari < 0 ? 0 : l.days[hari],
        tampak = pil < 0 && LP.length > 1 && v * s > 19;
      di[i].style.opacity = tampak ? 1 : 0;
      if (tampak) {
        di[i].textContent = G.angka(v);
        pd(di[i], X(hari), d - di0(i, hari) - (v * s) / 2);
      }
    });
    [...kaki.children].forEach((e, k) => e.classList.toggle("kini", k === hari));
  }
  function duduk() {
    const k = hari < 0 ? puncak() : hari,
      a = S.posisi(bd),
      b = S.posisi(awal);
    benda.style.setProperty("--bx", (a.x - b.x + X(k)).toFixed(1));
    benda.style.setProperty("--by", (a.y - b.y + h - 1 - tinggi(k) - 27).toFixed(1));
    if (!benda.classList.contains("siap")) W.requestAnimationFrame(() => benda.classList.add("siap"));
  }
  const gabung = (a) => new Intl.ListFormat(D.documentElement.lang || "id").format(a);
  function sebut() {
    const r = LP.filter((_, i) => ada(i));
    if (hari < 0)
      dari.textContent = kata.count
        .replace("#", G.angka(R.days.reduce((a, _, k) => a + jml(k), 0)))
        .replace("@", gabung([...new Set(r.map((l) => l.unit))]));
    else {
      const t = `${R.dayNames[hari]}: ${gabung(r.map((l) => `${G.angka(l.days[hari])} ${l.unit}`))}`;
      dari.textContent = hari >= N - SMT ? kata.soFar.replace("#", t) : t;
    }
  }
  function ke(k) {
    if (k === hari) return;
    hari = k;
    sebut();
    tulis();
    duduk();
  }
  const letak = (e) => {
    const r = bd.getBoundingClientRect();
    return Math.max(0, Math.min(N - 1, Math.floor(((e.clientX - r.left) / r.width) * N)));
  };
  W.on(bd, "pointermove", (e) => {
    if (e.pointerType === "mouse" || e.buttons) ke(letak(e));
  });
  W.on(bd, "pointerdown", (e) => ke(letak(e)));
  W.on(bd, "pointerleave", (e) => {
    if (e.pointerType === "mouse") ke(-1);
  });
  W.on(bd, "blur", () => ke(-1));
  W.on(bd, "keydown", (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      e.stopPropagation();
      const maju = e.key === "ArrowRight" ? 1 : -1;
      ke(Math.max(0, Math.min(N - 1, (hari < 0 ? (maju > 0 ? -1 : N) : hari) + maju)));
    } else if (e.key === "Escape") ke(-1);
  });
  if (LP.length > 1)
    G.saklar(
      $("#saklar"),
      [["-1", kata.all], ...LP.map((l, i) => [String(i), l.name])],
      (k) => {
        pil = Number(k);
        hari = -1;
        const a = K.slice(),
          b = LP.map((_, i) => (ada(i) ? 1 : 0));
        g.ke(720, (u) => {
          K = a.map((v, i) => v + (b[i] - v) * u);
          lukis();
        });
        sebut();
        tulis();
        duduk();
      },
      { nama: kata.from },
    );
  const potong = df.querySelector("clipPath rect"),
    kotak = (e, x, y, l, t) => {
      for (const [n, v] of [
        ["x", x],
        ["y", y],
        ["width", l],
        ["height", t],
      ])
        e.setAttribute(n, v);
    };
  G.saatUkuran(bd, (b) => {
    w = b;
    h = sg.clientHeight; // topic.css: --tb
    sg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const [q1, q2] = df.querySelectorAll("mask rect"),
      xs = (w * (N - SMT)) / N;
    kotak(df.querySelector("mask"), -20, -60, w + 40, h + 80);
    kotak(q1, -20, -60, xs + 20, h + 80);
    kotak(q2, xs, -60, w - xs + 20, h + 80);
    nol.setAttribute("x1", 0);
    nol.setAttribute("x2", w);
    nol.setAttribute("y1", h);
    nol.setAttribute("y2", h);
    if (siap) potong.setAttribute("width", w + 40);
    lukis();
    tulis();
    duduk();
  });
  S.saatUkur(duduk);
  G.saatTerlihat(bd, () => {
    siap = true;
    g2.ke(1500, (u) => {
      potong.setAttribute("width", (w + 40) * u);
      if (u === 1) tulis();
    });
  });
  /* the names have another width in their own letters */
  D.fonts.ready.then(() => w && tulis());
}
