/* The sound of the home page: like opening a window. It is on from the start (owner, 29 December 2026). Browsers only
   allow sound after the first click, touch or key on the page, so that is where it begins, softly; until then not one
   file is fetched. Who switches it off stays without it.
   The place follows the light of the page: birds and a light breeze in the morning, warm wind and far birds by day, a wind
   that calms down and the first crickets in the evening, crickets and thin air at night. No bells, no music.
   The objects: air that goes with the turning ring, and a small sound of what arrives in front. script.js and open_book.js
   call it through W.Bunyi.{putar, ayun, tiba, kartu, tahan}. The four files are /langit/bunyi-*.mp3; POTONG says where each
   piece begins and how long it is (seconds). */
export function sound(W) {
  const D = document,
    tb = D.querySelector(".suara-c"),
    AC = window.AudioContext || window.webkitAudioContext,
    KUNCI = "suara:v1:beranda",
    kosong = () => {},
    B = (W.Bunyi = { putar: kosong, ayun: kosong, tiba: kosong, kartu: kosong, tahan: kosong });
  if (!tb) return;
  if (!AC || !window.fetch) {
    tb.hidden = true;
    return;
  }
  const TENANG = !!(window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches);
  const POTONG = {
    burung: {
      lagu: [
        [0.1, 2.509],
        [2.729, 2.644],
        [5.493, 3.252],
        [8.865, 2.276],
        [11.261, 2.7],
      ],
      cicit: [
        [14.081, 1.4],
        [15.601, 1.65],
        [17.371, 1.65],
        [19.141, 1.7],
        [20.961, 1.65],
        [22.731, 1.6],
        [24.451, 1.35],
      ],
      kukur: [
        [25.921, 1.774],
        [27.815, 3.535],
        [31.47, 3.119],
        [34.709, 2.25],
      ],
    },
    jangkrik: {
      krik: [
        [0.1, 5.08],
        [5.3, 4.78],
        [10.2, 5.48],
        [15.8, 4.88],
        [20.8, 4.08],
        [25.0, 5.68],
        [30.8, 4.38],
        [35.3, 5.28],
      ],
    },
    benda: {
      udara: [
        [0.1, 1.75],
        [1.97, 1.75],
        [3.84, 1.75],
      ],
      ayun: [[5.71, 0.72]],
      bola: [[6.55, 2.1]],
      gulung: [[8.77, 1.9]],
      lembar: [[10.79, 0.95]],
      kartu: [
        [11.86, 0.34],
        [12.32, 0.34],
        [12.78, 0.34],
      ],
      kitab: [[13.24, 1.75]],
      klik: [[15.11, 0.16]],
    },
  };
  const kuat = (dB) => Math.pow(10, dB / 20),
    campur = (a, b, u) => a + (b - a) * u,
    jepit = (v, a, b) => Math.max(a, Math.min(b, v));

  /* each light. angin: loudness (dB), middle of its gusts (Hz), how lively. suara: pieces called at random: pause after it (s), loudness, place left to right, lp how far away, speed; tetap = one creature that stays in its place */
  const TEMPAT = {
    pagi: {
      angin: [-9.5, 2100, 0.75],
      suara: [
        { n: "cicit", jeda: [2.2, 8], dB: -4, kiri: [-0.8, 0.1], lp: 6500, mulai: 0.8 },
        { n: "cicit", jeda: [5, 15], dB: -10, kiri: [0.2, 0.9], lp: 4600, mulai: 3.4 },
        { n: "lagu", jeda: [7, 18], dB: -9, kiri: [-0.5, 0.7], lp: 4200, mulai: 5.5 },
        { n: "kukur", jeda: [14, 34], dB: -6, kiri: [-0.7, 0.7], lp: 900, mulai: 9 },
      ],
    },
    siang: {
      angin: [-8.5, 2400, 0.85],
      suara: [
        { n: "lagu", jeda: [13, 30], dB: -14, kiri: [-0.7, 0.7], lp: 3300, mulai: 4 },
        { n: "kukur", jeda: [16, 40], dB: -9, kiri: [-0.8, 0.8], lp: 800, mulai: 11 },
      ],
    },
    sore: {
      angin: [-9.5, 1800, 0.7],
      suara: [
        {
          n: "krik",
          jeda: [2.5, 8],
          dB: -4,
          kiri: [-0.55, -0.45],
          lp: 8000,
          laju: 0.985,
          tetap: 1,
          mulai: 1.4,
        },
        { n: "krik", jeda: [5, 14], dB: -9, kiri: [0.6, 0.7], lp: 6000, laju: 1.03, tetap: 1, mulai: 6 },
        { n: "kukur", jeda: [24, 50], dB: -6, kiri: [-0.3, 0.8], lp: 760, mulai: 12 },
      ],
    },
    malam: {
      angin: [-10.5, 1500, 0.6],
      suara: [
        { n: "krik", jeda: [0.5, 3], dB: -3, kiri: [-0.7, -0.6], lp: 8000, laju: 0.97, tetap: 1, mulai: 0.5 },
        { n: "krik", jeda: [0.8, 5], dB: -6, kiri: [0.5, 0.6], lp: 7000, laju: 1.02, tetap: 1, mulai: 1.8 },
        { n: "krik", jeda: [1, 6], dB: -9, kiri: [0.05, 0.15], lp: 5600, laju: 0.95, tetap: 1, mulai: 3.1 },
        { n: "krik", jeda: [2, 8], dB: -12, kiri: [-0.2, -0.1], lp: 5200, laju: 1.045, tetap: 1, mulai: 5.2 },
      ],
    },
  };
  const ASAL = { cicit: "burung", lagu: "burung", kukur: "burung", krik: "jangkrik" },
    PERLU = {
      pagi: ["angin", "burung"],
      siang: ["angin", "burung"],
      sore: ["angin", "jangkrik", "burung"],
      malam: ["angin", "jangkrik"],
    };
  const BENDA = { udara: 1.5, ayun: 2, bola: 3, gulung: 3, lembar: 4.5, kartu: 7, kitab: 3.5, klik: 8 },
    NAMA = ["bola", "kartu", "lembar", "gulung", "kitab"];

  /* the stage: works the same in a real context and in an OfflineAudioContext, where it can be measured */
  function panggung(ctx, buf, acak) {
    acak = acak || Math.random;
    const rand = (a, b) => campur(a, b, acak()),
      gain = (v, ke) => {
        const g = ctx.createGain();
        g.gain.value = v;
        g.connect(ke);
        return g;
      },
      menuju = (p, v, t, lama) => (lama > 0 ? p.setTargetAtTime(v, t, lama / 3.6) : p.setValueAtTime(v, t));
    const pan = (v, ke) => {
      if (!ctx.createStereoPanner) {
        const g = gain(1, ke);
        g.geser = kosong;
        return g;
      }
      const p = ctx.createStereoPanner();
      p.pan.value = v;
      p.connect(ke);
      p.geser = (a, b, t, T) => {
        p.pan.setValueAtTime(a, t);
        p.pan.linearRampToValueAtTime(b, t + T);
      };
      return p;
    };
    const tapis = (f, ke) => {
      const b = ctx.createBiquadFilter();
      b.type = "lowpass";
      b.frequency.value = f;
      b.Q.value = 0.4;
      b.connect(ke);
      return b;
    };
    const induk = gain(1, ctx.destination),
      tempat = gain(1, induk),
      benda = gain(1, induk),
      bus = {};
    let kini = null,
      A = null,
      urut = {},
      akhir = {};
    const hidup = [];
    /* the wind is two copies of one round of 46 s at different speeds, left and right, each with its own gusts: together they never repeat */
    function angin(t) {
      const ke = gain(0, tempat);
      A = {
        ke,
        s: [
          [-0.55, 1, 3],
          [0.55, 0.885, 27],
        ].map(([p, laju, dari]) => {
          const s = ctx.createBufferSource(),
            f = tapis(500, pan(p, ke)),
            g = gain(0.6, f);
          s.buffer = buf.angin;
          s.loop = true;
          s.loopStart = 1;
          s.loopEnd = 47;
          s.playbackRate.value = laju;
          s.connect(g);
          s.start(t, dari);
          return { g: g.gain, f: f.frequency, lagi: t };
        }),
      };
    }
    function satu(n, t, o) {
      const s = ctx.createBufferSource(),
        c = o.c,
        laju = o.laju || 1;
      s.buffer = buf[o.dari];
      s.playbackRate.value = laju;
      const g = gain(kuat(o.dB), o.ke),
        p = pan(o.kiri || 0, g),
        f = o.lp ? tapis(o.lp, p) : p;
      s.connect(f);
      s.start(t, c[0], c[1] + 0.05);
      return { s, g: g.gain, p, sampai: t + c[1] / laju };
    }
    const pilih = (n) => {
      const L = POTONG[ASAL[n]][n],
        q = (akhir[n] = akhir[n] || []);
      let i;
      do i = Math.floor(acak() * L.length) % L.length;
      while (q.includes(i));
      q.push(i);
      if (q.length > Math.min(3, L.length - 2)) q.shift();
      return L[i];
    };
    return {
      induk,
      tempat,
      benda,
      cahaya(c, t, lama) {
        if (!TEMPAT[c]) c = "siang";
        if (!bus[c]) {
          bus[c] = gain(0, tempat);
          urut[c] = TEMPAT[c].suara.map(() => null);
        }
        if (c === kini) return;
        for (const k in bus) menuju(bus[k].gain, k === c ? 1 : 0, t, lama);
        kini = c;
        urut[c] = urut[c].map((_, i) => t + TEMPAT[c].suara[i].mulai * rand(0.8, 1.3));
        if (!A) angin(t);
        const [dB, f] = TEMPAT[c].angin;
        menuju(A.ke.gain, kuat(dB), t, lama);
        A.s.forEach((q) => {
          menuju(q.f, f, t, lama);
          q.lagi = t + lama;
        });
      },
      /* arranges what will be heard until that second; called every half second, always a little ahead */
      isi(sampai, awal) {
        if (!kini) return;
        const [, f0, h] = TEMPAT[kini].angin;
        for (const q of A.s)
          while (q.lagi < sampai) {
            const T = rand(2.6, 6.5),
              e = Math.pow(acak(), 1.2) * h;
            q.g.setTargetAtTime(0.38 + 0.78 * e, q.lagi, T / 3);
            q.f.setTargetAtTime(f0 * (0.74 + 0.66 * e), q.lagi, T / 2.6);
            q.lagi += T;
          }
        TEMPAT[kini].suara.forEach((o, i) => {
          const U = urut[kini];
          if (!buf[ASAL[o.n]]) {
            U[i] = Math.max(U[i], sampai);
            return;
          }
          if (awal && U[i] < awal) U[i] = awal + rand(0.1, 1.2);
          while (U[i] < sampai) {
            const c = pilih(o.n),
              r = (o.laju || 1) * (o.tetap ? rand(0.992, 1.008) : rand(0.94, 1.05)),
              s = satu(o.n, U[i], {
                dari: ASAL[o.n],
                c,
                laju: r,
                dB: o.dB + rand(-2, 1.2),
                kiri: rand(o.kiri[0], o.kiri[1]),
                lp: o.lp,
                ke: bus[kini],
              });
            U[i] = s.sampai + rand(o.jeda[0], o.jeda[1]);
          }
        });
      },
      /* sounds of objects: at most three at a time, the old one is let go */
      bunyi(n, t, o) {
        if (!buf.benda) return null;
        o = o || {};
        const L = POTONG.benda[n],
          q = (akhir[n] = akhir[n] || []);
        let i = 0;
        if (L.length > 1)
          do i = Math.floor(acak() * L.length) % L.length;
          while (i === q[0]);
        q[0] = i;
        const jenis = n === "udara" || n === "ayun" ? "udara" : n === "klik" ? "klik" : "tiba";
        for (let k = hidup.length; k--;) {
          const h = hidup[k];
          if (h.sampai < t) hidup.splice(k, 1);
          else if (h.jenis === jenis || hidup.length > 2) {
            h.g.cancelScheduledValues && h.g.setTargetAtTime(0, t, 0.045);
            hidup.splice(k, 1);
          }
        }
        const s = satu(n, t, {
          dari: "benda",
          c: L[i],
          laju: o.laju || rand(0.97, 1.03),
          dB: BENDA[n] + (o.dB || 0),
          kiri: o.kiri || 0,
          lp: 0,
          ke: benda,
        });
        if (o.ke != null) s.p.geser(o.kiri, o.ke, t, L[i][1] / (o.laju || 1));
        s.jenis = jenis;
        hidup.push(s);
        return s;
      },
      putar(arah, T, t, dB) {
        return this.bunyi("udara", t, {
          laju: jepit(1.75 / T, 0.8, 1.35),
          kiri: 0.62 * arah,
          ke: -0.62 * arah,
          dB,
        });
      },
      ayun(arah, t) {
        return this.bunyi("ayun", t, { kiri: 0.3 * arah, ke: -0.55 * arah });
      },
      tiba(i, t, dB) {
        return this.bunyi(NAMA[i], t, { dB });
      },
    };
  }

  /* ---------- in the page ---------- */
  let ctx = null,
    P = null,
    buf = {},
    nyala = false,
    memuat = false,
    jam = 0,
    tahan = 0,
    jauh = false,
    tidur = 0;
  const cahaya = () => D.documentElement.dataset.cahaya || "siang";
  const simpan = (v) => {
      try {
        v == null ? localStorage.removeItem(KUNCI) : localStorage.setItem(KUNCI, v);
      } catch (e) {
        /* works without storage too */
      }
    },
    ingat = () => {
      try {
        const v = localStorage.getItem(KUNCI);
        return v === "1" || (v !== "0" && !(navigator.connection && navigator.connection.saveData));
      } catch (e) {
        return true;
      }
    };
  /* tunggu = wants to be on, but the browser doesn't allow it yet: its waves breathe, and a click on the speaker starts it */
  let tunggu = ingat();
  const rupa = () => {
    const s = nyala ? W.data.sound_off : W.data.sound_on;
    tb.classList.toggle("hidup", nyala || tunggu);
    tb.classList.toggle("tunggu", !nyala && tunggu);
    tb.setAttribute("aria-label", s);
    tb.title = s;
  };
  const uraikan = (b) =>
    new Promise((ok, no) => {
      const j = ctx.decodeAudioData(b, ok, no);
      if (j && j.then) j.then(ok, no);
    });
  const ambil = (n) =>
    buf[n]
      ? Promise.resolve()
      : fetch(`/langit/bunyi-${n}.mp3`)
          .then((r) => {
            if (!r.ok) throw new Error(n);
            return r.arrayBuffer();
          })
          .then(uraikan)
          .then((b) => {
            buf[n] = b;
          });
  const boleh = () => nyala && P && ctx.state === "running" && !jauh && !tahan && !D.hidden;
  const detak = () => {
    if (!P || ctx.state !== "running") return;
    P.isi(ctx.currentTime + 1.6, ctx.currentTime);
  };
  /* the whole: down to nothing when switched off, in a hidden tab, when the page is scrolled far, and while something is read out; then the context sleeps */
  function atur(lama) {
    if (!P) return;
    clearTimeout(tidur);
    const naik = nyala && !jauh && !tahan && !D.hidden,
      t = ctx.currentTime;
    if (naik) {
      const mulai = () => {
        P.induk.gain.setTargetAtTime(1, ctx.currentTime, lama / 3.6);
        detak();
      };
      if (ctx.state === "running") mulai();
      else
        ctx
          .resume()
          .then(() => {
            if (nyala && !jauh && !tahan && !D.hidden) mulai();
          })
          .catch(kosong);
      return;
    }
    P.induk.gain.setTargetAtTime(0, t, lama / 3.6);
    tidur = W.setTimeout(
      () => {
        if (ctx.state === "running" && !(nyala && !jauh && !tahan && !D.hidden)) ctx.suspend();
      },
      lama * 1000 + 250,
    );
  }
  function nyalakan() {
    if (nyala || memuat) return;
    memuat = true;
    tunggu = false;
    lepas();
    if (!ctx) {
      try {
        ctx = new AC({ latencyHint: "interactive" });
      } catch (e) {
        try {
          ctx = new AC();
        } catch (e2) {
          memuat = false;
          tb.hidden = true;
          return;
        }
      }
    }
    const bangun = ctx.resume ? ctx.resume() : null;
    nyala = true;
    rupa();
    simpan("1");
    const c = cahaya(),
      perlu = PERLU[c] || PERLU.siang;
    Promise.all([bangun, ambil("angin"), ambil("benda").catch(kosong)])
      .then(() => {
        memuat = false;
        if (!P) {
          P = panggung(ctx, buf);
          P.induk.gain.value = 0;
        }
        P.cahaya(cahaya(), ctx.currentTime, 0);
        if (!jam) jam = W.setInterval(detak, 500);
        atur(1.8);
        return Promise.all(perlu.slice(1).map(ambil));
      })
      .then(detak)
      .catch(() => {
        memuat = false;
        if (P) return;
        nyala = false;
        rupa();
      });
  }
  function matikan() {
    nyala = tunggu = false;
    rupa();
    simpan("0");
    atur(0.5);
  }
  W.on(tb, "click", () => (nyala ? matikan() : nyalakan()));
  /* the first thing a visitor does starts it: a click, a touch that isn't scrolling, or a key. A click that opens another page doesn't, and past the first screen it waits until one comes back */
  const PEMICU = ["click", "pointerup", "touchend", "keydown"],
    izin = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
  function lepas() {
    PEMICU.forEach((k) => D.removeEventListener(k, gerak, true));
    window.removeEventListener("click", gerak);
  }
  function gerak(e) {
    if (!tunggu || jauh || !izin()) return;
    if (e.type === "keydown" && /^(Escape|Tab|Shift|Control|Alt|Meta)$/.test(e.key)) return;
    const t = e.target,
      a = t && t.closest && t.closest("a[href]");
    if (tb.contains(t) || (a && !e.defaultPrevented && !/^#/.test(a.getAttribute("href")))) return;
    nyalakan();
  }
  if (tunggu) {
    PEMICU.forEach((k) => W.on(document, k, gerak, true));
    W.on(window, "click", gerak); /* the second one is for the objects on the ring: their link only turns it */
    /* some browsers allow it at once (for example after coming from another page of this site): tried with a silent recording */
    const coba = () => {
      if (!tunggu || jauh || D.hidden) return;
      const u = URL.createObjectURL(
          new Blob(
            [
              Uint8Array.from(
                atob("UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSADAAAA" + "A".repeat(1064) + "AAA="),
                (c) => c.charCodeAt(0),
              ),
            ],
            { type: "audio/wav" },
          ),
        ),
        h = new Audio(u),
        j = h.play();
      if (j && j.then)
        j.then(() => {
          if (tunggu && !jauh) nyalakan();
        }, kosong);
    };
    const nanti = () => W.setTimeout(coba, 700);
    D.readyState === "complete" ? nanti() : W.on(window, "load", nanti, { once: true });
  }
  W.on(document, "cahaya", () => {
    if (!P) return;
    const c = cahaya();
    Promise.all((PERLU[c] || []).map(ambil))
      .catch(kosong)
      .then(() => {
        if (cahaya() === c) {
          P.cahaya(c, ctx.currentTime, 2.6);
          detak();
        }
      });
  });
  W.on(document, "visibilitychange", () => atur(D.hidden ? 0.15 : 1.6));
  W.on(window, "pagehide", () => atur(0.05));
  W.on(window, "pageshow", () => atur(1.6));
  W.on(
    window,
    "scroll",
    () => {
      const j = scrollY > innerHeight * (jauh ? 0.55 : 0.72);
      if (j !== jauh) {
        jauh = j;
        atur(j ? 1.4 : 1.8);
      }
    },
    { passive: true },
  );
  /* a video or a word being read: the place is silent first, then comes back slowly */
  const media = new Set();
  let kata = false,
    kembali = 0;
  const jaga = () => {
    const mau = media.size || kata ? 1 : 0;
    clearTimeout(kembali);
    if (mau === tahan) return;
    if (mau) {
      tahan = 1;
      atur(0.3);
    } else
      kembali = W.setTimeout(() => {
        tahan = 0;
        atur(1.8);
      }, 500);
  };
  const dengar = (e) => {
    const m = e.target;
    if (!(m instanceof HTMLMediaElement)) return;
    if (!m.paused && !m.ended && !m.muted && m.volume > 0) media.add(m);
    else media.delete(m);
    jaga();
  };
  ["playing", "pause", "ended", "emptied", "volumechange"].forEach((k) => W.on(document, k, dengar, true));
  B.tahan = (ya) => {
    kata = !!ya;
    jaga();
  };
  if (!TENANG) {
    B.putar = (arah, T, sendiri) => {
      if (boleh()) P.putar(arah, T / 1000, ctx.currentTime, sendiri ? -2 : 0);
    };
    B.ayun = (arah) => {
      if (boleh()) P.ayun(arah, ctx.currentTime);
    };
    B.tiba = (i, sendiri) => {
      if (boleh()) P.tiba(i, ctx.currentTime, sendiri ? -1.5 : 0);
    };
    B.kartu = () => {
      if (boleh()) P.bunyi("kartu", ctx.currentTime);
    };
    const klik = (e) => {
      const a = e.target.closest && e.target.closest(".papar .tombol");
      if (a && boleh() && (e.type === "pointerdown" ? e.button === 0 : e.key === "Enter" && !e.repeat))
        P.bunyi("klik", ctx.currentTime);
    };
    W.on(document, "pointerdown", klik);
    W.on(document, "keydown", klik);
  }
  B.panggung = panggung;
  Object.defineProperty(B, "keadaan", {
    get() {
      return {
        nyala,
        tunggu,
        konteks: ctx && ctx.state,
        waktu: ctx && ctx.currentTime,
        jauh,
        tahan,
        keras: P && P.induk.gain.value,
        berkas: Object.keys(buf),
      };
    },
  });
  rupa();
  W.atEnd(() => {
    clearTimeout(tidur);
    clearTimeout(kembali);
    if (ctx) ctx.close().catch(kosong);
  });
}
