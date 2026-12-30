/* Ruang: how the sky goes with the page. The first part of a page (#awal) stands on the silhouette of its ground;
 * scrolling climbs into the deep sky; at the foot of the page it lands again.
 * A page script calls `W.Ruang.pasang({ rapat, awan, bulan, bulanRendah, bulanDi, diam, tinggi, lukis })` once; without
 * it the usual values are taken. bulanRendah: the moon stands low on the right like an evening sun, for pages whose
 * objects fill the upper sky. */
import { themePicture } from "../themes";
import { RASIO_AWAN } from "./pictures";

export function ruang(W) {
  const S = W.Situs,
    L = W.Lapang,
    { $, $$, TENANG } = S,
    { halus, jepit } = W.Langit,
    D = document,
    akar = D.documentElement;
  /* the clouds of each gap: picture, x, width (parts of the screen), their base inside the gap, speed, strength, mirrored. They stand in the page and CSS makes them drift (lapang.js, mendarat) */
  const CELAH = [
    [
      ["gumul", 0.06, 0.3, 0.86, 3, 1, 0],
      ["panjang", 0.66, 0.2, 0.46, 1.8, 0.75, 1],
    ],
    [
      ["hampar", 0.62, 0.32, 0.66, 2.2, 0.85, 0],
      ["panjang", 0.04, 0.15, 0.84, 1.5, 0.6, 0],
    ],
    [["panjang", 0.3, 0.24, 0.6, 1.6, 0.55, 1]],
    [["gumul", 0.8, 0.17, 0.7, 2, 0.7, 1]],
  ];
  let yT = -1,
    G = null,
    op = { rapat: [1.5, 1.85], awan: 1, bulan: 1 },
    aw = 0,
    jam = 0,
    tl = 0,
    yL = -1,
    terpasang = false;
  const of = [310, 30, 26];
  /* diam: true = the sky stands still, no clouds (reading pages) */
  /* R.dalam = true: the deep sky only, no ground (the full-screen reading mode of the khutbah) */
  const R = (W.Ruang = {
    dalam: false,
    get jam() {
      return jam;
    },
    get G() {
      return G;
    },
    tn: 0,
    pasang(o) {
      Object.assign(op, o || {});
      mulai();
    },
    dorong(d) {
      aw += d;
      of[0] += d;
      of[1] += d * 2.4;
      of[2] += d * 5;
    },
    tinta,
  });
  /* text on the bright sky near the horizon gets dark ink, in the deep sky light ink. The sky moves as one scrolls, so it is worked out from the colour of the sky behind the text at that moment */
  const TT = [];
  let kotorT = true;
  function tinta(els) {
    els.forEach((e) => {
      /* dark only on a sky that is really bright: on the blue between, white letters with a shade read better */
      if (e) TT.push({ e, b: 0.3, g: null, p: null });
    });
    if (!els.length) return;
    S.saatUkur(() => {
      TT.forEach((q) => {
        q.p = S.posisi(q.e);
      });
      kotorT = true;
    });
    if (!tinta.awas) {
      tinta.awas = new W.MutationObserver(() => {
        kotorT = true;
        S.minta(1);
        W.setTimeout(() => {
          kotorT = true;
          S.minta(1);
        }, 1600);
      });
      tinta.awas.observe(akar, { attributes: true, attributeFilter: ["data-cahaya"] });
    }
  }
  /* the colour of the sky at the top: for the header every frame, and for the whole page once the scrolling has stopped, because a change on <html> makes the browser work out every style again */
  let atasL = "",
    jeda = 0;
  const bilah = $(".atas"),
    langitAtas = (c) => {
      const v = `rgb(${c})`;
      if (v === atasL) return;
      atasL = v;
      if (bilah) bilah.style.setProperty("--l-atas", v);
      clearTimeout(jeda);
      jeda = W.setTimeout(() => akar.style.setProperty("--l-atas", v), 180);
    };
  let kakiL = null,
    detak = 0;
  function tintai(g, tn, rapat, y) {
    for (const q of TT) {
      if (!q.p) continue;
      const at = q.p.y - y + q.p.h * 0.7;
      if (at < -80 || at > S.H + 160) continue;
      const h = ((tn - at) / S.H) * rapat,
        dk = kakiL && kakiL.warna(g, q.p.y + q.p.h * 0.7),
        c = L.warnaDi(g, 0.5, Math.max(0, h))
          .map((v, i) => (dk ? v + (dk[0][i] - v) * dk[1] : v))
          .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)),
        l = h > -0.2 ? c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722 : 0,
        t = l > q.b + (q.g ? -0.012 : 0.012),
        m =
          !t &&
          l +
            (/pagi|sore/.test(g.nama)
              ? 0.11 * halus(0.4, 0.9, (q.p.x + q.p.w / 2) / S.W) * halus(S.H * 0.5, S.H * 0.1, tn - at)
              : 0) >
            0.08;
      if (t !== q.g || m !== q.m) {
        q.g = t;
        q.m = m;
        q.e.classList.toggle("tinta-gelap", t);
        q.e.classList.toggle("tinta-tengah", m);
      }
    }
  }
  /* phone, night: the moon sits in an empty spot of the first screen and scrolls with it, so it never stands behind an object, a button or a text. No empty spot: no moon */
  let BL = null,
    kotorB = true;
  function cariBulan(w, H) {
    const m = $("main"),
      K = [],
      y0 = scrollY,
      ada = (e) =>
        !e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
      taruh = (r) => {
        if (
          r.width > 3 &&
          r.height > 3 &&
          r.top + y0 < H &&
          r.bottom + y0 > 0 &&
          r.width * r.height < w * H * 0.6
        )
          K.push([r.left, r.top + y0, r.right, r.bottom + y0]);
      };
    if (!m) return [w * 0.86, -H];
    m.querySelectorAll("img,svg,canvas,video,button,input,textarea").forEach((e) => {
      if (ada(e)) taruh(e.getBoundingClientRect());
    });
    const T = document.createTreeWalker(m, NodeFilter.SHOW_TEXT),
      g = document.createRange();
    let n;
    while ((n = T.nextNode())) {
      if (!n.data.trim() || !ada(n.parentElement)) continue;
      g.selectNodeContents(n);
      for (const r of g.getClientRects()) taruh(r);
    }
    const bawah = Math.min(H - 120, G.tanah - 54);
    for (const j of [62, 46, 32])
      for (let y = 74 + j; y < bawah; y += 12)
        for (const x of [0.87, 0.13, 0.76, 0.24, 0.64, 0.36, 0.5]) {
          const X = w * x;
          if (K.every((k) => X + j < k[0] || X - j > k[2] || y + j < k[1] || y - j > k[3])) return [X, y];
        }
    return [w * 0.86, -H];
  }
  function mulai() {
    if (terpasang) return;
    terpasang = true;
    const awal = $("#awal") || $("main"),
      kaki = $(".kaki-lapang");
    S.saatUkur(() => {
      const p = S.posisi(awal);
      G = {
        tanah: p.y + Math.min(p.h, op.tinggi ? Math.max(S.H * op.tinggi, op.paling || 0) : p.h),
        celah: $$(".celah").map(S.posisi),
        hp: S.W < 760,
      };
      yL = -1;
      kotorB = true;
    });
    W.setTimeout(() => {
      kotorB = true;
      S.minta(1);
    }, 1800);
    /* clouds above the ground: in the first part of the page, and again at its foot */
    const satuAwan = (tn, w, sk, aw) => (n, mulai_, lb, naikan, cepat, k, kb) => {
      const j = w + lb + 80,
        x = ((((mulai_ - aw * cepat + lb + 40) % j) + j) % j) - lb - 40;
      return { n, x, y: tn - naikan * sk, w: lb, k, cermin: 1, kabut: kb };
    };
    const awanTanah = (tn, w, H, hp, sk, aw) => {
      const awan = satuAwan(tn, w, sk, aw);
      return !op.awan || op.diam
        ? []
        : hp
          ? [
              awan("hampar", w * 0.55, w * 0.8, 26, 1.1, 0.5, 0.75),
              awan("gumul", -w * 0.3, w * 0.72, 14, 2.6, 0.9, 0.5),
            ]
          : [
              awan("hampar", w * 0.6, w * 0.22, 34, 1.5, 0.5, 0.8),
              awan("panjang", w * 0.32, w * 0.18, 60, 1.9, 0.55, 0.6),
              awan("gumul", w * 0.97, w * 0.15, 40, 2.2, 0.7, 0.6),
              awan("gumul", w * 0.02, Math.min(w * 0.22, H * 0.52), 18, 2.8, 0.95, 0.5),
            ];
    };
    kakiL = L.mendarat(S, kaki, {
      tanah: () => G.tanah,
      rapat: (hp, pendek) => (pendek ? (hp ? op.rapat[1] : op.rapat[0]) : hp ? 3.3 : 2.4),
      awan: awanTanah,
      celah: (w, H, hp) =>
        op.diam
          ? []
          : G.celah.flatMap((q, i) =>
              CELAH[i % 4].map(([n, x, lb, turun, cepat, k, cm]) => ({
                n,
                x: w * x,
                y: q.y + q.h * turun,
                w: Math.min(w * lb * (hp ? 2.1 : 1), (q.h * 0.86) / RASIO_AWAN[n]),
                k,
                cermin: cm,
                kabut: 0,
                cepat,
              })),
            ),
      mt: (nm, tn, w, H, hp) =>
        nm === "pagi" || nm === "sore"
          ? hp
            ? [w * 0.84, tn - H * 0.085]
            : [w * 0.905, tn - H * 0.13]
          : [w * 1.03, tn - H * 0.44],
    });
    S.atur((o, S_, dt) => {
      if (!G) return;
      const t = performance.now(),
        dj = TENANG || op.diam || t - tl > 240 ? 0 : (t - tl) / 1000;
      tl = t;
      jam += dj;
      const { W: w, H, y } = S,
        hp = G.hp,
        g0 = L.langit(S, 1),
        g = (o.langit =
          hp && g0.nama === "pagi" ? g0._hp || (g0._hp = Object.assign({}, g0, { gl: [0.42, 0.42] })) : g0);
      o.t =
        jam; /* morning on a phone: a narrower glow round the sun, so it doesn't fall behind the text on the right */
      const nm = S.alih && S.alih[1] < 0.5 ? S.alih[0] : akar.dataset.cahaya,
        rendah = nm === "pagi" || nm === "sore",
        sk = jepit(H / 695, 0.86, 1.35);
      const naik = H * 0.74 * halus(0, hp ? 0.42 : 0.54, y / H),
        tn = R.dalam ? H * 4 : G.tanah + naik,
        rapat = hp ? op.rapat[1] : op.rapat[0];
      R.tn = tn;
      if (TT.length && (kotorT || y !== yT || S.alih)) {
        kotorT = false;
        yT = y;
        tintai(g, tn, rapat, y);
      }
      if (dj) {
        of[0] += dj * 1.3;
        of[1] += dj * 2.7;
        of[2] += dj * 5;
        aw += dj;
      }
      if (hp && nm === "malam" && op.bulan && !R.dalam && (kotorB || !BL)) {
        kotorB = false;
        BL = cariBulan(w, H);
      }
      const tempat = (y) =>
          op.bulan
            ? hp && nm === "malam" && !R.dalam
              ? [BL[0], BL[1] - y]
              : op.bulanDi
                ? op.bulanDi(nm, tn, w, H, y)
                : null
            : null,
        matahari = tempat(y),
        dihalaman =
          !!matahari &&
          Math.abs(tempat(0)[1] - tempat(1)[1] - 1) <
            0.01; /* it scrolls exactly with the page: then it stands in the page, not on the sky canvas */
      o.lapang = {
        mt:
          matahari ||
          (rendah
            ? hp
              ? [w * 0.84, tn - H * 0.085]
              : [w * 0.905, tn - H * 0.13]
            : nm === "siang"
              ? [w * 1.03, tn - H * 0.44]
              : op.bulanRendah
                ? hp
                  ? [w * 0.84, tn - H * 0.165]
                  : [w * 0.905, tn - H * 0.2]
                : [w * (hp ? 0.86 : 0.93), H * (hp ? 0.16 : 0.2) - y * 0.5]),
        mtKuat: op.bulanDi || op.bulanRendah ? 1 : nm === "malam" ? 1 - halus(H * 0.03, H * 0.16, y) : 1,
        hor: tn,
        rapat,
        tanah: tn - 14,
        geser: -jam * 0.12,
        awan: [],
        darat: kakiL.pendek ? null : { y: tn, sk, of, ayun: jam * 0.8 },
      };
      const A = o.lapang.awan;
      if (!kakiL.pendek) A.push(...awanTanah(tn, w, H, hp, sk, aw));
      if (op.lukis) op.lukis(o, dj, S);
      const l = o.lapang,
        bl = dihalaman && l.mtKuat > 0;
      l.bulanLuar = kakiL.bulan(
        g,
        bl ? { x: l.mt[0], y: l.mt[1] + y, hor: R.dalam ? H * 4 : G.tanah, rapat, k: l.mtKuat } : null,
      );
      if (Math.abs(y - yL) > 0.4) {
        yL = y;
        const dk = kakiL.warna(g, y + 40),
          c = L.warnaDi(g, 0.5, Math.max(0, ((tn - 40) / H) * rapat)).map((v, i) =>
            Math.round((dk ? v + (dk[0][i] - v) * dk[1] : v) * 255),
          );
        langitAtas(c);
        akar.classList.toggle("jauh", y > H * 0.9);
      }
      /* what is seen to move (ground, clouds) is painted at every frame of the scroll; for the empty deep sky a few times a second are enough, for the twinkling of its stars */
      if (!R.dalam || kakiL.kotor) kakiL.gerak(g, nm, jam, aw, of);
      const ramai =
        tn < H + 130 * sk ||
        (bl && l.mt[1] > -H * 0.5) ||
        A.some((q) => q.y > 0 && q.y - q.w * 0.42 < H) ||
        o.bumi;
      o.kunci =
        (o.kunci || o.nama) +
        "|" +
        tn.toFixed(1) +
        (ramai
          ? "|" + y.toFixed(1)
          : ""); /* the colour of the sky still changes while that ground goes down, also when it is out of sight */
      if (!TENANG && !op.diam && !D.hidden)
        W.setTimeout(() => S.minta(ramai || ++detak % 5 === 0 ? 1 : undefined), 24);
    });
    W.on(document, "visibilitychange", () => akar.classList.toggle("sembunyi", D.hidden));
  }
  /* pictures of objects in the light of the hour: <img data-benda="tema-sosial-keluarga"> through themes.ts, other objects /belajar/langit/<name>-<light>.webp */
  R.cahaya = () => (/^(pagi|siang|sore|malam)$/.test(akar.dataset.cahaya) ? akar.dataset.cahaya : "siang");
  R.gambar = (akarEl = D) =>
    $$("img[data-benda]", akarEl).forEach((im) => {
      const nm = im.dataset.benda,
        lb = +im.getAttribute("width"),
        u = nm.startsWith("tema-")
          ? themePicture(
              nm.slice(5),
              R.cahaya(),
              (!lb || lb > 130) && !matchMedia("(max-width:759px)").matches,
            )
          : `/belajar/langit/${nm}-${R.cahaya()}.webp`;
      if (im.getAttribute("src") !== u) im.src = u;
    });
  W.on(document, "cahaya", () => R.gambar());
  R.gambar();
  /* only pages of this kind (pages.ts, sky: "ruang"): the home page and Progres have a sky and a ground of their own */
  if (akar.hasAttribute("data-ruang")) W.setTimeout(() => R.pasang(), 0);
}
