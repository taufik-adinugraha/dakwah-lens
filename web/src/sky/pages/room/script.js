/* The room of one question: the glass lens over it, the poster with its QR code, and the row of other rooms. The article
   on its sheet is looked after by reading/baca.js, the discussion by Discussion.tsx. `W.data.room` has the question. */
import { bagian } from "@/sky/engine/bagian";

export function start(W) {
  bagian(W);
  const S = W.Situs,
    B = W.B,
    G = W.Bagian,
    { $, $$, TENANG } = S,
    D = document,
    akar = D.documentElement,
    data = W.data.room;
  const E = (t, k, i) => {
      const e = D.createElement(t);
      if (k) e.className = k;
      if (i != null) e.textContent = i;
      return e;
    },
    hp = () => S.W < 760,
    halus = (u) => u * u * (3 - 2 * u);
  $$('.muka-r a[href^="#"]').forEach((a) =>
    W.on(a, "click", (e) => {
      const t = $(a.getAttribute("href"));
      if (!t || e.metaKey || e.ctrlKey) return;
      e.preventDefault();
      const y = t.getBoundingClientRect().top + scrollY - (t.id === "diskusi" ? 88 : 120);
      B.gulir(y, Math.abs(y - scrollY) > innerHeight * 2.5);
      history.replaceState(history.state, "", a.getAttribute("href"));
      const pikiran = $("#pikiran");
      if (t.id === "diskusi" && pikiran) pikiran.focus({ preventScroll: true });
      if (t.id.startsWith("lensa")) {
        t.tabIndex = -1;
        t.focus({ preventScroll: true });
        $$(".sampai").forEach((x) => x.classList.remove("sampai"));
        t.classList.add("sampai");
      }
    }),
  );

  /* the sky of the first screen; it stops once the sheet of the article is in the middle of the screen (baca.js) */
  W.Ruang.pasang({
    rapat: [2.0, 2.8],
    tinggi: 1.5,
    bulanRendah: true,
    bulanDi: (nm, tn, w, H) => (nm !== "malam" || w > 759 ? null : [w * 0.84, tn - H * 0.105]),
    awan: 1,
  });
  W.Ruang.tinta($$("#awal .alat-baca,.tanya-l,.rak-l span"));

  /* ---------- the lens ---------- */
  const pp = $(".papan-q"),
    rk = $$(".rak-l button");
  if (pp && rk.length) {
    const lb = $(".lensa-besar", pp),
      il = $(".isi-l", pp),
      jd = $("#judul"),
      tl = $(".tanya-l"),
      kl = $("#ke-lensa"),
      M = 1.34;
    let L = { x: 0, y: 0, o: 0, s: 1 },
      T = null,
      sapu = null,
      ditarik = false,
      jalan = 0,
      tk = 0,
      pilihan = -1,
      gt = 0,
      d = 190;
    const lukis = () => {
      lb.style.opacity = L.o.toFixed(3);
      lb.style.transform = `translate3d(${(L.x - d / 2).toFixed(1)}px,${(L.y - d / 2).toFixed(1)}px,0) scale(${L.s.toFixed(3)})`;
      il.style.transform = `translate3d(${(d / 2 - L.x * M).toFixed(1)}px,${(d / 2 - L.y * M).toFixed(1)}px,0) scale(${M})`;
      il.style.opacity = halus(Math.max(0, Math.min(1, (L.s - 0.5) / 0.35))).toFixed(2);
    };
    /* where it rests: small, at the upper right of the chosen object, never over words */
    const rumah = () => {
      const a = pp.getBoundingClientRect(),
        e = $(".bd", rk[Math.max(0, pilihan)]),
        b = e.getBoundingClientRect(),
        w = e.offsetWidth;
      return [b.left + b.width / 2 - a.left + w * 0.5, b.top + b.height / 2 - a.top - w * 0.3, (hp() ? 34 : 46) / d];
    };
    const pulang = (langsung) => {
      const r = rumah();
      if (langsung || TENANG) {
        T = null;
        L = { x: r[0], y: r[1], s: r[2], o: 1 };
        lukis();
      } else {
        T = r;
        mulai();
      }
    };
    const maju = (t) => {
      jalan = 0;
      const dt = Math.min(0.034, (t - tk) / 1000 || 0.016);
      tk = t;
      if (sapu) {
        const u = Math.min(1, (t - sapu.t0) / sapu.lama),
          [hx, hy, hs] = rumah(),
          w = pp.offsetWidth,
          h = pp.offsetHeight,
          q = halus(u),
          v = 1 - q,
          n = halus(Math.min(1, Math.sin(Math.PI * u) * 1.5));
        L.x = v ** 3 * hx + 3 * v * v * q * (w * -0.24) + 3 * v * q * q * (w * 1.24) + q ** 3 * hx;
        L.y = hy + (h * 0.5 - hy) * n;
        L.s = hs + (1 - hs) * n;
        L.o = Math.min(1, u * 9);
        lukis();
        if (u >= 1) {
          sapu = null;
          pulang(true);
        }
      } else if (T) {
        const k = 1 - Math.exp(-dt * 11);
        L.x += (T[0] - L.x) * k;
        L.y += (T[1] - L.y) * k;
        L.s += (T[2] - L.s) * k;
        L.o += (1 - L.o) * k;
        lukis();
        if (Math.abs(T[0] - L.x) + Math.abs(T[1] - L.y) < 0.15 && Math.abs(T[2] - L.s) < 0.003 && L.o > 0.99) return;
      }
      if (sapu || T) bangun();
    };
    const bangun = () => {
        if (!jalan) {
          jalan = W.requestAnimationFrame(maju);
        }
      },
      mulai = () => {
        if (!jalan) tk = performance.now();
        bangun();
      };
    const pilih = (k, diam) => {
      k = (k + rk.length) % rk.length;
      pilihan = k;
      rk.forEach((b, i) => b.setAttribute("aria-pressed", i === k));
      if (!diam) kl.href = "#lensa" + (k + 1);
      const isiT = () => {
        tl.textContent = rk[k].dataset.t;
        tl.classList.remove("ganti");
      };
      clearTimeout(gt);
      if (TENANG || diam) isiT();
      else {
        tl.classList.add("ganti");
        gt = W.setTimeout(isiT, 190);
      }
      if (!diam && !sapu && !ditarik) pulang();
    };
    const ukur = () => {
      d = lb.offsetWidth;
      il.style.width = jd.offsetWidth + "px";
      if (pilihan >= 0 && !sapu && !ditarik) pulang(true);
    };
    S.saatUkur(ukur);
    rk.forEach((b, i) => W.on(b, "click", () => pilih(i)));
    G.panah($("#awal"), (v) => pilih(pilihan + v));
    pilih(0, true);
    /* the glass follows the pointer; on a phone it is drawn along with a finger */
    const ikut = (e) => {
        const a = pp.getBoundingClientRect();
        sapu = null;
        ditarik = true;
        T = [e.clientX - a.left, e.clientY - a.top - (e.pointerType === "mouse" ? 0 : 46), 1];
        mulai();
      },
      lepas = () => {
        if (!ditarik) return;
        ditarik = false;
        pulang();
      };
    let pg = false;
    if (!TENANG) {
      W.on(pp, "pointermove", (e) => {
        if (e.pointerType === "mouse" || pg) ikut(e);
      });
      W.on(pp, "pointerdown", (e) => {
        if (e.pointerType !== "mouse") {
          pg = true;
          ikut(e);
        }
      });
      W.on(pp, "pointerleave", lepas);
      ["pointerup", "pointercancel"].forEach((n) =>
        W.on(window, n, () => {
          if (pg) {
            pg = false;
            lepas();
          }
        }),
      );
    }
    if (!TENANG)
      W.setTimeout(() => {
        if (scrollY < 40 && !ditarik) {
          T = null;
          sapu = { t0: performance.now(), lama: 2000 };
          mulai();
        }
      }, 260);
  }

  /* ---------- the poster, 1080 x 1080 ---------- */
  const cv = $("#lembar-p"),
    url = "dakwah-lens.id/m/" + data.room,
    tanya = data.parts.join(" ").trim();
  if (cv) {
    const judul = getComputedStyle($(".gelar")).fontFamily,
      teks = getComputedStyle(D.body).fontFamily;
    async function poster() {
      const g = cv.getContext("2d"),
        N = 1080;
      try {
        await Promise.all([D.fonts.load(`60px ${judul}`, tanya), D.fonts.load(`600 40px ${teks}`), D.fonts.ready]);
      } catch (_) {}
      const L = g.createLinearGradient(0, 0, 0, N);
      [
        ["#0c1a5c", 0],
        ["#23307f", 0.38],
        ["#5a4aa8", 0.66],
        ["#c07fb4", 0.86],
        ["#ffc796", 1],
      ].forEach(([c, p]) => L.addColorStop(p, c));
      g.fillStyle = L;
      g.fillRect(0, 0, N, N);

      /* the stars are always in the same places */
      let a = 7;
      const acak = () => (a = (a * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 150; i++) {
        const y = acak() * 640;
        g.globalAlpha = (1 - y / 640) * (0.25 + acak() * 0.75);
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(acak() * N, y, 0.8 + acak() * 1.7, 0, 7);
        g.fill();
      }
      g.globalAlpha = 1;

      /* the question as large as it can be */
      const kt2 = tanya.split(" ");
      let f = 104,
        br;
      for (; f > 50; f -= 2) {
        g.font = `${f}px ${judul}`;
        br = [""];
        for (const w of kt2) {
          const x = br[br.length - 1],
            y = x ? x + " " + w : w;
          if (g.measureText(y).width > 936) br.push(w);
          else br[br.length - 1] = y;
        }
        if (br.length <= 6 && br.length * f * 1.16 < 560) break;
      }
      const warnaDari = data.parts[0] ? data.parts[0].split(" ").length : 0;
      let n = 0;
      g.textBaseline = "alphabetic";
      g.shadowColor = "rgba(4,10,48,.55)";
      g.shadowBlur = 18;
      br.forEach((b, i) => {
        let x = 72;
        for (const w of b.split(" ")) {
          g.fillStyle = n >= warnaDari ? "#d3c7ff" : "#fff";
          g.fillText(w, x, 92 + f * 0.82 + i * f * 1.16);
          x += g.measureText(w + " ").width;
          n++;
        }
      });
      g.shadowBlur = 0;

      /* the object of the theme, lower right */
      await new Promise((r) => {
        const im = new Image();
        im.onload = () => {
          const s = Math.min(370 / im.width, 340 / im.height),
            w = im.width * s,
            h = im.height * s;
          g.shadowColor = "rgba(20,10,60,.5)";
          g.shadowBlur = 40;
          g.shadowOffsetY = 24;
          g.drawImage(im, N - 72 - w, N - 66 - h, w, h);
          g.shadowBlur = 0;
          g.shadowOffsetY = 0;
          r();
        };
        im.onerror = r;
        im.src = data.picture;
      });

      /* the QR code: one figure per square, from the server */
      const [m, hx] = data.qr,
        bit = [...hx]
          .map((c) => parseInt(c, 16).toString(2).padStart(4, "0"))
          .join("")
          .replace(/^0*1/, ""),
        u = 6,
        x0 = 72,
        q = m * u + 40,
        y0 = N - 72 - q;
      g.fillStyle = "#fff";
      g.beginPath();
      g.roundRect(x0, y0, q, q, 18);
      g.fill();
      g.fillStyle = "#0c1a5c";
      for (let i = 0; i < m * m; i++)
        if (bit[i] === "1") g.fillRect(x0 + 20 + (i % m) * u, y0 + 20 + ((i / m) | 0) * u, u + 0.3, u + 0.3);
      g.fillStyle = "#1b0f45";
      g.font = `700 34px ${teks}`;
      g.fillText(kata.ask, x0 + q + 26, y0 + 44);
      g.font = `600 27px ${teks}`;
      kata.scan.split("\n").forEach((b, i) => g.fillText(b, x0 + q + 26, y0 + 84 + i * 34));
      g.font = `600 25px ${teks}`;
      g.fillStyle = "#1b0f45";
      g.fillText("dakwah-lens.id", x0 + q + 26, y0 + q - 10);
    }
    /* drawn when it is about to be seen, or asked for */
    let siap = null;
    const kata = data.words,
      jadi = () => siap || (siap = poster());
    if (W.IntersectionObserver) {
      const o = new W.IntersectionObserver(
        (e) => {
          if (e.some((x) => x.isIntersecting)) {
            jadi();
            o.disconnect();
          }
        },
        { rootMargin: "900px" },
      );
      o.observe(cv);
    } else jadi();
    const blob = async () => {
        await jadi();
        return new Promise((r) => cv.toBlob(r, "image/png"));
      },
      nama = `dakwah-lens_${data.room}_poster.png`;
    W.on($("#unduh-p"), "click", async () => {
      const b = await blob(),
        a = E("a");
      a.href = URL.createObjectURL(b);
      a.download = nama;
      D.body.append(a);
      a.click();
      a.remove();
      W.setTimeout(() => URL.revokeObjectURL(a.href), 9000);
    });
    W.on($("#cetak-p"), "click", async () => {
      await jadi();
      let w = $(".cetak-poster");
      if (!w) {
        w = E("div", "cetak-poster");
        D.body.append(w);
        W.atEnd(() => w.remove());
      }
      const im = E("img");
      im.alt = tanya;
      im.src = cv.toDataURL("image/png");
      await im.decode().catch(() => {});
      w.replaceChildren(im);
      akar.classList.add("poster-saja");
      W.on(window, "afterprint", () => akar.classList.remove("poster-saja"), { once: true });
      print();
    });
    W.on($("#bagi-p"), "click", async (e) => {
      const t = e.currentTarget;
      try {
        const b = await blob(),
          fl = new File([b], nama, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [fl] })) {
          await navigator.share({ files: [fl], text: tanya + " https://" + url });
          return;
        }
      } catch (x) {
        if (x && x.name === "AbortError") return;
      }
      B.bagi({ title: tanya, text: tanya, url: "https://" + url }, t);
    });
  }

  /* ---------- the other rooms: a row of objects; the one in the middle shows its question ---------- */
  const dr = $(".deret");
  if (!dr) return;
  const dl = $("ul", dr),
    rk2 = $$("a", dl),
    tr = $(".tanya-r"),
    kr = $(".ket-r"),
    br2 = $("#buka-r"),
    bki = $(".kiri", dr),
    bka = $(".kanan", dr);
  let k0 = -1,
    gl = 0,
    sendiri = 0;
  const tengah = (k) => rk2[k].parentNode.offsetLeft - (dl.clientWidth - rk2[k].parentNode.offsetWidth) / 2;
  const ke = (k, diam) => {
    k = Math.max(0, Math.min(rk2.length - 1, k));
    if (!diam) {
      sendiri = performance.now();
      dl.scrollTo({ left: tengah(k), behavior: TENANG ? "auto" : "smooth" });
    }
    if (k === k0) return;
    k0 = k;
    const a = rk2[k];
    rk2.forEach((x, i) => x.classList.toggle("terpilih", i === k));
    bki.disabled = !k;
    bka.disabled = k === rk2.length - 1;
    const f = () => {
      tr.textContent = $("b", a).textContent;
      tr.classList.remove("ganti");
    };
    clearTimeout(gl);
    if (TENANG || !tr.textContent) f();
    else {
      tr.classList.add("ganti");
      gl = W.setTimeout(f, 160);
    }
    kr.replaceChildren(...$("small", a).cloneNode(true).childNodes);
    br2.href = a.href;
  };
  rk2.forEach((a, i) => {
    /* the first tap brings a room to the middle, the second opens it */
    W.on(a, "click", (e) => {
      if (i === k0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      ke(i);
    });
    W.on(a, "focus", () => {
      if (a.matches(":focus-visible")) ke(i);
    });
  });
  W.on(bki, "click", () => ke(k0 - 1));
  W.on(bka, "click", () => ke(k0 + 1));
  G.panah(dr, (v) => ke(k0 + v));
  let gs = 0;
  W.on(
    dl,
    "scroll",
    () => {
      clearTimeout(gs);
      gs = W.setTimeout(() => {
        if (performance.now() - sendiri < 700) return;
        const m = dl.scrollLeft + dl.clientWidth / 2;
        let z = 0,
          j = 1e9;
        rk2.forEach((a, i) => {
          const q = Math.abs(a.parentNode.offsetLeft + a.offsetWidth / 2 - m);
          if (q < j) {
            j = q;
            z = i;
          }
        });
        ke(z, true);
      }, 90);
    },
    { passive: true },
  );
  dr.classList.add("pilih-r");
  ke(hp() ? 0 : Math.min(3, rk2.length >> 1));
  S.saatUkur(() => {
    if (k0 >= 0) dl.scrollLeft = tengah(k0);
  });
  S.ukur();
}
