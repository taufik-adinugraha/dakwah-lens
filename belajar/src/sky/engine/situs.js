/* Situs: the heart of every page. The canvas behind the page and its frames, measuring, the header that leaves while
 * reading on and comes back, the hour that changes while someone is here, the Earth that a page may show. */
export function situs(W) {
  const { jepit } = W.Langit,
    D = document,
    akar = D.documentElement,
    $ = (s, e = D) => e.querySelector(s),
    $$ = (s, e = D) => [...e.querySelectorAll(s)];
  const TENANG = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S = { lukis: null, bumi: null, kecil: null, pengatur: [], ukuran: [], TENANG, W: 0, H: 0, y: 0 };

  /* ---------- the canvas behind the page ---------- */
  const kanvas = D.createElement("canvas");
  kanvas.id = "langit";
  kanvas.setAttribute("aria-hidden", "true");
  let kotor = true,
    kunci = "",
    pix = 1,
    tLalu = 0,
    jam = 0,
    lambat = 0,
    siap = false,
    jalan = false;
  const lebarLayar = () => akar.clientWidth,
    tinggiLayar = () => {
      const t = kanvas.clientHeight;
      return t || innerHeight;
    };
  const posisi = (e) => {
    let y = 0,
      x = 0;
    for (let n = e; n; n = n.offsetParent) {
      y += n.offsetTop;
      x += n.offsetLeft;
    }
    return { x, y, w: e.offsetWidth, h: e.offsetHeight };
  };
  function ukur() {
    S.W = lebarLayar();
    S.H = tinggiLayar();
    S.tinggi = akar.scrollHeight;
    if (S.lukis) S.lukis.ukur(S.W, S.H, pix);
    S.ukuran.forEach((f) => f(S));
    kunci = "";
    minta();
  }
  /* the light comes from the device's clock (../light.ts, set by the head script). When the hour changes while someone is here, the sky goes over slowly */
  const cahaya = () =>
    /^(pagi|siang|sore|malam)$/.test(akar.dataset.cahaya) ? akar.dataset.cahaya : "siang";
  let peralihan = null;
  function tengokJam() {
    const c = W.Langit.cahayaJam();
    if (c === akar.dataset.cahaya) return;
    const lama = cahaya();
    akar.dataset.cahaya = c;
    peralihan = { dari: lama, t: performance.now() };
    $$("meta[name=theme-color]").forEach((m) => {
      m.content = getComputedStyle(akar).getPropertyValue("--l-atas");
    });
    D.dispatchEvent(new CustomEvent("cahaya", { detail: c }));
    minta(1);
  }
  W.setInterval(() => {
    if (!D.hidden) tengokJam();
  }, 30000);
  /* what one frame starts from; ruang.js (or the page itself) adds the sky through S.atur */
  function keadaan() {
    const y = S.y,
      o = { nama: cahaya(), t: jam };
    if (peralihan) {
      const u = Math.min(1, ((S.cepat || 1) * (performance.now() - peralihan.t)) / 24000);
      o.kunci = "x" + u.toFixed(4);
      o.lagi = true;
      S.alih = [peralihan.dari, u];
      if (u >= 1) {
        peralihan = null;
        S.alih = null;
      }
    }
    o.langit = W.Lapang.langit(S, 1);
    if (S.bumi && !S.bumi.sendiri) {
      const b = S.bumi,
        p = b._p || (b._p = posisi(b.el));
      b.x = p.x + p.w / 2;
      b.y = p.y + p.h / 2 - y;
      b.r = p.w / 2;
    }
    if (S.bumi && !S.bumi.lapis) o.bumi = S.bumi.gambar;
    return o;
  }
  function bingkai(t) {
    jalan = false;
    const dt = Math.min(0.05, (t - tLalu) / 1000 || 0.016),
      nyambung = t - tLalu < 60;
    tLalu = t;
    S.y = Math.max(0, scrollY);
    let gerak = false;
    if (S.bumi) gerak = (S.bumi.langkah(dt) && bumiTampak()) || S.bumi.seret;
    if (TENANG && !(S.bumi && (S.bumi.seret || S.bumi.tuju))) gerak = false;
    if (gerak && !TENANG) jam += dt;
    const o = keadaan();
    if (S.bumi) {
      const a = tujuG[0] - S.geser[0],
        b = tujuG[1] - S.geser[1];
      if (Math.abs(a) + Math.abs(b) > 0.003) {
        const k = 1 - Math.exp(-dt * 5);
        S.geser[0] += a * k;
        S.geser[1] += b * k;
        o.lagi = true;
        if (!S.bumi.lapis) kotor = true;
      }
    }
    for (const f of S.pengatur) f(o, S, dt);
    S.o = o;
    if (S.bumi && S.bumi.tataNama) S.bumi.tataNama();
    if (S.lukis) {
      const k = [
        o.kunci || o.nama,
        S.bumi && !S.bumi.lapis ? [S.bumi.x, S.bumi.y, S.bumi.r].map((v) => v.toFixed(1)).join() : "",
      ].join("|");
      if (k !== kunci || kotor || (gerak && !S.bumi.lapis)) {
        kunci = k;
        S.lukis.gambar(o);
        if (!siap) {
          siap = true;
          akar.classList.add("siap");
        }
      }
      if (nyambung && gerak) {
        lambat = lambat * 0.94 + (dt > 0.026 ? 0.06 : 0);
        if (lambat > 0.55 && pix > 1) {
          pix = Math.max(1, pix * 0.75);
          lambat = 0;
          S.lukis.ukur(S.W, S.H, pix);
          kunci = "";
        }
      }
    }
    kotor = false;
    nav();
    if (gerak || o.lagi) minta();
  }
  /* an Earth on a canvas of its own in the page (b.lapis): b.x and b.y are its place on that canvas, b.ox and b.oy the canvas's place on the screen */
  const bumiTampak = () => {
    const b = S.bumi,
      y = b.y + (b.oy || 0);
    return b.ada > 0 && y + b.r > 0 && y - b.r < S.H;
  };
  function minta(k) {
    if (k !== undefined) kotor = true;
    if (!jalan) {
      jalan = true;
      W.requestAnimationFrame(bingkai);
    }
  }

  /* ---------- the header ---------- */
  let yLalu = 0,
    arahY = 0,
    turun = false;
  function nav() {
    const y = S.y,
      d = y - yLalu;
    if (Math.abs(d) > 0.5) {
      arahY = Math.sign(d) === Math.sign(arahY) ? arahY + d : d;
      yLalu = y;
    }
    const t = y < 60 ? false : arahY > 24 ? true : arahY < -10 ? false : turun;
    if (t !== turun) {
      turun = t;
      akar.classList.toggle("turun", t);
    }
    akar.classList.toggle("lewat", y > 40);
  }

  /* ---------- to another page: the Earth is kept as a picture, so the browser can carry it over ---------- */
  W.on(window, "pageswap", (e) => {
    // /admin has the old look and no soft change; begun here all the same, it would end there as a script error.
    if (e.viewTransition && /^(\/id)?\/admin(\/|$)/.test(new URL(e.activation?.entry?.url || location.href).pathname)) {
      e.viewTransition.ready.catch(() => {});
      return e.viewTransition.skipTransition();
    }
    const b = S.bumi;
    if (!b || !S.lukis || !bumiTampak()) return;
    try {
      const L = b.lapis,
        lagi = () => (L ? L.lagi() : S.lukis.gambar(S.o)),
        k = L ? L.pix : pix;
      lagi();
      const c = D.createElement("canvas"),
        r = b.r * 1.12,
        n = Math.min(900, Math.round(r * 2 * k));
      c.width = c.height = n;
      const g = c.getContext("2d");
      g.drawImage(L ? L.kanvas : kanvas, (b.x - r) * k, (b.y - r) * k, r * 2 * k, r * 2 * k, 0, 0, n, n);
      g.globalCompositeOperation = "destination-in";
      const m = g.createRadialGradient(n / 2, n / 2, n * 0.43, n / 2, n / 2, n * 0.47);
      m.addColorStop(0, "#000");
      m.addColorStop(1, "transparent");
      g.fillStyle = m;
      g.fillRect(0, 0, n, n);
      b.el.append(c);
      b.ada = 0;
      lagi();
    } catch {}
  });
  W.on(window, "pageshow", (e) => {
    if (e.persisted) {
      if (S.bumi) {
        $$("canvas", S.bumi.el).forEach((c) => c.remove());
        S.bumi.ada = 1;
      }
      ukur();
    }
  });

  /* the graphics chip let go of a canvas: everything goes over to the ready pictures */
  S.padam = (e) => {
    if (e) e.preventDefault();
    akar.classList.remove("siap", "bumi-hidup");
    akar.classList.add("tanpa-gl");
    S.lukis = null;
  };

  /* ---------- start ---------- */
  function mulai() {
    W.panggung.prepend(kanvas);
    const kk = $("[aria-current] .bumi-kecil");
    if (kk) S.kecil = W.Bumi.kecil(kk);
    pix = Math.min(2, devicePixelRatio || 1);
    /* ?gl=0 in the address: the page as it is without WebGL; ?pix=1: with fewer pixels */
    const q = new URLSearchParams(location.search);
    if (q.get("pix")) pix = +q.get("pix");
    if (q.get("gl") !== "0") S.lukis = W.Langit.buat(kanvas);
    akar.classList.toggle("tanpa-gl", !S.lukis);
    if (S.lukis) W.on(kanvas, "webglcontextlost", S.padam);
    ukur();
    W.on(window, "scroll", () => minta(), { passive: true });
    W.on(window, "resize", ukur);
    new W.ResizeObserver(() => {
      if (S.bumi) S.bumi._p = null;
      if (akar.scrollHeight !== S.tinggi || lebarLayar() !== S.W) ukur();
    }).observe(D.body);
    if (D.fonts)
      D.fonts.ready.then(() => {
        if (!W.alive) return;
        if (S.bumi) S.bumi._p = null;
        ukur();
      });
    W.on(window, "load", ukur);
    W.on(document, "visibilitychange", () => {
      tLalu = performance.now();
      if (!D.hidden) {
        tengokJam();
        minta(1);
      }
    });
  }
  /* the glint on the marble follows the pointer a little, or the tilt of the phone */
  S.geser = [0, 0];
  const tujuG = [0, 0];
  if (!TENANG) {
    if (matchMedia("(hover: hover)").matches)
      W.on(
        window,
        "pointermove",
        (e) => {
          if (!S.bumi) return;
          tujuG[0] = (e.clientX / S.W) * 2 - 1;
          tujuG[1] = 1 - (e.clientY / S.H) * 2;
          minta();
        },
        { passive: true },
      );
    else
      W.on(
        window,
        "deviceorientation",
        (e) => {
          if (!S.bumi || e.gamma == null) return;
          const a = jepit(e.gamma / 32, -1, 1),
            b = jepit((e.beta - 48) / 32, -1, 1);
          if (Math.abs(a - tujuG[0]) + Math.abs(b - tujuG[1]) < 0.02) return;
          tujuG[0] = a;
          tujuG[1] = b;
          minta();
        },
        { passive: true },
      );
  }
  /* the glint on buttons and glass boards follows the pointer */
  if (matchMedia("(hover: hover)").matches)
    W.on(
      window,
      "pointermove",
      (e) => {
        const t = e.target.closest && e.target.closest(".tombol,.papan,.kendali>*");
        if (!t) return;
        const r = t.getBoundingClientRect();
        t.style.setProperty("--sx", (((e.clientX - r.left) / r.width) * 100).toFixed(1) + "%");
        t.style.setProperty("--sy", (-30 + ((e.clientY - r.top) / r.height) * 40).toFixed(1) + "%");
      },
      { passive: true },
    );
  /* a large Earth in the page: <a class="bumi"> or <div …>. The page script calls bumi(W) (engine/bumi.js) first */
  S.pasangBumi = (el, op) => {
    S.bumi = W.Bumi.pasang(el, op);
    if (TENANG) S.bumi.putarSendiri = 0;
    el.style.viewTransitionName = "bumi";
    akar.classList.add("bersama-bumi");
    minta(1);
    return S.bumi;
  };
  /* that Earth on a canvas c in the page and not behind it: call l.ukur(width, height) when measuring and l.gambar(o) every frame. B.x, B.y and B.letak are then places on that canvas; put the canvas's place on the screen in B.oy (and B.ox) */
  S.lapisBumi = (B, c) => {
    const P = S.lukis && W.Bumi.kanvas(c);
    if (!P) {
      if (S.lukis) S.padam();
      return null;
    }
    W.on(c, "webglcontextlost", S.padam);
    let w = 0,
      h = 0,
      o_ = null;
    return (B.lapis = {
      kanvas: c,
      get pix() {
        return P.pix;
      },
      ukur(a, b) {
        w = a;
        h = b;
        P.ukur(a, b, S.lukis ? S.lukis.pix : P.pix);
      },
      gambar(o) {
        if (!S.lukis) return;
        if (S.lukis.pix !== P.pix) P.ukur(w, h, S.lukis.pix);
        o_ = o;
        P.gambar(o, B);
      },
      lagi() {
        if (o_) P.gambar(o_, B);
      },
    });
  };
  S.atur = (f) => {
    S.pengatur.push(f);
    minta(1);
  };
  S.saatUkur = (f) => {
    S.ukuran.push(f);
    if (S.W) f(S);
  };
  S.minta = minta;
  S.ukur = ukur;
  S.posisi = posisi;
  S.$ = $;
  S.$$ = $$;
  /* the foot moves only while it is in view */
  const kakiEl = $(".kaki-lapang");
  if (kakiEl) {
    kakiEl.classList.add("diam");
    new W.IntersectionObserver((e) => kakiEl.classList.toggle("diam", !e.at(-1).isIntersecting)).observe(
      kakiEl,
    );
  }
  W.Situs = S;
  mulai();
}
