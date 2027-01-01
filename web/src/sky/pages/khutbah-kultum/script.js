/* The library. Khutbah and kultum hang on a round rack that turns. The scroll that comes to the front lies down and shows
   its title; a tap opens it, with its steps and passages. Everything it shows stands in the lists of the page (View.tsx):
   both kinds of this week are there, one hidden. Other weeks are links. The lists below are React's (Shelves.tsx): it
   hears from here which of the two was chosen, and says it when it was chosen there. */
import { bagian } from "@/sky/engine/bagian";
import { ketik } from "@/sky/engine/ketik";

export function start(W) {
  bagian(W);
  const S = W.Situs,
    R = W.Ruang,
    { $, $$, TENANG } = S,
    { jepit, halus } = W.Langit,
    D = document;
  R.pasang({ rapat: [2.1, 2.5], bulanRendah: true, tinggi: 1.3 });
  ketik(W);
  W.on(D, "isi-pustaka", () => {
    R.gambar($("#pustaka"));
    S.ukur();
  });
  if (!$(".rak")) return;
  const E = (t, k) => {
    const e = D.createElement(t);
    if (k) e.className = k;
    return e;
  };
  const JENIS = ["khutbah", "kultum"],
    bagi = (k) => $(`.semua[data-jenis="${k}"]`),
    M = Object.fromEntries(
      JENIS.map((k) => [
        k,
        (bagi(k) ? $$(".daftar-naskah > li", bagi(k)) : []).map((li) => ({
          t: li.dataset.t,
          w: +li.dataset.w,
          khusus: "khusus" in li.dataset,
          judul: $("h3", li).textContent,
          nama: $(".tema-n", li).textContent,
          href: $("a", li).getAttribute("href"),
          gambar: $("img", li),
          rinci: $(".rincian", li),
        })),
      ]),
    );
  const awal = $("#awal"),
    rak = $(".rak"),
    ul = $(".gantung"),
    g = $(".g-rak"),
    judul = $(".judul-g"),
    rinci = $(".rinci"),
    isiR = $(".isi-rinci"),
    kabar = $("#kabar"),
    jauh = $$(".rak-jauh"),
    jb = $$(".dua-jenis a[data-j]"),
    P = $$(".rak>svg path");
  const q = new URLSearchParams(location.search);
  let j = $(".dua-jenis [aria-current]").dataset.j,
    I = M[j],
    pos = Math.max(
      0,
      I.findIndex((x) => x.t === q.get("theme")),
    ),
    tuju = pos,
    kd = -1,
    buka = false,
    U = null,
    li = [],
    laju = 0,
    sw = 0,
    swv = 0,
    k = j === "kultum" ? 1 : 0,
    lf = 0,
    seret = null,
    jalan = 0,
    t0 = 0,
    sapa = !TENANG;
  const n = () => I.length,
    mod = (i) => ((i % n()) + n()) % n(),
    camp = (a, b, t) => a + (b - a) * t,
    PB = 0.42;

  /* ---------- where each scroll hangs ---------- */
  const titik = (a, u) => {
    const p = a + PB * Math.sin(a);
    return [Math.sin(p) * u.rx, Math.cos(p)];
  };
  function taruh() {
    if (!U || !n()) return;
    const N = n(),
      dekat = Math.round(pos),
      i0 = mod(dekat),
      tl = [],
      tujuL = (buka ? U.lb : U.lk) * (k > 0 && !buka ? camp(1, 0.8, k) : 1);
    lf = TENANG || !lf ? tujuL : lf + (tujuL - lf) * 0.16;
    if (Math.abs(lf - tujuL) < 0.6) lf = tujuL;
    g.style.setProperty("--lg", lf.toFixed(1));
    const Lf = lf * 1.14,
      Lv = camp(U.lv, U.lv * 0.56, k);
    li.forEach((e, i) => {
      let a = (i - pos) / N;
      a -= Math.round(a);
      const d = Math.abs(a) * N;
      a *= Math.PI * 2;
      const [x, z] = titik(a, U),
        c = 1 - halus(0.05, 0.92, d),
        s = camp(0.44, 1, Math.pow((z + 1) / 2, 1.15)),
        sc = camp(s, 1, c),
        y = U.cy + z * U.ry,
        X = I[i],
        tb = camp(0.9, 1.14, jepit((X.w - U.w0) / Math.max(1, U.w1 - U.w0), 0, 1));
      const pj = camp(Lv, Lf, c),
        tg = camp(24 + pj / 2, U.gt - (U.cy + U.ry), c),
        ay = sw * (1 - c),
        b = e._b;
      e.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${ay.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      e.style.zIndex = d < 0.5 ? 30 : 5 + Math.round((z + 1) * 9);
      e.style.opacity = camp(camp(0.34, 1, halus(-1, 0.35, z)), 1, c).toFixed(2);
      b[0].style.transform = `translateY(${tg.toFixed(1)}px) rotate(${(90 * (1 - c)).toFixed(1)}deg) scale(${(pj / 500).toFixed(3)},${((pj / 500) * camp(1.5, 1, c) * tb).toFixed(3)})`;
      b[1].style.transform = `translateY(${tg.toFixed(1)}px) scale(${(camp(0.68, 1, c) * U.bd).toFixed(3)})`;
      if (e._pt !== ((Lv + 40) | 0)) {
        e._pt = (Lv + 40) | 0;
        e.style.setProperty("--pt", e._pt);
      }
      const up = 24 * sc,
        l2 = (pj / 2) * 0.8 * sc * c,
        yb = y + tg * sc - (1 - c) * (pj / 2 - 5) * sc;
      if (z > -0.96)
        tl.push(
          c > 0.02
            ? `M${(U.x + x - l2).toFixed(1)} ${yb.toFixed(1)}L${(U.x + x).toFixed(1)} ${y.toFixed(1)}L${(U.x + x + l2).toFixed(1)} ${yb.toFixed(1)}`
            : `M${(U.x + x).toFixed(1)} ${y.toFixed(1)}V${(y + up).toFixed(1)}`,
        );
    });
    P[2].setAttribute("d", tl.join(""));
    if (i0 !== kd) isi(i0);
    let f = (i0 - pos) / N;
    f -= Math.round(f);
    const dp = Math.abs(f) * N,
      b = 1 - halus(0.03, 0.4, dp);
    g.style.setProperty("--b", b.toFixed(3));
    g.style.setProperty("--gx", titik(f * Math.PI * 2, U)[0].toFixed(1));
    g.classList.toggle("tiada", b < 0.02);
  }
  function putar(t) {
    const dt = Math.min(0.05, (t - t0) / 1000 || 0.016);
    t0 = t;
    const lama = pos;
    if (!seret) {
      pos += (tuju - pos) * (TENANG ? 1 : 1 - Math.exp(-dt * 5.2));
      if (Math.abs(tuju - pos) < 0.0015) pos = tuju;
    }
    const kt = j === "kultum" ? 1 : 0;
    k += (kt - k) * (TENANG ? 1 : 1 - Math.exp(-dt * 8));
    if (Math.abs(kt - k) < 0.004) k = kt;
    laju = (pos - lama) / dt;
    if (!TENANG) {
      swv += (-70 * (sw - jepit(laju * 5, -17, 17)) - 6 * swv) * dt;
      sw += swv * dt;
    }
    const tl = buka ? U.lb : U.lk * camp(1, 0.8, k),
      diam =
        !seret && pos === tuju && k === kt && Math.abs(sw) < 0.04 && Math.abs(swv) < 0.2 && Math.abs(lf - tl) < 0.7;
    if (diam) {
      sw = swv = 0;
    }
    taruh();
    if (diam) {
      jalan = 0;
      const p = mod(tuju);
      pos = tuju = p;
      taruh();
    } else jalan = W.requestAnimationFrame(putar);
  }
  const mulai = () => {
    if (!jalan) {
      t0 = performance.now();
      jalan = W.requestAnimationFrame(putar);
    }
  };
  const ke = (i) => {
      if (!n()) return;
      if (buka) tutup();
      tuju = i;
      mulai();
    },
    geser = (d) => n() > 1 && ke(Math.round(tuju) + d);

  /* ---------- the scroll at the front ---------- */
  function isi(i) {
    kd = i;
    const x = I[i];
    judul.textContent = x.judul;
    $(`.baca-g[data-jenis="${j}"] a`).setAttribute("href", x.href);
    ukurG();
    li.forEach((e, z) => {
      const f = z === i;
      e.classList.toggle("muka", f);
      const t = $("button", e);
      t.tabIndex = f ? 0 : -1;
      if (f) t.setAttribute("aria-expanded", buka);
      else t.removeAttribute("aria-expanded");
    });
    const tema = E("p", "tema-g");
    tema.textContent = x.nama;
    isiR.replaceChildren(tema, ...[...x.rinci.childNodes].map((e) => e.cloneNode(true)));
  }
  const ukurG = () => {
    const l = $(".lembar", g);
    g.style.setProperty("--ph", l.offsetHeight);
  };
  function tulis() {
    const p = new URL(location.href);
    if (j === "kultum") p.searchParams.set("tab", j);
    else p.searchParams.delete("tab");
    const x = I[mod(Math.round(tuju))];
    if (x) p.searchParams.set("theme", x.t);
    history.replaceState(history.state, "", p);
    /* a week keeps the kind, a kind keeps the week */
    [...jb, ...jauh].forEach((a) => {
      const u = new URL(a.href);
      if ((a.dataset.j || j) === "kultum") u.searchParams.set("tab", "kultum");
      else u.searchParams.delete("tab");
      a.setAttribute("href", u.pathname + u.search);
    });
  }
  const ukurLagi = () =>
    [200, 520, 1150].forEach((t) =>
      W.setTimeout(
        () => {
          ukurG();
          S.ukur();
        },
        TENANG ? 0 : t,
      ),
    );
  function bukaG() {
    if (!n() || buka) return;
    buka = true;
    g.classList.add("lebar");
    rinci.inert = false;
    $(".muka button", ul)?.setAttribute("aria-expanded", "true");
    mulai();
    ukurLagi();
    const y = U.gt - (S.W < 760 ? 118 : 150) + S.posisi(rak).y;
    if (y > scrollY) scrollTo({ top: y, behavior: TENANG ? "auto" : "smooth" });
  }
  function tutup() {
    if (!buka) return;
    buka = false;
    g.classList.remove("lebar");
    rinci.inert = true;
    $(".muka button", ul)?.setAttribute("aria-expanded", "false");
    mulai();
    ukurLagi();
  }
  W.on(isiR, "toggle", ukurLagi, true);
  W.on(g, "click", (e) => {
    if (e.target.closest("a,button,summary") || geserBaru || String(getSelection())) return;
    buka ? e.target.closest(".judul-g,.rol") && tutup() : bukaG();
  });

  W.on(D, "keydown", (e) => e.key === "Escape" && tutup());

  /* ---------- the rack, filled again ---------- */
  function rangkai() {
    I = M[j];
    const N = n();
    rak.hidden = !N;
    JENIS.forEach((k) => {
      $(`.kosong-rak[data-jenis="${k}"]`).hidden = k !== j || !!N;
      $(`.baca-g[data-jenis="${k}"]`).hidden = k !== j || !N;
    });
    $$(".rak .arah").forEach((b) => (b.hidden = N < 2));
    if (U && N) {
      const ws = I.map((x) => x.w);
      U.w0 = Math.min(...ws);
      U.w1 = Math.max(...ws);
    }
    while (li.length > N) li.pop().remove();
    while (li.length < N) {
      const e = E("li"),
        b = E("button"),
        ba = E("i", "batang"),
        r = E("img"),
        o = E("img", "bt"),
        nm = E("b");
      b.type = "button";
      b.append(nm);
      r.alt = o.alt = "";
      r.dataset.benda = "rol";
      r.width = 500;
      r.height = 78;
      o.width = o.height = 104;
      ba.append(r);
      e._b = [ba, o];
      e._n = nm;
      e.append(b, ba, o);
      const z = li.length;
      W.on(b, "click", () => {
        if (geserBaru) return;
        z === mod(Math.round(tuju)) && z === kd ? (buka ? tutup() : bukaG()) : dekati(z);
      });
      ul.append(e);
      li.push(e);
    }
    li.forEach((e, z) => {
      const x = I[z];
      if (x.gambar.dataset.benda) e._b[1].dataset.benda = x.gambar.dataset.benda;
      else delete e._b[1].dataset.benda;
      e._b[1].src = x.gambar.getAttribute("src");
      e._n.textContent = x.nama;
      $("button", e).setAttribute("aria-label", `${x.judul}, ${x.nama}`);
      const kh = $(".khas", e);
      if (x.khusus && !kh) {
        const c = E("i", "khas");
        e._b[1].after(c);
      } else if (!x.khusus && kh) kh.remove();
    });
    R.gambar(ul);
    kd = -1;
    jb.forEach((a) => {
      if (a.dataset.j === j) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    kecil();
  }
  const dekati = (z) => {
    let d = (z - mod(Math.round(pos))) / n();
    d -= Math.round(d);
    ke(Math.round(pos) + Math.round(d * n()));
  };

  /* ---------- the other kind of this week ---------- */
  function gantiJenis(baru) {
    if (baru === j) return;
    const t = I[mod(Math.round(tuju))]?.t;
    tutup();
    j = baru;
    rangkai();
    const z = Math.max(
      0,
      I.findIndex((x) => x.t === t),
    );
    if (TENANG) {
      pos = tuju = z;
    } else {
      pos = z - 0.62;
      tuju = z;
    }
    if (n()) {
      kd = -1;
      mulai();
    }
    tulis();
  }
  jb.forEach((b) =>
    W.on(b, "click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      gantiJenis(b.dataset.j);
      kabar.textContent = `${b.textContent}, ${n()}`;
      D.dispatchEvent(new CustomEvent("jenis-dari-rak", { detail: j }));
    }),
  );
  W.on(D, "jenis-ke-rak", (e) => gantiJenis(e.detail));

  /* ---------- finger, mouse, wheel, keyboard ---------- */
  let geserBaru = false;
  W.on(rak, "pointerdown", (e) => {
    if (e.button || n() < 2 || e.target.closest(".arah, .isi-rinci")) return;
    seret = {
      x: e.clientX,
      y: e.clientY,
      p: pos,
      id: e.pointerId,
      mulai: false,
      v: 0,
      t: e.timeStamp,
      lx: e.clientX,
    };
  });
  W.on(rak, "pointermove", (e) => {
    if (!seret || e.pointerId !== seret.id) return;
    const dx = e.clientX - seret.x;
    if (!seret.mulai) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - seret.y)) return;
      seret.mulai = true;
      seret.x = e.clientX;
      tutup();
      try {
        rak.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
    const dt = Math.max(1, e.timeStamp - seret.t);
    seret.v = 0.6 * seret.v + (0.4 * (e.clientX - seret.lx)) / dt;
    seret.t = e.timeStamp;
    seret.lx = e.clientX;
    pos = seret.p - (e.clientX - seret.x) / U.lg;
    tuju = pos;
    mulai();
  });
  const lepas = (e) => {
    if (!seret) return;
    const s = seret;
    seret = null;
    if (!s.mulai) return;
    geserBaru = true;
    W.setTimeout(() => {
      geserBaru = false;
    }, 60);
    let z = Math.round(pos - jepit(s.v * 340, -900, 900) / U.lg);
    const d = e.clientX - s.x;
    if (z === Math.round(s.p) && Math.abs(d) > 40) z += d < 0 ? 1 : -1;
    tuju = z;
    mulai();
    W.setTimeout(tulis, 700);
  };
  W.on(window, "pointerup", lepas);
  W.on(window, "pointercancel", lepas);
  W.on(rak, "dragstart", (e) => e.preventDefault());
  let rd = 0,
    rt = 0;
  W.on(
    rak,
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.2) return;
      e.preventDefault();
      rd += e.deltaX;
      if (Math.abs(rd) > 70 && performance.now() - rt > 160) {
        geser(rd > 0 ? 1 : -1);
        rd = 0;
        rt = performance.now();
      }
    },
    { passive: false },
  );
  $$(".rak .arah").forEach((b, z) =>
    W.on(b, "click", () => {
      geser(z ? 1 : -1);
      tulis();
      lapor();
    }),
  );
  const lapor = () => {
    const x = I[mod(Math.round(tuju))];
    if (x) kabar.textContent = `${x.judul}, ${x.nama}`;
  };
  W.Bagian.panah(awal, (d) => {
    geser(d);
    tulis();
    lapor();
    W.setTimeout(() => {
      if (ul.contains(D.activeElement)) $(".muka button", ul)?.focus({ preventScroll: true });
    }, 700);
  });

  /* ---------- the racks of other weeks: how many scrolls hang there isn't known here ---------- */
  const rol = new Image();
  rol.onload = () => kecil();
  function kecil() {
    const u = `/langit/rol-${R.cahaya()}.webp`;
    if (rol.getAttribute("src") !== u) return void (rol.src = u);
    if (!rol.naturalWidth) return;
    jauh.forEach((b) => {
      const cv = $("canvas", b),
        lw = cv.clientWidth,
        r = Math.min(2, devicePixelRatio || 1);
      if (!lw) return;
      const lh = (lw * 104) / 230,
        rx = lw * 0.43,
        ry = lh * 0.1,
        cy = lh * 0.2,
        N = 9;
      cv.width = lw * r;
      cv.height = lh * r;
      const c = cv.getContext("2d");
      c.scale(r, r);
      c.strokeStyle = getComputedStyle(b).getPropertyValue("--h");
      c.lineWidth = 1.3;
      c.beginPath();
      c.ellipse(lw / 2, cy, rx, ry, 0, 0, 7);
      c.stroke();
      Array.from({ length: N }, (_, i) => {
        const a = (i / N) * Math.PI * 2,
          p = a + 0.2 * Math.sin(a);
        return [Math.sin(p) * rx, Math.cos(p)];
      })
        .sort((a, b) => a[1] - b[1])
        .forEach(([x, z]) => {
          const s = camp(0.5, 1, (z + 1) / 2),
            Lp = lh * (j === "kultum" ? 0.34 : 0.56) * s,
            y = cy + z * ry,
            px = lw / 2 + x;
          c.globalAlpha = camp(0.45, 1, (z + 1) / 2);
          c.lineWidth = 0.8;
          c.beginPath();
          c.moveTo(px, y);
          c.lineTo(px, y + 5 * s);
          c.stroke();
          c.save();
          c.translate(px, y + 5 * s + Lp / 2);
          c.rotate(Math.PI / 2);
          c.drawImage(rol, -Lp / 2, -Lp * 0.12, Lp, Lp * 0.24);
          c.restore();
        });
      c.globalAlpha = 1;
    });
  }
  W.on(document, "cahaya", kecil);

  /* ---------- sizes ---------- */
  S.saatUkur(() => {
    const H = S.H,
      V = S.W,
      hp = V < 760,
      pdk = H < 690,
      lebih = Math.max(0, H - (hp ? 740 : 700)),
      /* the title, and below it the week */
      jt = (hp ? 66 : pdk ? 62 : 82) + lebih * 0.06,
      lp = jt + $("#judul").offsetHeight + (hp ? 4 : pdk ? 0 : 6) + lebih * 0.04,
      ry = hp ? 18 : 25 + Math.min(12, lebih * 0.05),
      cy = lp + (hp ? 34 : pdk ? 27 : 38) + ry,
      lk = hp ? Math.min(300, V * 0.77) : Math.min(520, 440 + lebih * 0.35);
    U = {
      x: V / 2,
      cy,
      ry,
      rx: hp ? V * 0.66 : Math.min(V * 0.43, 660),
      lk,
      lb: hp ? V - 34 : Math.min(640, V * 0.6),
      lv: hp ? 128 + Math.min(30, lebih * 0.1) : 176 + Math.min(50, lebih * 0.16),
      gt: cy + ry + (hp ? 42 : pdk ? 36 : 50),
      bd: hp ? 0.8 : pdk ? 0.84 : 1,
      lg: hp ? V * 0.42 : 260,
      w0: 0,
      w1: 1,
    };
    const ws = I.map((x) => x.w);
    if (n()) {
      U.w0 = Math.min(...ws);
      U.w1 = Math.max(...ws);
    }
    awal.style.setProperty("--jt", jt.toFixed(0));
    awal.style.setProperty("--lp", lp.toFixed(0));
    rak.style.setProperty("--gt", U.gt.toFixed(0));
    awal.style.setProperty("--jb", hp ? 14 : pdk ? 12 : 20);
    awal.style.setProperty("--jj", hp ? 14 : pdk ? 8 : 16 + lebih * 0.06);
    P[0].setAttribute("d", `M${U.x - U.rx} ${cy}A${U.rx} ${ry} 0 0 1 ${U.x + U.rx} ${cy}`);
    P[1].setAttribute("d", `M${U.x - U.rx} ${cy}A${U.rx} ${ry} 0 0 0 ${U.x + U.rx} ${cy}`);
    lf = 0;
    if (kd < 0 && n()) isi(mod(Math.round(pos)));
    ukurG();
    rak.style.setProperty("--pt-arah", (U.gt + (hp ? 96 : 100)).toFixed(0));
    /* on a narrow laptop nearer to the scroll, so that they don't lie on the week beside it */
    const luar = Math.max(64, Math.min(92, V * 0.385 - lk / 2 - 73));
    $$(".rak .arah").forEach((b, z) => {
      b.style.left = (hp ? (z ? V - 50 : -2) : V / 2 + (z ? 1 : -1) * (lk / 2 + luar) - 28).toFixed(0) + "px";
    });
    const by = S.posisi($(".dua-jenis")),
      jl = hp ? Math.min(150, V * 0.38) : Math.min(260, V * 0.17),
      ruangHp = H - (by.y + by.h) - 96;
    jauh.forEach((b) => {
      const kanan = b.classList.contains("kanan");
      b.style.setProperty("--jl", jl.toFixed(0));
      b.style.setProperty("--jx", (V * (hp ? (kanan ? 0.77 : 0.23) : kanan ? 0.885 : 0.115)).toFixed(0));
      b.style.setProperty(
        "--jy",
        (hp
          ? by.y - awal.offsetTop + by.h + Math.max(8, Math.min(40, (ruangHp - 100) / 2))
          : Math.min(H * 0.6, H - 250)
        ).toFixed(0),
      );
      $("canvas", b).style.display = hp && ruangHp < 84 ? "none" : "";
    });
    awal.classList.toggle("sempit", hp && ruangHp < 40);
    taruh();
    kecil();
  });
  rangkai();
  S.ukur();
  R.tinta([$(".dua-jenis"), ...jauh]);
  mulai();
  /* once: the rack turns a little and comes to rest, so one sees that it turns */
  if (sapa && n() > 3) {
    const p = pos;
    pos = p - 2.3;
    tuju = p;
    mulai();
  }
}
