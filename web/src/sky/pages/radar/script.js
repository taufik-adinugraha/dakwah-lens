/* Radar: this week's numbers as graphs of lit glass. engine/batang.js paints them behind the links and their words; here
 * stand their places, how they move, and the one topic that comes near. `W.data`: see the end of View.tsx. */
import { backCloses } from "@/lib/back-closes";
import { batang } from "@/sky/engine/batang";
import { grafik as graphs } from "@/sky/engine/grafik";

export function start(W) {
  graphs(W);
  batang(W);
  const S = W.Situs,
    { $, $$, TENANG } = S,
    D = document,
    akar = D.documentElement,
    R = W.data,
    T = R.topics,
    kata = R.words,
    GF = W.Grafik,
    BT = W.Batang,
    { Gerak, persen, saatTerlihat } = GF;
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const angka = GF.angka,
    SUMBER = [["semua", kata.all], ...R.platforms.map((p, i) => [String(i), p.name])],
    /* one number, or one list, per platform: that of one platform, or all together */
    jumlah = (per, k) =>
      k !== "semua"
        ? per[k]
        : Array.isArray(per[0])
          ? per[0].map((_, i) => per.reduce((a, q) => a + q[i], 0))
          : per.reduce((a, b) => a + b, 0),
    tn = (a) => ({ positif: a[0], netral: a[1], negatif: a[2] }),
    jepit = (v, a, b) => Math.min(b, Math.max(a, v)),
    campur = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
  const hp = () => S.W < 760;
  let warna = {};
  const bacaWarna = () => {
    const s = getComputedStyle(akar);
    for (const k of ["b1", "b2", "e1", "e2", "y1", "y2", "n1", "n2", "n3", "n4", "n5", "n6"])
      warna[k] = BT.rgb(s.getPropertyValue("--" + k).trim());
  };
  bacaWarna();
  const ES = () => [warna.b1, warna.b2],
    EM = () => [warna.e1, warna.e2];
  const grafik = [];
  /* a choice only where there is one */
  const saklar = (el, f) => SUMBER.length > 2 && GF.saklar(el, SUMBER, f, { nama: kata.source });

  /* ---------- bars: upright on a laptop, lying on a phone and for the 14 themes ---------- */
  function Batang3(wadah, o) {
    if (!wadah) return null;
    /* lying: the eye is far away, so the top side of every bar is about as thick and does not touch the name above it */
    const cv = $("canvas", wadah),
      slot = $$(o.slot, wadah),
      bn = slot.map((s) => $("b", s)),
      P = BT.panggung(cv, {
        mata: (w, h) => (o.rebah || hp() ? [0.62, 1 + 560 / h] : [0.5, 1.16]),
        jauh: () => (o.rebah || hp() ? 4200 : 1050),
        lantai: 0,
        pantul: 62,
      }),
      nl = slot.map(() => 0),
      hv = slot.map(() => 0),
      gr = Gerak(),
      ini = { wadah, sibuk: 1 };
    let L = [],
      tuju = o.nilai,
      dari = nl.slice(),
      M = o.skala || Math.max(1, ...o.nilai),
      sorot = -1,
      siap = false,
      lantai = 0,
      rb = false;
    const kait = slot.map((s) => s.closest("button,a"));
    kait.forEach((k, i) => {
      if (!k) return;
      const a = () => {
          sorot = i;
          ini.sibuk = 1;
          S.minta(1);
        },
        b = () => {
          if (sorot === i) sorot = -1;
          ini.sibuk = 1;
          S.minta(1);
        };
      W.on(k, "pointerenter", (e) => {
        if (e.pointerType === "mouse") a();
      });
      W.on(k, "pointerleave", b);
      W.on(k, "focus", () => {
        if (k.matches(":focus-visible")) a();
      });
      W.on(k, "blur", b);
    });
    ini.ukur = () => {
      P.ukur();
      rb = o.rebah || hp();
      const c = S.posisi(cv);
      L = slot.map((s) => {
        const q = S.posisi(s);
        return { x: q.x - c.x, y: q.y - c.y, w: q.w, h: q.h };
      });
      lantai = rb ? 0 : L[0].y + L[0].h;
      ini.sibuk = 1;
    };
    ini.ke = (v, lama = 800) => {
      tuju = v;
      dari = nl.slice();
      if (!siap) return;
      gr.ke(lama, (u) => {
        v.forEach((x, i) => {
          nl[i] = dari[i] + (x - dari[i]) * u;
        });
        ini.sibuk = 1;
        S.minta(1);
      });
    };
    ini.lukis = (t, dj) => {
      const B = [],
        ak = sorot >= 0 ? sorot : o.unggul ? 0 : -1;
      slot.forEach((s, i) => {
        const h1 = i === ak ? 1 : 0;
        if (Math.abs(h1 - hv[i]) > 0.004) {
          hv[i] += (h1 - hv[i]) * (TENANG ? 1 : 1 - Math.exp(-dj * 9));
          ini.sibuk = 1;
        } else hv[i] = h1;
        const q = L[i],
          f = nl[i] / M,
          em = o.emas ? (o.emas(i) ? 1 : 0) : hv[i],
          es = ES(),
          ms = EM(),
          w = [campur(es[0], ms[0], em), campur(es[1], ms[1], em)],
          ny = o.emas ? hv[i] : hv[i] * 0.7;
        if (rb) {
          const lb = q.w - (o.sisa || 62),
            l = Math.max(7, lb * f),
            tb = q.h * 0.8,
            y0 = q.y + (q.h - tb) / 2 + 2;
          B.push({
            x0: q.x,
            x1: q.x + l,
            y0,
            y1: y0 + tb,
            z: 26,
            r: Math.min(5, l / 2.2),
            sb: "x",
            w,
            ny,
            f: i * 0.137,
            pt: 0,
          });
          bn[i].style.translate = `${(l + 14).toFixed(1)}px calc(-50% + 2px)`;
        } else {
          const lb = Math.min(64, q.w * 0.5),
            tg = Math.max(6, (q.h - 44) * f),
            x = q.x + q.w / 2;
          B.push({
            x0: x - lb / 2,
            x1: x + lb / 2,
            y0: q.y + q.h - tg,
            y1: q.y + q.h,
            z: lb * 0.92,
            r: Math.min(5, tg / 2.2),
            sb: "y",
            w,
            ny,
            f: i * 0.137,
            pt: 1,
          });
          bn[i].style.translate = `0 ${(-tg - P.naik(q.y + q.h - tg, lb * 0.92) - 9).toFixed(1)}px`;
        }
        bn[i].textContent = angka(nl[i]);
      });
      P.gambar(B, t, S.geser3);
    };
    ini.lantai = () => (rb ? null : lantai);
    ini.P = P;
    saatTerlihat(wadah, () => {
      siap = true;
      dari = nl.slice();
      const t0 = 1500;
      gr.ke(t0, () => {});
      const mulai = performance.now();
      const g = (w) => {
        const j = TENANG ? 9e9 : w - mulai;
        let habis = true;
        tuju.forEach((x, i) => {
          const u = jepit((j - i * 45) / 1000, 0, 1);
          if (u < 1) habis = false;
          nl[i] = x * (1 - Math.pow(1 - u, 3));
        });
        ini.sibuk = 1;
        S.minta(1);
        if (!habis) W.requestAnimationFrame(g);
      };
      g(performance.now());
    });
    grafik.push(ini);
    return ini;
  }
  Batang3($("#b-topik"), { slot: ".btg", nilai: T.slice(0, 10).map((q) => sum(q.counts)), unggul: 1 });
  /* the others in rows of eleven, all on the scale of the first of them */
  $$(".lebih .tiga-d").forEach((el) => {
    const nilai = $$("a", el).map((a) => sum(T[a.dataset.i].counts));
    Batang3(el, { slot: ".btg", nilai, unggul: 1, skala: sum(T[10].counts) });
  });

  /* ---------- the stream ---------- */
  const elArus = $("#arus"),
    bBerita = $("#b-berita");
  if (elArus) {
    const seriK = (k) => T.map((q) => ({ n: q.name, v: jumlah(q.days, k) }));
    const arus = GF.hari(elArus, {
      hari: R.days,
      seri: seriK("semua"),
      sementara: 2,
      satuan: kata.unit,
      ajakan: kata.hint,
      onPilih: (i) => {
        bBerita.disabled = i < 0;
      },
    });
    saklar($("#s-arus"), (k) => arus.atur(seriK(k)));
    W.on(bBerita, "click", () => {
      if (arus.dipilih >= 0) buka(arus.dipilih);
    });
  }

  /* ---------- tone: a ring ---------- */
  (function () {
    const el = $("#nada-semua");
    if (!el) return;
    const cv = $("canvas", el),
      N3 = ["positif", "netral", "negatif"],
      NM = { positif: kata.tones[0], netral: kata.tones[1], negatif: kata.tones[2] },
      nada = R.platforms.map((p) => p.tone),
      tb = $$("button", el),
      pb = $(".pusat b", el),
      ps = $(".pusat span", el),
      pk = $(".pusat small", el),
      P = BT.panggung(cv, { mata: [0.5, 0.62], jauh: 900 }),
      gr = Gerak(),
      ini = { wadah: el, sibuk: 1 };
    let d = jumlah(nada, "semua"),
      f = [0, 0, 0],
      sorot = -1,
      hv = [0, 0, 0],
      siap = false,
      C = [0, 0, 1, 1];
    const jml = () => sum(d) || 1,
      tulis = () => {
        const j = jml(),
          i = sorot >= 0 ? sorot : d.indexOf(Math.max(...d));
        pb.textContent = persen((d[i] / j) * 100) + "%";
        ps.textContent = NM[N3[i]];
        pk.textContent = `${angka(d[i])} / ${angka(j)}`;
        tb.forEach((b, k) => {
          b.firstChild.textContent = persen((d[k] / j) * 100) + "%";
          b.classList.toggle("kini", k === i);
          b.setAttribute(
            "aria-label",
            `${NM[N3[k]]}: ${persen((d[k] / j) * 100)}%, ${angka(d[k])} ${kata.unit}`,
          );
        });
      };
    ini.ukur = () => {
      P.ukur();
      C = hp() ? [P.w / 2, 158, 118, 11] : [P.w / 2, P.h / 2, 168, 15];
      ini.sibuk = 1;
    };
    ini.lukis = (t, dj) => {
      let a = -0.62;
      const B = [],
        sela = (C[3] + 5) / C[2];
      f.forEach((v, i) => {
        const h1 = i === sorot ? 1 : 0;
        if (Math.abs(h1 - hv[i]) > 0.004) {
          hv[i] += (h1 - hv[i]) * (TENANG ? 1 : 1 - Math.exp(-dj * 9));
          ini.sibuk = 1;
        } else hv[i] = h1;
        const l = v * 6.2831853,
          a0 = a + sela,
          a1 = Math.max(a0 + 0.001, a + l - sela),
          w = [warna["n" + (i * 2 + 1)], warna["n" + (i * 2 + 2)]];
        if (v > 0.002)
          B.push({
            cx: C[0],
            cy: C[1],
            R: C[2],
            r: C[3] * (1 + 0.26 * hv[i]),
            a0,
            a1,
            w,
            ny: hv[i],
            f: i * 0.31,
            k: 1,
          });
        const b = tb[i],
          m = a + l / 2,
          r = C[2] + C[3] + (hp() ? 0 : 30),
          sx = Math.sin(m),
          sy = -Math.cos(m);
        if (hp()) b.style.translate = `${((P.w * (i + 0.5)) / 3 - b.offsetWidth / 2).toFixed(1)}px 326px`;
        else
          b.style.translate = `${(C[0] + sx * r + ((sx - 1) * b.offsetWidth) / 2).toFixed(1)}px ${(C[1] + sy * r + ((sy - 1) * b.offsetHeight) / 2).toFixed(1)}px`;
        a += l;
      });
      P.gambar(B, t, S.geser3);
    };
    const ke = (k, lama) => {
      d = jumlah(nada, k);
      tulis();
      if (!siap) return;
      const j = jml(),
        dr = f.slice();
      gr.ke(lama, (u) => {
        f = d.map((v, i) => dr[i] + (v / j - dr[i]) * u);
        ini.sibuk = 1;
        S.minta(1);
      });
    };
    tb.forEach((b, i) => {
      b.style.setProperty("--w", `var(--${N3[i]})`);
      const y = () => {
          sorot = i;
          tulis();
          ini.sibuk = 1;
          S.minta(1);
        },
        x = () => {
          if (sorot !== i) return;
          sorot = -1;
          tulis();
          ini.sibuk = 1;
          S.minta(1);
        };
      W.on(b, "pointerenter", (e) => {
        if (e.pointerType === "mouse") y();
      });
      W.on(b, "pointerleave", (e) => {
        if (e.pointerType === "mouse") x();
      });
      W.on(b, "focus", y);
      W.on(b, "blur", x);
      W.on(b, "click", y);
    });
    ini.P = P;
    saklar($("#s-nada"), (k) => ke(k, 800));
    tulis();
    saatTerlihat(el, () => {
      siap = true;
      ke("semua", 1500);
    });
    grafik.push(ini);
  })();

  /* ---------- where it comes from: one bar of glass, a part for each source ---------- */
  (function () {
    const el = $("#b-sumber");
    if (!el) return;
    const cv = $("canvas", el),
      bagian = $$(".balok i", el),
      P = BT.panggung(cv, { mata: [0.5, 1.5], jauh: 1050 }),
      gr = Gerak(),
      ini = { wadah: el, sibuk: 1, P };
    const rupa = { mainstream: ["b1", "b2"], youtube: ["y1", "y2"], x: ["n3", "n4"], instagram: ["e1", "e2"] };
    let q = [],
      u0 = 0;
    ini.ukur = () => {
      P.ukur();
      const c = S.posisi(cv);
      q = bagian.map((b) => {
        const s = S.posisi(b);
        return { x: s.x - c.x, y: s.y - c.y, w: s.w, h: s.h };
      });
      ini.sibuk = 1;
    };
    /* they grow from both ends towards each other; the last one is lit from the right */
    ini.lukis = (t) =>
      P.gambar(
        q.map((b, i) => {
          const l = Math.max(12, b.w * u0),
            kanan = i > 0 && i === q.length - 1,
            w = (rupa[bagian[i].dataset.s] || ["n1", "n2"]).map((k) => warna[k]);
          return {
            x0: kanan ? b.x + b.w - l : b.x,
            x1: kanan ? b.x + b.w : b.x + l,
            y0: b.y,
            y1: b.y + b.h,
            z: 58,
            r: 9,
            sb: "x",
            w: kanan ? [w[1], w[0]] : w,
            k: 1.6,
            f: 0.1 + i * 0.5,
            pt: 0,
          };
        }),
        t,
        S.geser3,
      );
    saatTerlihat(el, () =>
      gr.ke(1500, (u) => {
        u0 = u;
        ini.sibuk = 1;
        S.minta(1);
      }),
    );
    grafik.push(ini);
  })();

  /* ---------- the 14 themes ---------- */
  {
    const li = $$(".benda14 li"),
      nt = (k) => li.map((l) => jumlah(R.themes[l.dataset.t], k) || 0),
      b = Batang3($("#b-tema"), {
        slot: ".benda14 i",
        nilai: nt("semua"),
        rebah: 1,
        sisa: 74,
        emas: (i) => li[i].classList.contains("ada"),
      });
    saklar($("#s-tema"), (k) => b.ke(nt(k)));
  }

  /* ---------- one round of pictures for all of them: only those in sight; their gleam moves slowly ---------- */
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
  const ukur = () =>
    grafik.forEach((g) => {
      g.ukur();
      if (g.lantai) {
        const l = g.lantai();
        g.P.atur(l);
      }
    });
  let tk = 0;
  W.Ruang.pasang({
    rapat: [1.7, 2.1],
    bulanDi: (nm, tn, w, H, y) => (w < 760 && nm === "malam" ? [w * 0.87, H * 0.075 - y] : null),
    lukis(o, dj) {
      const t = W.Ruang.jam,
        dx = tuju3[0] - S.geser3[0],
        dy = tuju3[1] - S.geser3[1],
        k = 1 - Math.exp(-dj * 3.4);
      let geser = false;
      if (Math.abs(dx) + Math.abs(dy) > 0.004) {
        S.geser3[0] += dx * k;
        S.geser3[1] += dy * k;
        geser = true;
      }
      const giliran = t - tk > 0.062 || TENANG;
      if (giliran) tk = t;
      for (const g of grafik) {
        if (!(g.sibuk || geser || giliran)) continue;
        const r = g.wadah.getBoundingClientRect();
        if (r.bottom < -80 || r.top > innerHeight + 80 || !r.width || g.wadah.classList.contains("jauhkan"))
          continue;
        g.sibuk = 0;
        g.lukis(t, dj);
      }
    },
  });
  S.saatUkur(ukur);
  W.Ruang.tinta($$("#b-topik .nm, .berita-d small, .berita-d span, .penulis li, .penulis b"));
  W.on(document, "cahaya", () =>
    W.setTimeout(() => {
      bacaWarna();
      grafik.forEach((g) => {
        g.sibuk = 1;
      });
      S.minta(1);
    }, 30),
  );

  /* ---------- one topic comes near, and goes back ---------- */
  const bb = $$(".topik a"),
    awal = $("#awal"),
    topik = $("#b-topik"),
    dekat = $("#dekat"),
    satu = $$(".satu-t"),
    elHari = $("#g-hari");
  if (!dekat) return;
  let step = null, // the phone's Back closes the topic and not the page
    pilih = -1,
    asal = null,
    hrD = null,
    ndD = null;
  const gn = Gerak();
  function grafikDekat(q) {
    const s = [{ n: q.name, v: elHari ? jumlah(q.days, "semua") : [] }],
      d = tn(jumlah(q.tone, "semua"));
    if (!ndD) {
      if (elHari)
        hrD = GF.hari(elHari, { hari: R.days, seri: s, sementara: 2, satuan: kata.unit, tinggi: [210, 180] });
      ndD = GF.nada($("#g-nada"), { data: { semua: d }, satuan: kata.unit, tebal: [34, 28] });
    } else {
      if (hrD) hrD.atur(s);
      ndD.ke(d);
    }
  }
  function buka(i, catat) {
    if (pilih < 0) {
      asal = bb[i];
      step = backCloses(window, tutup);
    }
    pilih = (i + T.length) % T.length;
    dekat.classList.add("baru", "buka");
    awal.classList.add("satu");
    topik.classList.add("jauhkan");
    topik.inert = true;
    satu.forEach((a, k) => a.classList.toggle("kini", k === pilih));
    const nd = $(".n-dekat b", satu[pilih]),
      v = sum(T[pilih].counts),
      jd = $("h2", satu[pilih]);
    gn.ke(700, (u) => {
      nd.textContent = angka(v * u);
    });
    S.ukur();
    grafikDekat(T[pilih]);
    void dekat.offsetWidth;
    dekat.classList.remove("baru");
    if (scrollY > 4) scrollTo({ top: 0, behavior: TENANG ? "auto" : "smooth" });
    jd.focus({ preventScroll: true });
    if (catat !== false) history.replaceState(history.state, "", "#topik-" + (pilih + 1));
    S.minta(1);
  }
  function tutup() {
    if (pilih < 0) return;
    step?.stop();
    step = null;
    const i = pilih;
    pilih = -1;
    dekat.classList.remove("buka");
    awal.classList.remove("satu");
    topik.classList.remove("jauhkan");
    topik.inert = false;
    S.ukur();
    if (i < 10) bb[i].focus({ preventScroll: true });
    else if (asal) {
      asal.scrollIntoView({ block: "center" });
      asal.focus({ preventScroll: true });
    }
    history.replaceState(history.state, "", location.pathname + location.search);
    S.minta(1);
  }
  bb.forEach((b, i) =>
    W.on(b, "click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      buka(i);
    }),
  );
  W.atEnd(() => step?.stop());
  W.on($("#kembali"), "click", () => step?.close());
  W.on($("#p-kiri"), "click", () => buka(pilih - 1));
  W.on($("#p-kanan"), "click", () => buka(pilih + 1));
  W.on(window, "keydown", (e) => {
    if (pilih < 0 || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") step?.close();
    else if (S.y < S.H * 0.5 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
      e.preventDefault();
      buka(pilih + (e.key === "ArrowRight" ? 1 : -1));
    }
  });
  {
    let x0 = null,
      y0 = 0;
    W.on(dekat, "pointerdown", (e) => {
      x0 = e.pointerType === "mouse" ? null : e.clientX;
      y0 = e.clientY;
    });
    W.on(window, "pointerup", (e) => {
      if (x0 === null) return;
      const d = e.clientX - x0;
      if (Math.abs(d) > 54 && Math.abs(d) > 1.6 * Math.abs(e.clientY - y0)) buka(pilih + (d < 0 ? 1 : -1));
      x0 = null;
    });
  }
  {
    const m = /^#topik-(\d+)$/.exec(location.hash);
    if (m && T[m[1] - 1]) buka(m[1] - 1, false);
  }
}
