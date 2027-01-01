/* The flyers hang on a rope in the sky: pull it and they swing; take one and it opens large. The kind and the topic stand
 * in the address (?type=…&topic=…), so a choice can be shared, and the briefing pages link to their own topic.
 * `W.data`: see View.tsx. */
import { backCloses } from "@/lib/back-closes";
import { track } from "@/lib/track";
import { grafik } from "@/sky/engine/grafik";

export function start(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    D = document,
    NS = "http://www.w3.org/2000/svg",
    jm = $("#jemuran"),
    dl = $("#lihat");
  W.Ruang.pasang({ rapat: [1.8, 2.2], awan: 1, bulanRendah: true });
  /* another month: the server fills the page anew, the kind and the topic stay */
  const bulan = $("#bulan");
  if (bulan)
    W.on(bulan, "change", () => {
      const u = new URL(location.href);
      if (bulan.value) u.searchParams.set("month", bulan.value);
      else u.searchParams.delete("month");
      u.searchParams.delete("page");
      location.assign(u);
    });
  if (!jm) {
    W.Ruang.tinta([$(".hampa")]);
    return;
  }
  grafik(W);
  const G = W.Grafik,
    { flyers, words } = W.data,
    ul = $("#gantung"),
    tl = $$(".tali path"),
    kiri = $(".kiri", jm),
    kanan = $(".kanan", jm),
    q = new URLSearchParams(location.search),
    SEMUA = $$("li", ul).map((li, i) => ({
      ...flyers[i],
      i,
      li,
      b: $("a", li),
      im: $("img", li),
      a: 0,
      w: 0,
    })),
    JENIS = [...new Set(SEMUA.map((f) => f.kind))],
    TEMA = [...new Set(SEMUA.map((f) => f.topic))];
  let jn = JENIS.includes(q.get("type")) ? q.get("type") : "",
    tm = TEMA.includes(q.get("topic")) ? q.get("topic") : "",
    L = SEMUA,
    s = 0,
    v = 0,
    tuju = null,
    lebar = 0,
    F = 0,
    langkah = 0,
    sag = 0,
    muat = 1,
    dekat = false,
    baris = 24;

  /* ---------- places ---------- */
  const y0 = () => 22,
    yT = (x) => {
      const u = (x - lebar / 2) / (lebar / 2);
      return y0() + sag * (1 - u * u);
    },
    lereng = (x) => Math.atan((-4 * sag * ((2 * x) / lebar - 1)) / lebar),
    batas = () => {
      const n = L.length,
        t = Math.min((muat - 1) / 2, (n - 1) / 2);
      return [t, Math.max(t, n - 1 - t)];
    };
  function ukur() {
    lebar = jm.clientWidth;
    F = parseFloat(getComputedStyle(SEMUA[0].li).width) || 300;
    langkah = F * (lebar < 760 ? 1.1 : 1.13);
    sag = lebar < 760 ? 12 : Math.min(38, jm.clientHeight - F - 40);
    muat = Math.max(1, (lebar - 60) / langkah);
    const [a, b] = batas();
    jm.classList.toggle("tarik", b > a + 0.01);
    s = Math.max(a, Math.min(b, s));
    gambar();
  }
  function gambar() {
    const P = [];
    L.forEach((f, i) => {
      const x = lebar / 2 + (i - s) * langkah,
        ada = x > -F && x < lebar + F;
      if (f.ada !== ada) {
        f.ada = ada;
        f.li.style.visibility = ada ? "visible" : "";
      }
      if (!ada) return;
      if (!f.im.src) f.im.src = f.small;
      const y = yT(x),
        r = lereng(x),
        u = (x - lebar / 2) / (lebar / 2);
      f.li.style.transform = `translate3d(${x.toFixed(1)}px,${(y + 5).toFixed(1)}px,0) rotateZ(${(r + f.a * 0.16).toFixed(4)}rad) rotateX(${(f.a * 0.9).toFixed(4)}rad)`;
      f.li.style.setProperty("--kl", (50 + u * 34 + f.a * 160).toFixed(1) + "%");
      const c = Math.cos(r) * F * 0.36,
        d = Math.sin(r) * F * 0.36;
      P.push([x - c, y - d, x + c, y + d]);
    });
    let d = `M-20 ${yT(-20).toFixed(1)}`;
    if (P.length) {
      P.forEach(([a, b, c, e], i) => {
        const l = i ? P[i - 1] : [0, 0, -20, yT(-20)];
        d += `Q${((l[2] + a) / 2).toFixed(1)} ${((l[3] + b) / 2 + 3).toFixed(1)} ${a.toFixed(1)} ${b.toFixed(1)}L${c.toFixed(1)} ${e.toFixed(1)}`;
      });
      const z = P[P.length - 1],
        k = lebar + 20;
      if (z[2] < k)
        d += `Q${((z[2] + k) / 2).toFixed(1)} ${((z[3] + yT(k)) / 2 + 3).toFixed(1)} ${k} ${yT(k).toFixed(1)}`;
    } else for (let x = 0; x <= lebar + 40; x += 40) d += `L${x} ${yT(x).toFixed(1)}`;
    tl.forEach((p) => p.setAttribute("d", d));
    const [a, b] = batas();
    kiri.disabled = s <= a + 0.02;
    kanan.disabled = s >= b - 0.02;
  }

  /* ---------- movement: the rope has weight, the flyers swing ---------- */
  let jalan = 0,
    tAkhir = 0,
    vL = 0,
    pegang = null;
  const bangun = () => {
    if (!jalan) {
      tAkhir = performance.now();
      jalan = W.requestAnimationFrame(langkahi);
    }
  };
  function langkahi(t) {
    jalan = 0;
    let dt = Math.min(0.034, (t - tAkhir) / 1000 || 0.016);
    tAkhir = t;
    const [a, b] = batas();
    if (!pegang) {
      if (tuju !== null) {
        const j = tuju - s;
        v += (j * 46 - v * 12.5) * dt;
        s += v * dt;
        if (Math.abs(j) < 0.002 && Math.abs(v) < 0.01) {
          s = tuju;
          tuju = null;
          v = 0;
        }
      } else {
        v *= Math.exp(-2.6 * dt);
        s += v * dt;
        const l = s < a ? a - s : s > b ? b - s : 0;
        if (l) v += (l * 70 - v * 14) * dt;
        if (Math.abs(v) < 0.004 && Math.abs(l) < 0.002) {
          v = 0;
          if (l) s += l;
        }
      }
    }
    const ac = (v - vL) / dt;
    vL = v;
    let gerak = Math.abs(v) > 0.004 || tuju !== null || pegang;
    const angin = dekat && !D.hidden && !dl.open ? 1 : 0;
    for (const f of L)
      if (f.ada) {
        f.w +=
          (-f.a * 30 -
            f.w * 2.6 +
            Math.max(-26, Math.min(26, ac)) * -0.09 +
            (angin ? Math.sin(t / 1300 + f.i * 1.7) * 0.32 : 0)) *
          dt;
        f.a = Math.max(-0.5, Math.min(0.5, f.a + f.w * dt));
        if (Math.abs(f.w) > 0.002) gerak = true;
      }
    gambar();
    if (gerak || angin) jalan = W.requestAnimationFrame(langkahi);
  }
  const ke = (i) => {
    const [a, b] = batas();
    i = Math.max(a, Math.min(b, i));
    if (TENANG) {
      s = i;
      v = 0;
      gambar();
    } else {
      tuju = i;
      bangun();
    }
  };
  new W.IntersectionObserver(
    (E) => {
      dekat = !TENANG && E[0].isIntersecting;
      if (dekat) bangun();
    },
    { rootMargin: "40px" },
  ).observe(jm);
  W.on(document, "visibilitychange", () => {
    if (!D.hidden && dekat) bangun();
  });
  let geser = 0;
  W.on(jm, "pointerdown", (e) => {
    if (e.button || e.target.closest(".arah")) return;
    const [a, b] = batas();
    if (b <= a) return;
    pegang = { x: e.clientX, s, t: performance.now(), id: e.pointerId, l: e.clientX };
    geser = 0;
    tuju = null;
  });
  W.on(window, "pointermove", (e) => {
    if (!pegang || e.pointerId !== pegang.id) return;
    const d = e.clientX - pegang.x;
    geser = Math.max(geser, Math.abs(d));
    if (geser < 6) return;
    if (!jm.classList.contains("pegang")) {
      jm.classList.add("pegang");
      try {
        jm.setPointerCapture(e.pointerId);
      } catch {
        /* the finger has gone already */
      }
    }
    const [a, b] = batas(),
      n = performance.now();
    let k = pegang.s - d / langkah;
    if (k < a) k = a - (a - k) * 0.35;
    if (k > b) k = b + (k - b) * 0.35;
    const dv = -(e.clientX - pegang.l) / langkah / Math.max(0.004, (n - pegang.t) / 1000);
    v = TENANG ? 0 : v * 0.6 + dv * 0.4;
    pegang.l = e.clientX;
    pegang.t = n;
    s = k;
    if (TENANG) gambar();
    else bangun();
  });
  const lepas = (e) => {
    if (!pegang || e.pointerId !== pegang.id) return;
    if (performance.now() - pegang.t > 90) v = 0;
    pegang = null;
    jm.classList.remove("pegang");
    if (TENANG) {
      const [a, b] = batas();
      s = Math.max(a, Math.min(b, s));
      gambar();
    } else bangun();
  };
  W.on(window, "pointerup", lepas);
  W.on(window, "pointercancel", lepas);
  W.on(
    jm,
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const [a, b] = batas();
      tuju = null;
      v = 0;
      s = Math.max(a, Math.min(b, s + e.deltaX / langkah));
      if (TENANG) gambar();
      else bangun();
    },
    { passive: false },
  );
  W.on(jm, "keydown", (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const f = L.findIndex((x) => x.b === D.activeElement),
      n = Math.max(0, Math.min(L.length - 1, f + d));
    if (f >= 0) L[n].b.focus({ preventScroll: true });
    else ke((tuju === null ? s : tuju) + d);
  });
  const lompat = () => Math.max(1, Math.floor(muat) - 1);
  W.on(kiri, "click", () => ke((tuju === null ? s : tuju) - lompat()));
  W.on(kanan, "click", () => ke((tuju === null ? s : tuju) + lompat()));
  W.on(jm, "scroll", () => {
    jm.scrollLeft = 0;
  });
  /* a new tab or window is wanted: the picture itself opens there */
  const baru = (e) => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
  SEMUA.forEach((f) => {
    f.b.setAttribute("aria-haspopup", "dialog");
    W.on(f.im, "error", () => f.im.classList.add("gagal"));
    W.on(f.b, "click", (e) => {
      if (baru(e)) return;
      e.preventDefault();
      if (geser < 6) buka(f, f.b);
      geser = 0;
    });
    W.on(f.b, "dragstart", (e) => e.preventDefault());
    W.on(f.b, "focus", () => {
      if (!pegang && f.b.matches(":focus-visible")) {
        const i = L.indexOf(f),
          h = (muat - 1) / 2;
        if (i < s - h + 0.1 || i > s + h - 0.1) ke(i);
      }
    });
  });

  /* ---------- the choice ---------- */
  const wj = $("#jenis");
  if (JENIS.length > 1)
    G.saklar(
      wj,
      [["", words.all], ...JENIS.map((k) => [k, k])],
      (k) => {
        jn = k;
        saring(true);
        ketengah("smooth");
      },
      { nama: words.kind, kini: jn },
    );
  /* the row can be wider than a phone: the chosen one stands in the middle */
  function ketengah(behavior) {
    const l = $("label:has(:checked)", wj);
    if (l)
      wj.scrollTo({
        left: l.offsetLeft - wj.clientWidth / 2 + l.offsetWidth / 2,
        behavior: TENANG ? "auto" : behavior,
      });
  }
  const nt = $("#nama-t"),
    tb = $("#tema"),
    sebut = (t) => {
      nt.textContent = "";
      if (t) {
        const b = D.createElement("b");
        b.textContent = t;
        nt.append(b);
      } else nt.textContent = TEMA.length > 1 ? words.pick : "";
    };
  W.Ruang.tinta([nt, ...$$("b", tb)]);
  /* a row wider than the screen moves once by itself and comes back, so that one sees there is more */
  {
    let sudah = false;
    S.saatUkur(() => {
      const j = tb.scrollWidth - tb.clientWidth;
      if (sudah || j < 20) return;
      sudah = true;
      if (S.TENANG) return;
      let id = 0,
        t0 = 0;
      const jauh = Math.min(j, 210),
        st = () => cancelAnimationFrame(id),
        f = (t) => {
          t0 = t0 || t + 900;
          const u = Math.max(0, Math.min(1, (t - t0) / 3000));
          tb.scrollLeft = jauh * Math.sin(Math.PI * u) ** 2;
          if (u < 1) id = W.requestAnimationFrame(f);
        };
      ["pointerdown", "touchstart", "wheel", "focusin"].forEach((n) => W.on(tb, n, st, { passive: true }));
      id = W.requestAnimationFrame(f);
    });
  }
  $$("button", tb).forEach((b) => {
    const t = b.dataset.t;
    W.on(b, "click", () => {
      tm = tm === t ? "" : t;
      saring(true);
    });
    W.on(b, "pointerenter", (e) => {
      if (e.pointerType === "mouse") sebut(t);
    });
    W.on(b, "pointerleave", () => sebut(tm));
    W.on(b, "focus", () => sebut(t));
    W.on(b, "blur", () => sebut(tm));
  });
  function saring(dipilih) {
    L = SEMUA.filter((f) => (!jn || f.kind === jn) && (!tm || f.topic === tm));
    SEMUA.forEach((f) => {
      const a = L.includes(f);
      f.li.hidden = !a;
      if (!a) {
        f.ada = false;
        f.li.style.visibility = "";
      }
    });
    $$("button", tb).forEach((b) => b.setAttribute("aria-pressed", b.dataset.t === tm));
    tb.classList.toggle("ada-pilih", !!tm);
    sebut(tm);
    $("#kosong").hidden = !!L.length;
    $("#berapa").textContent = L.length;
    baris = 24;
    if (dipilih)
      try {
        const u = new URL(location.href);
        [
          ["type", jn],
          ["topic", tm],
        ].forEach(([k, x]) => (x ? u.searchParams.set(k, x) : u.searchParams.delete(k)));
        history.replaceState(history.state, "", u);
      } catch {
        /* the address stays as it was */
      }
    const [a] = batas();
    L.forEach((f) => {
      f.a = f.w = 0;
    });
    if (TENANG) {
      s = a;
      gambar();
    } else {
      s = a - (dipilih ? 0.7 : 1.5);
      v = 0;
      tuju = a;
      bangun();
    }
    deretkan();
  }

  /* ---------- all of them, on several ropes ---------- */
  function deretkan() {
    const k = S.W < 760 ? 3 : 6,
      A = L.slice(0, baris),
      w = $("#baris");
    w.replaceChildren();
    for (let i = 0; i < A.length; i += k) {
      const u = D.createElement("ul");
      u.className = "brs";
      const v_ = D.createElementNS(NS, "svg");
      v_.setAttribute("viewBox", "0 0 100 60");
      v_.setAttribute("preserveAspectRatio", "none");
      v_.setAttribute("aria-hidden", "true");
      ["tb", "tp"].forEach((c) => {
        const p = D.createElementNS(NS, "path");
        p.setAttribute("class", c);
        p.setAttribute("d", "M0 4Q50 56 100 4");
        v_.append(p);
      });
      const lsvg = D.createElement("li");
      lsvg.style.cssText = "position:absolute;inset:0;transform:none;pointer-events:none";
      lsvg.setAttribute("aria-hidden", "true");
      lsvg.append(v_);
      A.slice(i, i + k).forEach((f, j) => {
        const l = D.createElement("li"),
          b = D.createElement("a"),
          m = D.createElement("img"),
          c = D.createElement("span");
        l.style.setProperty("--i", j);
        b.href = f.full;
        b.setAttribute("aria-haspopup", "dialog");
        b.append($(".kertas", f.b).cloneNode(true));
        m.loading = "lazy";
        m.width = m.height = 540;
        m.alt = "";
        W.on(m, "error", () => m.classList.add("gagal"));
        m.src = f.small;
        c.className = "jp";
        c.setAttribute("aria-hidden", "true");
        b.append(m, c);
        W.on(b, "click", (e) => {
          if (baru(e)) return;
          e.preventDefault();
          buka(f, b);
        });
        l.append(b);
        u.append(l);
      });
      u.prepend(lsvg);
      w.append(u);
    }
    $("#lagi").hidden = baris >= L.length;
    S.ukur();
  }
  W.on($("#lagi"), "click", () => {
    const n = baris;
    baris += 24;
    deretkan();
    const b = $$("#baris a")[n];
    if (b) b.focus({ preventScroll: true });
  });
  let kL = 0;
  S.saatUkur(() => {
    ukur();
    const k = S.W < 760 ? 3 : 6;
    if (k !== kL) {
      const p = kL;
      kL = k;
      if (p) deretkan();
    }
  });

  /* ---------- one of them large ---------- */
  const gb = $("#l-gb"),
    kb = $("#l-kabar"),
    alamat = (f) => new URL(f.full, location.origin).href;
  let kini = null,
    asal = null,
    kunci = null;
  function isi(f) {
    kini = f;
    kb.textContent = "";
    gb.src = f.full;
    gb.style.backgroundImage = `url("${f.small}")`;
    gb.alt = [f.name, ...f.text].join(". ");
    $("#l-judul").textContent = f.name;
    $("#l-asal").textContent = [f.kind, f.topic, f.day].filter(Boolean).join(", ");
    $("#l-unduh").href = f.full;
    $("#l-unduh").download = f.file;
    $("#l-benda").src = $("img", tombolTema(f.topic)).src;
    const i = L.indexOf(f);
    $(".kiri", dl).disabled = i <= 0;
    $(".kanan", dl).disabled = i < 0 || i >= L.length - 1;
  }
  const tombolTema = (t) => $$("button", tb).find((b) => b.dataset.t === t);
  function terbang(dari, sampai, balik) {
    if (TENANG || !dari || !dari.width) return null;
    const r = sampai.getBoundingClientRect(),
      k = [
        {
          transform: `translate(${dari.left - r.left}px,${dari.top - r.top}px) scale(${dari.width / r.width})`,
          transformOrigin: "0 0",
        },
        { transform: "none", transformOrigin: "0 0" },
      ];
    return sampai.animate(balik ? k.reverse() : k, {
      duration: balik ? 320 : 460,
      easing: "cubic-bezier(.25,.85,.25,1)",
    });
  }
  function buka(f, b) {
    asal = b;
    const k = b.getBoundingClientRect();
    isi(f);
    dl.showModal();
    kunci = backCloses(window, selesai); // the phone's Back closes it too
    dl.scrollTop = 0;
    b.parentNode.classList.add("diambil");
    terbang(k, gb);
  }
  function selesai() {
    kunci?.stop();
    kunci = null;
    dl.close();
    $$(".diambil").forEach((x) => x.classList.remove("diambil"));
    if (asal?.isConnected) asal.focus({ preventScroll: true });
  }
  /* back to where it hung, if that is still on the screen */
  function tutup() {
    if (!dl.open || !kunci) return;
    const f = L.indexOf(kini) >= 0 && asal?.isConnected && ul.contains(asal) ? kini.b : asal,
      r = f?.isConnected && f.getBoundingClientRect(),
      a = r && r.top < S.H && r.bottom > 0 && r.left < S.W && r.right > 0 ? terbang(r, gb, true) : null;
    asal = f;
    if (a) a.onfinish = () => kunci?.close();
    else kunci.close();
  }
  W.atEnd(() => kunci?.stop());
  function pindah(d) {
    const f = L[L.indexOf(kini) + d];
    if (!f) return;
    $$(".diambil").forEach((x) => x.classList.remove("diambil"));
    isi(f);
    if (ul.contains(asal)) {
      f.li.classList.add("diambil");
      const [a, b] = batas();
      s = Math.max(a, Math.min(b, L.indexOf(f)));
      v = 0;
      tuju = null;
      gambar();
      asal = f.b;
    }
    if (!TENANG)
      gb.animate(
        [
          { transform: `translateX(${d * 46}px) rotate(${d * 1.6}deg)`, opacity: 0.3 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" },
      );
  }
  W.on($(".kiri", dl), "click", () => pindah(-1));
  W.on($(".kanan", dl), "click", () => pindah(1));
  W.on($(".tutup-l", dl), "click", tutup);
  W.on(dl, "cancel", (e) => {
    e.preventDefault();
    tutup();
  });
  W.on(dl, "click", (e) => {
    if (e.target === dl || e.target.classList.contains("l-isi")) tutup();
  });
  W.on(dl, "keydown", (e) => {
    if (e.key === "ArrowRight") pindah(1);
    else if (e.key === "ArrowLeft") pindah(-1);
  });
  let hx = null;
  W.on(gb, "pointerdown", (e) => {
    hx = e.pointerType === "mouse" ? null : e.clientX;
  });
  W.on(gb, "pointerup", (e) => {
    if (hx !== null && Math.abs(e.clientX - hx) > 44) pindah(e.clientX < hx ? 1 : -1);
    hx = null;
  });
  W.on($("#l-bagi"), "click", async () => {
    const f = kini,
      url = alamat(f);
    try {
      if (navigator.share) {
        let isinya = { title: f.name, url };
        try {
          const r = await fetch(url);
          if (r.ok) {
            const files = [new File([await r.blob()], f.file, { type: "image/png" })];
            if (navigator.canShare?.({ files })) isinya = { files, title: f.name };
          }
        } catch {
          /* then the link */
        }
        await navigator.share(isinya);
        track("share", "device");
      } else {
        await navigator.clipboard.writeText(url);
        track("copy", "link");
        kb.textContent = words.copied;
      }
    } catch (e) {
      if (e.name !== "AbortError") kb.textContent = url;
    }
  });

  ukur();
  ketengah("auto");
  saring(false);
}
