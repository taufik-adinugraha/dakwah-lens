/* The orbit: a real ring in perspective that turns one place every 7 seconds, always the same way. Its objects and its line
   are painted by engine/orbit.js on a canvas that stands in the page (Lapang.lapis); here are places, time and words. Then
   the ten words of the Qur'an, and everything this page starts besides. */
import { bumi } from "@/sky/engine/bumi";
import { ketik } from "@/sky/engine/ketik";
import { orbit } from "@/sky/engine/orbit";

import { drawCovers } from "./covers";
import { laser } from "./laser";
import { openBook } from "./open_book";
import { sound } from "./sound";
import { years } from "./years";

/* clouds over the seams between the screens (data-celah): picture, x, width (of the screen), lower edge in the gap, speed, strength, mirrored. Another arrangement in each gap, thinner the higher it is */
const CELAH = {
  satu: [
    ["gumul", 0.06, 0.34, 0.84, 3, 1, 0],
    ["panjang", 0.63, 0.21, 0.44, 1.8, 0.75, 1],
  ],
  video: [
    ["hampar", 0.6, 0.36, 0.62, 2.2, 0.85, 0],
    ["panjang", 0.02, 0.15, 0.86, 1.5, 0.6, 0],
  ],
  ruang: [["gumul", 0.08, 0.22, 0.6, 2.1, 0.75, 0]],
  tema: [["panjang", 0.3, 0.26, 0.6, 1.6, 0.55, 1]],
  belajar: [["gumul", 0.8, 0.17, 0.7, 2, 0.7, 1]],
  doa: [["panjang", 0.1, 0.22, 0.55, 1.6, 0.55, 0]],
  kitab: [["hampar", 0.62, 0.3, 0.6, 1.9, 0.65, 1]],
  "darat-lagi": [
    ["panjang", 0.56, 0.3, 0.3, 1.8, 0.8, 0],
    ["gumul", -0.05, 0.24, 0.62, 2.6, 0.9, 1],
  ],
};

/** The page's parts in the order in which they need each other. */
export function start(W) {
  bumi(W);
  orbit(W, (put) => drawCovers(W.data.films, put));
  years(W);
  sound(W);
  openBook(W);
  home(W);
  laser(W);
  ketik(W);
}

function home(W) {
  const S = W.Situs,
    L = W.Lapang,
    { $, $$, TENANG } = S,
    { jepit, halus, campur } = W.Langit,
    sec = $("#awal"),
    takar = $(".takar"),
    tautan = $$(".lima a"),
    artikel = $$(".papar article"),
    garis = $(".waktu-c span"),
    tb = $(".waktu-c button"),
    darat = $(".darat"),
    panah = $$(".arah");
  const N = ["bumi", "video", "quran", "naskah", "kitab"],
    n = 5,
    SEG = (Math.PI * 2) / n;
  let NM = [],
    G = null,
    rot = 0,
    kini = 0,
    putar = null,
    auto = true,
    langkah = 0,
    arahkan = -1,
    celah = [],
    gd = null,
    sentuhAn = null,
    uji = null;
  const naik = [0, 0, 0, 0, 0];
  /* the pause is kept on this device, like the sound: "1" = this visitor wants it still */
  const DIAM = "beranda-jeda",
    simpanJeda = (v) => {
      try {
        if (v) localStorage.setItem(DIAM, "1");
        else localStorage.removeItem(DIAM);
      } catch (e) {
        /* works without storage too */
      }
    },
    mauDiam = () => {
      try {
        return localStorage.getItem(DIAM) === "1";
      } catch (e) {
        return false;
      }
    };

  let sinar = null,
    sinarLalu = performance.now() - 3800,
    kil = null;
  const TB = [];
  /* the eye is at distance D (in radii of the ring) and a little above: c = cos of the tilt. s = size by distance */
  const titik = (i, r) => {
    const a = (i - r) * SEG,
      z = Math.cos(a),
      s = (G.D - G.c) / (G.D - G.c * z);
    return {
      a,
      z,
      s,
      x: G.X * Math.sin(a) * s,
      y: G.Y * z * s,
      j: (G.D - G.c * z - (G.D - G.c)) / (2 * G.c),
    };
  };
  /* the orbit (line, light, the five objects) stands in the page on a canvas of its own, so the browser scrolls it together with its names. All places count from the canvas's upper left corner = that of #awal */
  const LP = L.lapis(S);
  if (S.lukis && !LP) S.padam();
  /* the scroll in the part Bahan Dakwah: one canvas for it, its glow is a CSS gradient (the same formula as the glow of the objects) */
  const gl = { e: null, c: null, s: 0, sisi: 0, kunci: "" };
  function letakGulungan() {
    if (!LP) return;
    if (!gl.e) {
      gl.e = document.createElement("div");
      gl.c = document.createElement("canvas");
      gl.e.className = "lapis gl";
      gl.e.setAttribute("aria-hidden", "true");
      gl.e.append(gl.c);
      $(".lapis").after(gl.e);
    }
    const s = gd.w / (0.918 * 1.34),
      sisi = Math.ceil(s * 1.34),
      r = s * 1.2,
      x = gd.x + gd.w / 2;
    if (gl.s !== s) {
      gl.s = s;
      gl.sisi = sisi;
      gl.kunci = "";
    }
    gl.e.style.cssText = `top:${(gd.y + gd.h / 2 - r).toFixed(1)}px;height:${(r * 2).toFixed(1)}px;--px:${x.toFixed(1)}px;--pr:${r.toFixed(1)}px`;
    gl.c.style.cssText = `left:${(x - sisi / 2).toFixed(1)}px;top:${(r - sisi / 2).toFixed(1)}px;width:${sisi}px;height:${sisi}px`;
  }
  function gulungKe(g, u) {
    const s = gl.s,
      m = gl.sisi / 2,
      k = 0.8 * (g.tinta ? 0.2 : 0.24),
      w = g.tinta ? "127 176 255" : "255 255 255",
      h = [];
    for (let i = 0; i <= 20; i++) {
      const d = i / 20;
      h.push(`rgb(${w}/${(Math.max(0, Math.exp(-d * d * 4.6) - 0.0101) * k).toFixed(4)}) ${i * 5}%`);
    }
    gl.e.style.background = `radial-gradient(circle var(--pr) at var(--px) 50%,${h.join()})`;
    LP.salin(gl.c, gl.sisi, {
      langit: g,
      t: 0,
      lapang: {
        tembus: 1,
        hor: 9e4,
        skala: S.H,
        benda: [
          {
            n: "naskah",
            x: m,
            y: m,
            s,
            buka: campur(0.12, 1, u),
            tulis: 1.12,
            awal: 1,
            kabut: 0,
            sinar: 0,
            sinarR: 1,
            terang: 1.03,
            kilau: 0.9 - 1.5 * u + S.geser[0] * 0.3,
            kuat: 0.8,
          },
        ],
      },
    });
  }
  S.saatUkur(() => {
    const p = S.posisi(sec),
      hp = S.W < 760;
    const D = hp ? 1.5 : 1.68,
      c = hp ? 0.866 : 0.99,
      m = Math.cos(SEG),
      ss = (D - c) / (D - c * m),
      xs = takar.offsetWidth,
      ys = takar.offsetHeight,
      cy = $(".cincin").offsetTop;
    G = {
      p,
      D,
      c,
      X: xs / (Math.sin(SEG) * ss),
      Y: ys,
      S: $(".takar.s").offsetWidth,
      cx: p.w / 2,
      cy,
      tanah: p.y + p.h,
      hp,
    };
    if (LP) LP.letak(p.y, Math.min(p.h, cy + ys + G.S * 1.35 + 14));
    /* down to the lower edge of the glow of the one in front */
    NM = tautan.map((a) => $("b", a).offsetWidth);
    /* the free room in the middle, between the two names behind */
    jalurSinar();
    /* the last seam opens so far that the foot stands on a full screen of its own */
    const kaki = $(".kaki-lapang"),
      seam = $('[data-celah="darat-lagi"]'),
      strip = S.H * (hp ? 0.13 : 0.2);
    seam.style.height = Math.max(0, S.H - kaki.offsetHeight) + "px";
    /* a cloud's place is counted in a strip over the seam, narrow enough to stay off the words */
    celah = $$(".celah").map((e) => ({ awan: CELAH[e.dataset.celah] || [], y: S.posisi(e).y - strip / 2, h: strip }));
    /* one scroll, one whole screen: only as long as every part fits on it (large letters, a low window) */
    document.documentElement.classList.toggle(
      "layar-penuh",
      $$("#awal, .lanjutan > section").every((e) => e.offsetHeight <= S.H + 1),
    );
    {
      const e = $(".gulungan"),
        f = $("#belajar");
      gd = e && S.posisi(e);
      if (gd) letakGulungan();
      G.bel = f && S.posisi(f);
    }
    G.sela = hp ? 60 : Math.abs(titik(2, 0).x) - Math.max(...NM) / 2 - 9;
    tata();
    {
      const r = titik(2, 0),
        e = $(".papar");
      G.langit = cy + r.y - (G.S * r.s) / 2;
      /* the room of sky above the ring */
      G.teks = e.offsetTop + Math.min(120, e.offsetHeight / 2 || 120);
      G.turun = S.W > S.H ? 1 : jepit((1 - (hp ? 0.37 : 0.45)) / (1 - (cy + ys) / S.H), 1, 1.45) * (hp ? 1.11 : 1);
      /* the ring stands lower: the deep sky comes down with it, so names and words stay readable */
    }
    if (!S.lukis) L.darat(darat);
  });
  W.on(document, "cahaya", () => {
    if (!S.lukis) L.darat(darat);
  });

  /* the links (name and place to click) where their objects are */
  function tata() {
    tautan.forEach((a, i) => {
      const q = titik(i, rot);
      a.style.setProperty("--b", 2 * Math.round(Math.max(44, G.S * q.s) / 2) + "px");
      a.style.setProperty("--x", Math.round(q.x) + "px");
      a.style.setProperty("--y", Math.round(q.y) + "px");
      a.style.zIndex = Math.round(10 + q.z * 5);
      const d = i === kini;
      a.classList.toggle("depan", d);
    });
    artikel.forEach((e, i) => {
      const d = i === kini;
      e.classList.toggle("kini", d);
      e.inert = !d;
    });
  }

  /* the light on the line of the orbit: one bright point with a short tail, once around. Every 7 seconds, and whenever the ring turns it runs along and arrives together with the object that comes; its flash sweeps over the edge of that object */
  function jalurSinar() {
    const M = 240;
    let j = 0,
      l = null;
    TB.length = 0;
    for (let k = 0; k <= M; k++) {
      const a = Math.PI - (2 * Math.PI * k) / M,
        s = (G.D - G.c) / (G.D - G.c * Math.cos(a)),
        x = G.X * Math.sin(a) * s,
        y = G.Y * Math.cos(a) * s;
      if (l) j += Math.hypot(x - l[0], y - l[1]);
      l = [x, y];
      TB.push([j, a, x, y]);
    }
  }

  /* the light has gone around: its glint moves on to the four logos above */
  const lambang = $(".logo"),
    kilauLambang = () => {
      if (!lambang) return;
      lambang.classList.remove("nyala");
      W.requestAnimationFrame(() => W.requestAnimationFrame(() => lambang.classList.add("nyala")));
    };
  const mulaiSinar = (ar, T, dariDepan) => {
    if (TENANG) return;
    sinar = {
      ar,
      T,
      dd: dariDepan ? 0.5 : 0.1 /* begins and ends behind the object that sits at the back */,
      t0: performance.now(),
      kena: !!dariDepan,
    };
    sinarLalu = sinar.t0;
  };
  function langkahSinar(t) {
    if (!sinar) return null;
    const w = (t - sinar.t0) / sinar.T;
    if (w >= 1.07) {
      kilauLambang();
      if (sinar.dd === 0.5) kil = { t0: t, ar: sinar.ar };
      sinar = null;
      return null;
    }
    const e = Math.min(1, campur(w, halus(0, 1, w), 0.3)),
      u = (e + sinar.dd) % 1,
      m = u * TB[TB.length - 1][0];
    let k = 1;
    while (k < TB.length - 1 && TB[k][0] < m) k++;
    const p = TB[k - 1],
      q = TB[k],
      f = (m - p[0]) / Math.max(1e-4, q[0] - p[0]),
      a = campur(p[1], q[1], f),
      z = Math.cos(a),
      ar = sinar.ar,
      x = campur(p[2], q[2], f) * ar,
      y = campur(p[3], q[3], f);
    if (!sinar.kena && z > 0 && Math.abs(x) < G.S * 0.55) {
      sinar.kena = true;
      kil = { t0: t, ar };
    }
    return {
      a: a * ar,
      ekor: ((G.hp ? 120 : 230) * (0.42 + (0.58 * (z + 1)) / 2) * Math.abs(p[1] - q[1])) / Math.max(0.01, q[0] - p[0]),
      ar,
      k: halus(0, 0.05, w) * (1 - halus(1, 1.07, w)),
      x: G.cx + x,
      y: G.cy + y,
    };
  }
  const mulus = (u) => u * u * u * (u * (u * 6 - 15) + 10),
    TIBA = [0.62, 0.84, 0.84, 0.93, 2];
  function ke(i, sendiri) {
    /* i may go beyond 0..4; always the shortest way, except by itself: always +1 */
    if (putar) return;
    const asal = rot;
    let d = (((i - kini) % n) + n) % n;
    if (!sendiri && d > n / 2) d -= n;
    if (!d) return;
    kini = (((kini + d) % n) + n) % n;
    if (TENANG) {
      rot = kini;
      tata();
      vDepan(1);
      vTaut();
      S.minta(1);
      return;
    }
    sec.classList.add("putar");
    putar = {
      dari: asal,
      ke: Math.round(asal + d),
      t0: performance.now(),
      T: Math.abs(d) > 1.5 ? 1800 : 1600,
      tulis: false,
    };
    mulaiSinar(d > 0 ? 1 : -1, putar.T * 0.91, true);
    if (Math.abs(d) < 0.5) putar.T = 500;
    putar.sendiri = !!sendiri;
    if (W.Bunyi) W.Bunyi.putar(d > 0 ? 1 : -1, putar.T, sendiri);
    S.minta(1);
  }
  function selesai() {
    rot = kini;
    putar = null;
    tata();
    vDepan(1);
    vTaut();
    if (!auto) return;
    if (++langkah >= n) {
      berhenti();
      return;
    }
    mulaiGaris();
  }
  const mulaiGaris = () => {
    sec.style.setProperty("--lama", kini === 4 ? "9.5s" : kini ? "7s" : "12s");
    sec.classList.remove("jalan");
    void garis.offsetWidth;
    sec.classList.add("jalan");
  };
  function berhenti(tombol) {
    auto = false;
    sec.classList.remove("jalan");
    sec.classList.add("henti");
    sec.classList.toggle("dijeda", tombol === true);
    tb.setAttribute("aria-label", tombol === true ? W.data.resume : W.data.pause);
    kakiL.henti(tombol === true);
    S.minta(1);
  }
  function lanjut() {
    auto = true;
    langkah = 0;
    sec.classList.remove("henti", "dijeda");
    tb.setAttribute("aria-label", W.data.pause);
    kakiL.henti(false);
    mulaiGaris();
    S.minta(1);
  }
  W.on(garis, "animationend", () => {
    if (auto && !putar) ke(kini + 1, true);
  });
  W.on(tb, "click", () => {
    const diam = !sec.classList.contains("dijeda");
    simpanJeda(diam);
    if (diam) berhenti(true);
    else lanjut();
  });
  panah.forEach((b, i) =>
    W.on(b, "click", () => {
      if (putar) return;
      berhenti();
      ke(kini + (i ? 1 : -1));
    }),
  );
  /* wait a moment: pointer over it, keyboard inside it, hidden tab, scrolled away */
  const tahan = { tunjuk: 0, fokus: 0, sembunyi: 0, jauh: 0 },
    tt = (k, v) => {
      tahan[k] = v;
      sec.classList.toggle("tahan", Object.values(tahan).some(Boolean));
    };
  for (const e of [$(".lima"), $(".papar")]) {
    W.on(e, "pointerover", (v) => {
      if (v.pointerType === "mouse") tt("tunjuk", 1);
    });
    W.on(e, "pointerout", (v) => {
      if (v.pointerType === "mouse") tt("tunjuk", 0);
    });
  }
  W.on(sec, "focusin", (e) => {
    if (e.target.matches(":focus-visible") && e.target !== tb) tt("fokus", 1);
  });
  W.on(sec, "focusout", () => tt("fokus", 0));
  W.on(document, "visibilitychange", () => {
    tt("sembunyi", document.hidden ? 1 : 0);
    S.minta(1);
  });
  W.on(window, "scroll", () => tt("jauh", scrollY > S.H * 0.5 ? 1 : 0), { passive: true });

  let geser = 0;
  tautan.forEach((a, i) => {
    W.on(a, "dragstart", (e) => e.preventDefault());
    W.on(a, "click", (e) => {
      if (geser > 8) {
        e.preventDefault();
        return;
      }
      if (i === 1 && kini === 1 && !putar && e.detail) {
        const b = a.getBoundingClientRect(),
          x = (e.clientX - b.left - b.width / 2) / b.width;
        if (Math.abs(x) > 0.24) {
          e.preventDefault();
          berhenti();
          vPutar(x > 0 ? 1 : -1, 4.5);
          if (W.Bunyi) W.Bunyi.kartu();
          return;
        }
      }
      if (i === kini && !putar) {
        /* a click on a light of the Earth opens the atlas at that place */
        const r = sec.getBoundingClientRect(),
          p = !i && e.detail && lampuDi(e.clientX - r.left, e.clientY - r.top);
        if (!i) a.href = W.data.atlas_href + (p ? "#" + p.i : "");
        return;
      }
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      berhenti();
      ke(i);
    });
    W.on(a, "pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        arahkan = i;
        S.minta(1);
      }
    });
    W.on(a, "pointerleave", () => {
      arahkan = -1;
      S.minta(1);
    });
    W.on(a, "focus", () => {
      if (a.matches(":focus-visible")) {
        arahkan = i;
        S.minta(1);
      }
    });
    W.on(a, "blur", () => {
      arahkan = -1;
      S.minta(1);
    });
  });
  W.on(window, "keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || scrollY > S.H * 0.5 || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))
      return;
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    berhenti();
    ke(kini + d);
  });
  /* one turn of the wheel, one push on a touchpad or one key = the next whole screen. The browser alone springs back after a
     small turn. A touchpad goes on sending for a second after the push: that is still the same push */
  {
    const html = document.documentElement,
      kaki = $(".kaki-lapang"),
      atas = (e) => Math.round(e.getBoundingClientRect().top + scrollY);
    let akhir = 0,
      kapan = -1e4,
      kuat = 0,
      puncak = 0,
      jumlah = 0,
      arah = 0,
      tuju = 0;
    /* the way there takes most of a second and starts and ends softly: the browser's own glide crosses two thirds of the screen
       in a seventh of a second, which makes some people dizzy. A new push in the middle goes on at the same speed */
    const LAMA = 850;
    let luncur = null;
    const selesai = () => {
      if (!luncur) return;
      cancelAnimationFrame(luncur.id);
      luncur = null;
      html.style.scrollSnapType = "";
    };
    const luncurKe = (y1) => {
      const v0 = luncur ? luncur.v : 0,
        y0 = scrollY,
        t0 = performance.now(),
        g = { id: 0, v: v0, y: y0 };
      if (luncur) cancelAnimationFrame(luncur.id);
      luncur = g;
      html.style.scrollSnapType = "none";
      const maju = (t) => {
        /* somebody else moved the page (the keyboard, a link, the scroll bar): leave it there */
        if (Math.abs(scrollY - g.y) > 3) return selesai();
        const k = Math.min(1, Math.max(0, (t - t0) / LAMA)),
          a = k * k * (3 - 2 * k),
          b = k * (1 - k) * (1 - k) * LAMA;
        const y = y0 + (y1 - y0) * a + v0 * b;
        g.v = ((y1 - y0) * 6 * k * (1 - k)) / LAMA + v0 * (1 - k) * (1 - 3 * k);
        scrollTo({ top: k < 1 ? y : y1, behavior: "instant" });
        g.y = scrollY;
        if (k < 1) g.id = W.requestAnimationFrame(maju);
        else selesai();
      };
      g.id = W.requestAnimationFrame(maju);
    };
    /* a finger takes hold of the page; a mouse button may be on its way to a link, so the glide goes on */
    W.on(window, "pointerdown", (e) => e.pointerType === "touch" && selesai());
    /* the foot is longer than the screen on a phone: inside it the page scrolls as always */
    const diKaki = (a) => kaki.offsetHeight > S.H + 1 && scrollY > atas(kaki) - (a > 0 ? 2 : -2);
    const langkah = (a, t) => {
      const y = t - kapan < 900 ? tuju : scrollY,
        batas = html.scrollHeight - S.H,
        henti = $$('#awal, .lanjutan > section, [data-celah="darat-lagi"]').map((e) => Math.min(batas, atas(e))),
        ke = a > 0 ? henti.find((h) => h > y + 2) : henti.findLast((h) => h < y - 2);
      kapan = t;
      if (ke === undefined) return;
      tuju = ke;
      if (TENANG) scrollTo({ top: ke, behavior: "auto" });
      else luncurKe(ke);
    };
    W.on(
      window,
      "wheel",
      (e) => {
        const a = Math.sign(e.deltaY);
        if (
          !a ||
          e.ctrlKey ||
          e.defaultPrevented ||
          !html.classList.contains("layar-penuh") ||
          Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
          diKaki(a)
        )
          return;
        e.preventDefault();
        const t = e.timeStamp,
          d = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1),
          sejak = t - kapan,
          dorong =
            a !== arah ||
            t - akhir > 180 ||
            (sejak > 420 && d > kuat * 1.6 + 8) ||
            (sejak > 700 && d > 30 && d >= puncak * 0.9);
        akhir = t;
        kuat = d;
        if (dorong) {
          jumlah = 0;
          puncak = 0;
        }
        puncak = Math.max(puncak, d);
        /* a push counts from four points on: a finger resting on the touchpad is no push */
        const belum = jumlah < 4;
        jumlah += d;
        if (!belum || jumlah < 4 || (a === arah && sejak < 350)) return;
        arah = a;
        langkah(a, t);
      },
      { passive: false },
    );
    W.on(window, "keydown", (e) => {
      const a = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": e.shiftKey ? -1 : 1 }[e.key];
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || !html.classList.contains("layar-penuh"))
        return;
      if (
        e.target.closest("input, textarea, select, [contenteditable]") ||
        (e.key === " " && e.target.closest("a, button"))
      )
        return;
      if (diKaki(a)) return;
      e.preventDefault();
      if (e.timeStamp - kapan > 250) langkah(a, e.timeStamp);
    });
  }
  /* swipe: the ring follows the finger, then settles at the nearest place */
  W.on(sec, "pointerdown", (e) => {
    geser = 0;
    if (e.pointerType === "mouse" || putar) return;
    sentuhAn = { id: e.pointerId, x: e.clientX, y: e.clientY, r: rot, aktif: false, t: e.timeStamp };
  });
  W.on(sec, "pointermove", (e) => {
    const q = sentuhAn;
    if (!q || q.id !== e.pointerId) return;
    const dx = e.clientX - q.x;
    geser = Math.max(geser, Math.abs(dx));
    if (!q.aktif) {
      if (Math.abs(dx) < 9) return;
      q.aktif = true;
      sec.setPointerCapture(q.id);
      sec.classList.add("putar");
      berhenti();
    }
    rot = q.r - jepit(dx / (G.X * 0.62), -1.15, 1.15);
    S.minta(1);
  });
  const lepas = (e) => {
    const q = sentuhAn;
    if (!q || q.id !== e.pointerId) return;
    sentuhAn = null;
    if (!q.aktif) return;
    const dx = e.clientX - q.x,
      cepat = Math.abs(dx) / Math.max(1, e.timeStamp - q.t) > 0.28;
    let t = Math.round(rot);
    if (t === Math.round(q.r) && (cepat || Math.abs(rot - q.r) > 0.26)) t += dx < 0 ? 1 : -1;
    if (e.type === "pointercancel") t = Math.round(q.r);
    kini = ((t % n) + n) % n;
    putar = {
      dari: rot,
      ke: t,
      t0: performance.now(),
      T: 620,
      tulis: false,
      lembut: 1,
      bunyi: t === Math.round(q.r),
    };
    if (W.Bunyi && Math.abs(rot - t) > 0.12) W.Bunyi.ayun(t > rot ? 1 : -1);
    S.minta(1);
  };
  W.on(sec, "pointerup", lepas);
  W.on(sec, "pointercancel", lepas);

  /* the Earth: alive, but it only turns while it is in front */
  const B = S.pasangBumi(tautan[0], {
    sendiri: true,
    bisaPutar: false,
    titik: 0,
    putarSendiri: 0,
    lon: 50,
    lat: 21,
  });
  B.lapis = LP;
  B.el.style.viewTransitionName = "bumi";
  /* the year that runs above the Earth, only while it is in front. It starts in 1240, when many lights are on; after 1900 it goes back to 570 */
  const M = W.Masa.pasang(B, { tenang: TENANG }),
    th = $(".tahun"),
    kb = $(".kabar");
  let kbLalu = null,
    kbU = [0, 0];
  M.saatTahun((y) => W.Masa.tulis(th, y));
  const lampuDi = (x, y) => {
    let k = null,
      d = 26;
    for (const q of M.spot || []) {
      if (q.on < 0.3 && !q.tanda) continue;
      const p = B.letak(q.p.c);
      if (!p || p[2] < 0.18) continue;
      const e = Math.hypot(p[0] - x, p[1] - y);
      if (e < d) {
        d = e;
        k = q.p;
      }
    }
    return k;
  };
  {
    const mulai = () => W.setTimeout(M.muat, 500);
    if (S.lukis && !(navigator.connection && navigator.connection.saveData))
      document.readyState === "complete" ? mulai() : W.on(window, "load", mulai);
  }
  /* the name of an event for a moment above its light, one after the other */
  function kabar() {
    const k = M.kabar,
      p = k && !putar && kini === 0 ? M.di(k.id) : null,
      q = p && B.letak(p.c),
      ada = q && q[2] > 0.18;
    if (ada && kbLalu !== k) {
      kb.innerHTML = "<span></span>";
      kb.firstChild.textContent = k.teks;
      kbLalu = k;
      kbU = [kb.firstChild.offsetWidth / 2, kb.firstChild.offsetHeight];
    }
    kb.classList.toggle("ada", !!ada);
    if (!ada) return;
    const y = q[1],
      x = q[0] - G.cx,
      m = Math.max(0, G.S / 2 + (G.hp ? 22 : 42) - kbU[0]),
      r = titik(2, 0),
      atap = G.cy + r.y + Math.max(44, G.S * r.s) / 2 + (G.hp ? 27 : 34);
    const pusat = B.y,
      atas = y - 24 - kbU[1],
      ruang = (a, b) => {
        const e = Math.max(Math.abs(a - pusat), Math.abs(b - pusat)),
          w = Math.sqrt(Math.max(0, B.r * B.r - e * e)) - kbU[0] - 4;
        if (w < 0) return null;
        const g = jepit(x, -w, w);
        return Math.abs(g - x) <= kbU[0] ? g : null;
      },
      di = ruang(atas, y - 20),
      ke_ = ruang(y + 20, y + 24 + kbU[1]);
    /* its words stand whole inside the Earth (moved as much as needed) or whole above it: the Earth's edge never cuts them. If there is no room above the light, they stand below it */
    const bawah = atas < atap || (di == null && ke_ != null && y - 18 > pusat - B.r),
      pas = bawah ? ke_ : di,
      gx = pas == null ? jepit(x, -m, m) : pas;
    kb.classList.toggle("bawah", bawah);
    kb.style.setProperty("--gx", (gx - x).toFixed(1) + "px");
    kb.style.transform = `translate(${q[0].toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  /* the clock of the landscape: stops with the pause button. of: how far the three layers of ground have moved, aw: the clouds */
  /* what each object does. h: 0 at the side, 1 in front (soft), t: seconds since it came to the front */
  const JALUR = [
    [0.22, 0.1, 0],
    [-0.24, -0.2, 2.2],
    [0.26, -0.22, 4.3],
    [-0.2, 0.1, 6.4],
    [0.22, 0.1, 8.4],
  ];
  /* the scroll: how far it is open (a spring that doesn't swing) and how far its writing has come. Half open at the side; it rolls up while it comes, then opens once in front */
  const gul = { b: 0.6, v: 0, t: 0.5 };
  function gulung(depan, datang, dj) {
    const m = depan ? 1 : datang ? 0.13 : 0.6,
      w = depan ? 2.9 : 4.2;
    if (TENANG) {
      gul.b = m;
      gul.t = depan ? 1.1 : 0.5;
      return;
    }
    for (let k = 0; k < 4; k++) {
      const d = dj / 4;
      gul.v += (w * w * (m - gul.b) - 2 * w * gul.v) * d;
      gul.b += gul.v * d;
    }
    if (datang && gul.b < 0.24) gul.t = 0;
    else if (depan) gul.t = Math.min(1.1, gul.t + dj * (gul.b > 0.3 ? 0.42 : 0));
    else if (!datang) gul.t += jepit(0.5 - gul.t, -dj * 1.1, dj * 1.1);
  }
  /* the three video screens: they turn one cover at a time, and the title below changes exactly when its cover passes in front. One list for both (W.data.films). They wait while a pointer or the focus is on the screens or the button */
  const vid = { g: 0, dari: 0, ke: 0, u: 1, diam: 0, sabar: 1.6, tahan: 0, fokus: 0, depan: 0 },
    vJudul = $$(".judul3 span"),
    vTombol = artikel[1].querySelector(".tombol"),
    vId = (i) => W.data.films[i];
  function vDepan(paksa) {
    const i = ((Math.round(vid.g) % 3) + 3) % 3;
    if (i === vid.depan && !paksa) return;
    vid.depan = i;
    const f = vId(i);
    if (!f) return;
    vJudul.forEach((e, k) => {
      e.classList.toggle("kini", k === i);
    });
    vTombol.href = f.href;
    vTombol.setAttribute("aria-label", f.watch);
    vTaut();
  }
  function vTaut() {
    const f = kini === 1 && !putar && vId(vid.depan),
      a = tautan[1],
      s1 = vId(vid.depan);
    if (s1) a.style.setProperty("--sampul", `url("${s1.cover}")`);
    a.href = f ? f.href : W.data.videos_href;
    a.setAttribute("aria-label", f ? f.watch : W.data.videos_name);
  }
  function vPutar(n_, sabar) {
    if (vid.u < 1) return;
    vid.dari = vid.g;
    vid.ke = vid.g + n_;
    vid.u = 0;
    vid.diam = 0;
    vid.sabar = sabar || 1.75;
    S.minta(1);
  }
  function langkahVideo(depan, dj) {
    if (TENANG && vid.u < 1) {
      vid.u = 1;
      vid.g = vid.ke;
      vDepan();
      return;
    }
    if (vid.u < 1) {
      vid.u = Math.min(1, vid.u + dj / 1.15);
      vid.g = vid.u >= 1 ? ((vid.ke % 3) + 3) % 3 : campur(vid.dari, vid.ke, mulus(vid.u));
      vDepan();
      return;
    }
    if (!depan || TENANG) {
      vid.diam = 0;
      vid.sabar = 1.6;
      return;
    }
    if (vid.tahan || vid.fokus) {
      vid.diam = Math.min(vid.diam, 0.6);
      return;
    }
    vid.diam += dj;
    if (vid.diam > vid.sabar) vPutar(1);
  }
  for (const e of [tautan[1], vTombol]) {
    W.on(e, "pointerenter", (v) => {
      if (v.pointerType === "mouse") vid.tahan = 1;
    });
    W.on(e, "pointerleave", () => {
      vid.tahan = 0;
    });
    W.on(e, "focus", () => {
      vid.fokus = e.matches(":focus-visible") ? 1 : 0;
    });
    W.on(e, "blur", () => {
      vid.fokus = 0;
    });
  }
  const adegan = {
    video(h, t) {
      let g = vid.g;
      if (uji && uji[0] === "video") {
        const m = [1.5, 3.3, 5.1],
          k = t % 7.2;
        g = 0;
        if (t > 0) for (const q of m) g += mulus(jepit((k - q) / 1.15, 0, 1));
      }
      return {
        layar: [0, 1, 2].map((i) => {
          const a = ((i - g) * Math.PI * 2) / 3,
            c = Math.cos(a),
            s = Math.sin(a),
            l = jepit((c + 0.5) / 1.5, 0, 1);
          return {
            i,
            x: s * 0.485,
            z: (c - 1) * 0.3,
            y: -0.012 * (1 - l),
            hadap: -s * 0.62,
            miring: s * 0.1,
            muka: halus(0.8, 1, c),
          };
        }),
      };
    },
    /* the words appear just above the edge of the mushaf, never over its verses, then rise between (on a phone: before) the names behind. The mushaf itself is still */
    quran(h, t) {
      const hp = G.hp,
        jeda = hp ? 1.7 : 1.8,
        T = 6 * jeda,
        umur = hp ? 3.3 : 3.9,
        jalan = hp ? 0.115 : 0.07 * 1.34,
        uk = Math.min(hp ? 0.46 : 0.62, (G.sela - jalan * G.S) / (0.36 * G.S)),
        k0 = [];
      for (let i = 0; i < 6; i++) {
        const a = ((((t - i * jeda) % T) + T) % T) / umur;
        if (a >= 1 || (t < i * jeda && !TENANG)) continue;
        const s = 0.72 + 0.28 * halus(0, 0.45, a);
        k0.push({
          i,
          x: (i % 2 ? 1 : -1) * jalan * (hp ? 1.7 : 1),
          y: hp ? 0.475 + a * 0.235 : 0.45 + a * 0.66,
          s: uk * s,
          al: halus(0, 0.16, a) * (1 - halus(0.68, 1, a)) * h,
          p:
            0.28 * Math.exp(-Math.pow((a - 0.4) / 0.09, 2)) +
            0.55 * (1 - halus(0, 0.2, a)) +
            0.45 * halus(0.62, 0.92, a),
        });
      }
      return { kata: k0, nyala: h * (0.8 + 0.2 * Math.sin(t * 1.3)) };
    },
    naskah() {
      return { buka: gul.b, tulis: gul.t };
    },
    kitab(h, t) {
      const T = 8.4,
        k = ((t % T) + T) % T;
      let i = 0;
      while (i < 3 && JALUR[i + 1][2] < k) i++;
      const a = JALUR[i],
        b = JALUR[i + 1],
        u = mulus(jepit((k - a[2]) / (b[2] - a[2]), 0, 1)),
        g = h;
      return {
        lup: [
          campur(0.22, campur(a[0], b[0], u), g) + 0.19,
          campur(0.1, campur(a[1], b[1], u) - 0.05 * Math.sin(u * Math.PI), g) + 0.19,
        ],
      };
    },
  };
  const RASIO = L.RASIO;
  const hidup = [0, 0, 0, 0, 0],
    sejak = [0, 0, 0, 0, 0];
  let jam = 0,
    tl = 0,
    rotLalu = 0,
    op = 1;
  const of = [310, 30, 26];
  let aw = 0,
    yL = 0;
  /* clouds above the ground: on the first screen, and again at the foot of the page */
  const satuAwan = (tn, w, sk, aw) => (n, mulai, lb, naikan, cepat, k, kb) => {
    const j = w + lb + 80,
      x = ((((mulai - aw * cepat + lb + 40) % j) + j) % j) - lb - 40;
    return { n, x, y: tn - naikan * sk, w: lb, k, cermin: 1, kabut: kb };
  };
  const awanTanah = (tn, w, H, hp, sk, aw) => {
    const awan = satuAwan(tn, w, sk, aw);
    return hp
      ? [
          awan("hampar", w * 0.55, w * 0.8, 40, 1.1, 0.6, 0.75),
          awan("panjang", w * 1.25, w * 0.62, 118, 1.7, 0.62, 0.4),
          awan("gumul", -w * 0.28, w * 0.98, 24, 2.6, 1, 0.45),
        ]
      : [
          awan("hampar", w * 0.6, w * 0.24, 44, 1.5, 0.55, 0.8),
          awan("panjang", w * 0.745, w * 0.2, 66, 1.9, 0.7, 0.6),
          awan("gumul", w * 1.02, w * 0.15, 74, 2.2, 0.62, 0.7),
          awan("gumul", w * 0.03, Math.min(w * 0.35, H * 0.8), 30, 2.8, 1, 0.45),
        ];
  };
  const kakiL = L.mendarat(S, $(".kaki-lapang"), {
    rapat: (hp) => (hp ? 1.62 : 1.42),
    awan: awanTanah,
    celah: (w, H, hp) =>
      celah.flatMap((q) =>
        q.awan.map(([n, x, lb, turun, cepat, k, cm]) => ({
          n,
          x: w * x,
          y: q.y + q.h * turun,
          w: Math.min(w * lb * (hp ? 2.1 : 1), (q.h * 0.86) / RASIO[n]),
          k,
          cermin: cm,
          kabut: 0,
          cepat,
        })),
      ),
    mt: (nm, tn, w, H, hp) =>
      nm === "pagi" || nm === "sore"
        ? hp
          ? [w * 0.9, tn - H * 0.125]
          : [w * 0.905, tn - H * 0.17]
        : [w * 1.03, tn - H * 0.44],
  });
  let detak = 0,
    atasL = "",
    lapisK = "";
  S.atur((o, S, dt) => {
    if (!G) return;
    const t = performance.now(),
      y0 = -S.y;
    const beku = sec.classList.contains("dijeda") || TENANG,
      dj = beku || t - tl > 200 ? 0 : (t - tl) / 1000;
    jam += dj;
    tl = t;
    if (putar) {
      const u = W.Orbit.beku != null ? W.Orbit.beku : Math.min(1, (t - putar.t0) / putar.T),
        e = putar.lembut ? 1 - Math.pow(1 - u, 3) : mulus(u);
      rot = campur(putar.dari, putar.ke, e);
      if (u > 0.74 && !putar.tulis) {
        putar.tulis = true;
        tata();
        sec.classList.remove("putar");
      }
      putar.u = u;
      /* the sound of what arrives: together with its movement, never after it (the kitab: when it opens, from open_book.js) */
      if (!putar.bunyi && u >= (putar.lembut && kini !== 3 ? 0.3 : TIBA[kini])) {
        putar.bunyi = 1;
        if (kini !== 4 && W.Bunyi) W.Bunyi.tiba(kini, putar.sendiri);
      }
      if (u >= 1) selesai();
      else o.lagi = true;
    }
    if (putar || sentuhAn) o.kunci = "r" + rot.toFixed(4) + "t" + t;
    const arah = 1,
      W_ = S.W,
      H = S.H,
      g = (o.langit = L.langit(S, arah)),
      hp = G.hp;
    o.t = jam;
    const nm = S.alih && S.alih[1] < 0.5 ? S.alih[0] : document.documentElement.dataset.cahaya,
      rendah = nm === "pagi" || nm === "sore"; /* the morning and the evening sun stand low above the ground */
    /* scrolling = rising into the sky: the ground sinks, the sky gets higher, highest at the part Belajar, then it lands at the foot of the page */
    const naikke =
        H *
        (0.7 * halus(0, hp ? 0.4 : 0.52, S.y / H) +
          (G.bel
            ? 0.62 *
              halus(G.bel.y - H * 1.1, G.bel.y - H * 0.25, S.y) *
              (1 - halus(G.bel.y + G.bel.h - H * 0.6, G.bel.y + G.bel.h + H * 0.3, S.y))
            : 0)),
      tn = G.tanah + naikke,
      rapat = campur(G.turun, 1, halus(0, 0.5, S.y / H)),
      dn = tn - G.tanah,
      gelap = g.tinta ? 0.5 : 1,
      sk = jepit(H / 695, 0.86, 1.35);
    /* everything drifts slowly to the left, what is near faster; a turn of the ring gives a small push */
    const dr = Math.min(0.2, Math.abs(rot - rotLalu));
    rotLalu = rot;
    if (!TENANG) {
      of[0] += dj * 1.3 + dr * 9;
      of[1] += dj * 2.7 + dr * 20;
      of[2] += dj * 5 + dr * 40;
      aw += dj + dr * 9;
    }
    op += ((putar && !putar.tulis ? 0 : 1) - op) * (1 - Math.exp(-dt * 12));
    o.lapang = {
      mt: rendah
        ? hp
          ? [W_ * 0.9, tn - H * 0.125]
          : [W_ * 0.905, tn - H * 0.17]
        : nm === "siang"
          ? [W_ * 1.03, tn - H * 0.44]
          : hp
            ? [W_ * 0.8, 62 + (G.langit - 62) * 0.5 + dn * 0.7]
            : [W_ * 0.905, H * 0.5 + dn * 0.7],
      mtKuat: nm !== "malam" ? 1 : hp ? 1 - halus(H * 0.06, H * 0.22, S.y) : 1 - halus(H * 0.1, H * 0.42, naikke),
      hor: tn,
      rapat,
      tanah: tn - 14,
      geser: -jam * 0.12,
      tulisan: hp ? [W_ / 2, G.p.y + y0 + G.teks, 210, 120] : [W_ / 2, G.p.y + y0 + G.p.h * 0.755, 330, 118],
      awan: awanTanah(tn, W_, H, hp, sk, aw),
      darat: { y: tn, sk, of, ayun: jam * 0.8 },
    };
    const orbit = {
      tembus: 1,
      hor: tn + S.y - G.p.y,
      rapat,
      skala: H,
      benda: [],
    }; /* what is painted on the canvas of the orbit; the colour of its haze still comes from the sky behind it */
    const sr = beku ? null : langkahSinar(t);
    if (!sinar && !putar && !beku && S.y < H * 0.5 && t - sinarLalu > 7000) mulaiSinar(1, 2000, false);
    if (beku) {
      sinar = null;
      kil = null;
    }
    let kilat = null;
    if (kil) {
      const g_ = (t - kil.t0) / 780;
      if (g_ >= 1) kil = null;
      else kilat = [kil.ar * -campur(-1.45, 1.45, halus(0, 1, g_)) * -1, 0.85 * Math.pow(Math.sin(Math.PI * g_), 0.8)];
    }
    let bergerak = false;
    /* while it turns everything is a little smaller, so nothing passes behind or below the foot of another */
    const cil =
      1 -
      0.15 *
        (putar
          ? Math.sin(Math.PI * jepit(putar.u || 0, 0, 1))
          : sentuhAn
            ? halus(0, 1, 2 * Math.abs(rot - Math.round(rot)))
            : 0);
    const daftar = N.map((nama, i) => {
      const q = titik(i, rot),
        mau = arahkan === i && !(q.z > 0.98) ? 1 : 0;
      naik[i] += (mau - naik[i]) * (TENANG ? 1 : 1 - Math.exp(-dt * 9));
      if (Math.abs(mau - naik[i]) > 0.01) bergerak = true;
      const z = naik[i],
        u = G.S * q.s * (1 + 0.1 * z) * cil,
        kb = 0.27 * Math.pow(jepit(q.j, 0, 1), 0.8) * gelap * (1 - 0.75 * z),
        x = G.cx + q.x,
        y = G.cy + q.y - 5 * z;
      return { i, nama, q, u, kb, x, y, z };
    }).sort((a, b) => a.q.z - b.q.z);
    /* floating: all five go slowly up and down, each at its own pace, the nearer the further. Names, arrows and the line of the orbit are still. Those at the sides and behind float a little above their place, so their lowest point doesn't touch their name. They follow the clock of the landscape: never a jump, and they stop with the pause button */
    const apung = (d) => {
      if (TENANG) return 0;
      const z = d.q.z,
        A = hp ? 3 + 1.66 * (z + 0.809) : (4.5 + 2.76 * (z + 0.809)) * jepit(G.S / 290, 0.84, 1.04);
      return (
        A *
        (Math.sin((jam * 6.2832) / [6.7, 7.4, 6.2, 7.9, 7.1][d.i] + [0, 2.2, 4.1, 0.9, 5.3][d.i]) -
          0.75 * (1 - halus(0.45, 1, z)))
      );
    };
    const sn = (d) => halus(0.35, 1, d.q.z);
    for (const d of daftar) {
      if (d.nama === "bumi") {
        B.x = d.x;
        B.y = d.y + apung(d);
        B.oy = y0 + G.p.y;
        B.r = d.u / 2;
        B.diam = d.q.z < 0.97 || !!putar || beku || S.y > H * 0.6;
        if (!B.diam) B.awanG -= 0.0016 * dj;
        kabar();
        orbit.benda.push({
          bumi: 1,
          x: d.x,
          y: d.y,
          r: d.u / 2,
          kabut: d.kb,
          kilat: d.i === kini && d.q.z > 0.9 ? kilat : null,
          sinar: sn(d),
          sinarR: G.S * 1.35,
        });
        orbit.benda[orbit.benda.length - 1].y = B.y;
        continue;
      }
      const di = uji && uji[0] === d.nama ? 1 : 0;
      if (di) {
        hidup[d.i] = uji[1];
        sejak[d.i] = uji[2];
        if (d.nama === "naskah") {
          gul.b = 1;
          gul.t = 1.1;
        }
      } else {
        const mau = d.i === kini && !sentuhAn && (!putar || putar.u > 0.93) ? 1 : 0;
        if (d.nama === "naskah") gulung(mau, !mau && d.i === kini && !!putar && !putar.lembut, dj);
        hidup[d.i] = TENANG ? mau : jepit(hidup[d.i] + (mau ? dj / 1.9 : -dj / 0.9), 0, 1);
        const v = d.nama === "video";
        if (v) langkahVideo(mau, dj);
        if (d.nama === "kitab" && W.KitabBuka) {
          const r = titik(2, 0),
            q1 = titik(1, 0);
          W.KitabBuka.langkah(
            mau,
            kini > 2,
            dj,
            G.cy + r.y + Math.max(44, G.S * r.s) / 2 + (hp ? 27 : 34),
            Math.abs(q1.x) - (G.S * q1.s) / 2,
          );
        }
        if (TENANG) sejak[d.i] = d.nama === "quran" ? 9.6 : d.nama === "kitab" ? 2.4 : 0;
        else if (mau || hidup[d.i] > 0) sejak[d.i] += dj;
        else sejak[d.i] = 0;
      }
      orbit.benda.push(
        Object.assign(
          { n: d.nama, x: d.x, y: d.y + apung(d), s: d.u * (hp ? 0.91 : 1) },
          adegan[d.nama](halus(0, 1, hidup[d.i]), sejak[d.i]),
          {
            kilat: d.i === kini && d.q.z > 0.9 ? kilat : null,
            sinar: sn(d),
            sinarR: G.S * 1.35,
            kabut: d.kb,
            terang: 1 + 0.05 * jepit(d.q.z, 0, 1) + 0.1 * d.z,
            kilau: Math.sin(d.q.a) * 1.05 + 0.16 + S.geser[0] * 0.34 * jepit(d.q.z, 0, 1),
            kuat: 0.35 + 0.65 * jepit(d.q.z, 0, 1) + 0.4 * d.z,
          },
        ),
      );
    }
    const sela = [];
    daftar.forEach((d) => {
      if (d.i === kini) return;
      const b = Math.max(44, G.S * d.q.s);
      sela.push([G.cx + d.q.x, G.cy + d.q.y + b / 2 + (hp ? 15 : 19), NM[d.i] / 2 - (hp ? 2 : 3), 12 * op]);
    });
    const px = G.S / 2 + (hp ? 47 : 72),
      py = G.cy + G.Y * 0.955;
    sela.push([G.cx - px, py, hp ? 11 : 12, hp ? 17 : 19], [G.cx + px, py, hp ? 11 : 12, hp ? 17 : 19]);
    orbit.orbit = {
      x: G.cx,
      y: G.cy,
      X: G.X,
      Y: G.Y,
      D: G.D,
      C: G.c,
      k: g.tinta ? 0.86 : 0.92,
      sinar: sr,
      sela,
    };
    const oL = { langit: g, t: jam, nama: o.nama, bumi: B.gambar, lapang: orbit };
    /* the large scroll in the part Bahan Dakwah: open as far as one has scrolled. It stands in the page too; painted by the orbit's canvas, then copied to its place */
    if (gd && LP) {
      const a = gd.y + y0;
      if (a < H * 1.15 && a + gd.h > -60 && LP.P.bendaAda(L.LAP[g.nama] ? g.nama : "siang")) {
        const u = TENANG ? 1 : halus(0.98, 0.4, a / H),
          k = [
            u.toFixed(4),
            nm,
            S.alih ? S.alih[1].toFixed(3) : 1,
            S.geser[0].toFixed(3),
            LP.P.muatan,
            LP.pix,
            gl.s,
          ].join();
        if (k !== gl.kunci) {
          gl.kunci = k;
          gulungKe(g, u);
        }
      }
    }
    {
      const kl = LP && nm + (S.alih ? S.alih[1].toFixed(2) : "") + LP.P.muatan;
      if (LP && (S.y < G.p.y + LP.tinggi + 80 || kl !== lapisK)) {
        lapisK = kl;
        LP.gambar(oL);
      }
    } /* out of sight: still, except when the light changes */
    if (Math.abs(S.y - yL) > 0.4) {
      yL = S.y;
      sec.style.setProperty("--pudar", (1 - halus(0.06, 0.24, S.y / H)).toFixed(3)); /* gone before the dark sky is behind its dark letters */
      const dk = kakiL.warna(g, S.y + 40),
        c = L.warnaDi(g, 0.5, Math.max(0, ((tn - 40) / H) * rapat)).map((v, i) =>
          Math.round((dk ? v + (dk[0][i] - v) * dk[1] : v) * 255),
        );
      const v = `rgb(${c})`;
      if (v !== atasL) {
        atasL = v;
        const e = $(".atas");
        if (e) e.style.setProperty("--l-atas", v);
      }
    }
    kakiL.gerak(g, nm, jam, aw, of);
    const ramai = S.y < H || tn < H + 130 * sk || o.lapang.awan.some((q) => q.y > 0 && q.y - q.w * 0.42 < H);
    o.kunci = (o.kunci || o.nama) + "|" + tn.toFixed(1) + (ramai ? "|" + S.y.toFixed(1) : "");
    if (bergerak) o.lagi = true;
    else if (!beku && !putar && !document.hidden)
      W.setTimeout(
        () => S.minta(++detak % (!ramai ? 4 : hp ? 1 : 2) === 0 ? 1 : undefined),
        hp || S.y > H ? 30 : 0,
      ); /* the sky moves at most 5 px a second: on a laptop every second frame is enough, the orbit keeps every frame */
  });
  W.atEnd(() => diamkan());
  W.Orbit = {
    masa: M,
    ke,
    berhenti,
    lanjut,
    set(r) {
      rot = r;
      kini = ((Math.round(r) % n) + n) % n;
      tata();
      vDepan(1);
      vTaut();
      S.minta(1);
    },
    vid,
    get G() {
      return G;
    },
    uji(n_, h, t) {
      uji = n_ ? [n_, h, t] : null;
      S.minta(1);
    },
    maju(d) {
      jam += d;
      of[0] += d * 1.3;
      of[1] += d * 2.7;
      of[2] += d * 5;
      aw += d;
      S.minta(1);
    },
    get keadaan() {
      return { rot, hidup, sejak, kini, jam, gul };
    },
    titik,
  };
  /* ten words: click to hear a word and see its meaning; click again to hear it again. Recordings of single words from Quran.com, cut from .. to (ms) as in Belajar. One sound at a time */
  const kata = $$(".bintang button"),
    hit = $("#hitung"),
    POTONG = W.data.words,
    rekaman = [];
  let bicara = null;
  /* a quarter: length of each piece = how often its word occurs, of all words of the Qur'an */
  const sp = $(".seperempat"),
    pot = $$(".sp-isi i", sp);
  pot.forEach((e, i) => {
    W.on(e, "pointerenter", () => kata[i].classList.add("disebut"));
    W.on(e, "pointerleave", () => kata[i].classList.remove("disebut"));
  });
  if (window.IntersectionObserver && !TENANG) {
    const o = new W.IntersectionObserver(
      (x) => {
        if (x[0].isIntersecting) {
          o.disconnect();
          sp.classList.add("tumbuh");
        }
      },
      { threshold: 0.6 },
    );
    o.observe(sp);
  } else sp.classList.add("tumbuh");
  const muat = (i) => rekaman[i] || (rekaman[i] = Object.assign(new Audio(POTONG[i].voice), { preload: "auto" }));
  const diamkan = () => {
    if (!bicara) return;
    bicara.a.pause();
    bicara.b.classList.remove("bunyi");
    bicara = null;
    if (W.Bunyi) W.Bunyi.tahan(false);
  };
  function ucapkan(i) {
    diamkan();
    const a = muat(i),
      { from: dari, to: sampai } = POTONG[i],
      q = (bicara = (W.Bunyi && W.Bunyi.tahan(true), { a, b: kata[i] })),
      jaga = () => {
        if (bicara !== q) return;
        if (a.currentTime * 1000 >= sampai - 12 || a.ended) diamkan();
        else W.requestAnimationFrame(jaga);
      };
    const mulai = () => {
      if (bicara !== q) return;
      a.currentTime = dari / 1000;
      a.play()
        .then(() => {
          if (bicara !== q) {
            a.pause();
            return;
          }
          q.b.classList.add("bunyi");
          jaga();
        })
        .catch(() => {
          if (bicara === q) diamkan();
        });
    };
    if (a.readyState >= 1) mulai();
    else {
      W.on(a, "loadedmetadata", mulai, { once: true });
      a.load();
    }
  }
  let semua = false;
  kata.forEach((b, i) => {
    W.on(b, "pointerdown", () => muat(i));
    W.on(b, "click", () => {
      b.setAttribute("aria-expanded", true);
      ucapkan(i);
      /* whoever taps one word taps the next: now fetch the other nine too (about 50 KB each) */
      if (!semua) W.setTimeout(() => kata.forEach((_, j) => muat(j)), 600);
      semua = true;
      const k = kata.filter((x) => x.getAttribute("aria-expanded") === "true").length;
      pot.forEach((e, j) => {
        e.classList.toggle("ini", j === i);
        e.classList.toggle("kenal", kata[j].getAttribute("aria-expanded") === "true");
      });
      hit.textContent = POTONG[i].times + " " + (k === kata.length ? W.data.all_open : W.data.opened.replace("#", k));
    });
    W.on(b, "pointerover", () => {
      muat(i);
      pot.forEach((e, j) => e.classList.toggle("ini", j === i));
    });
  });
  if ("IntersectionObserver" in window) {
    const p = new W.IntersectionObserver((x) => x.forEach((v) => v.target.classList.toggle("jauh", !v.isIntersecting)));
    ["#tema", ".lentera"].forEach((s) => {
      const e = $(s);
      if (e) p.observe(e);
    });
    /* the objects of the themes are fetched when one comes near them */
    const tema = $("#tema");
    if (tema) {
      const dekat = new W.IntersectionObserver(
        (x) => {
          if (!x[0].isIntersecting) return;
          dekat.disconnect();
          tema.classList.add("dekat");
        },
        { rootMargin: "1200px" },
      );
      dekat.observe(tema);
    }
    new W.IntersectionObserver((x) =>
      document.documentElement.classList.toggle("lewat-orbit", !x[0].isIntersecting),
    ).observe(sec);
  }
  if (TENANG) berhenti();
  else if (mauDiam()) berhenti(true);
  else mulaiGaris();
}
