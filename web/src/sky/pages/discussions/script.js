import { grafik } from "@/sky/engine/grafik";

/* Diskusi: drawn aside with the finger, each room on a cloud of its own. All, lively, quiet, those one takes part in (kept
   on this device as dl_watched, by the comment form of a room), and the week. */
export function start(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    D = document,
    ring = $("#ring");
  W.Ruang.pasang({ rapat: [1.8, 4], awan: 0, bulanRendah: true });
  if (!ring) {
    W.Ruang.tinta([$(".hampa")]);
    return;
  }
  grafik(W);
  const { rooms, newest, first, words } = W.data,
    G = W.Grafik,
    ul = $("ul", ring),
    pekan = $("#pekan"),
    rows = $$("#daftar>li");
  const A = $$("li", ul).map((li, i) => ({
    ...rooms[i],
    i,
    li,
    tautan: $("a", li),
    baris: rows[i],
    tanya: $("b", rows[i]).textContent,
  }));
  let L = A,
    s = 0,
    v = 0,
    tuju = 0,
    lebar = 0,
    besar = 0,
    kini = -1,
    pil = "all",
    pk = newest;
  const ikut = (() => {
      try {
        const kept = Object.entries(JSON.parse(localStorage.getItem("dl_watched") || "{}")),
          here = kept.filter(([slug]) => rooms.some((r) => r.slug === slug));
        /* rooms that are no longer listed leave the list on this device */
        if (here.length < kept.length)
          localStorage.setItem("dl_watched", JSON.stringify(Object.fromEntries(here)));
        return here.map(([slug]) => slug);
      } catch {
        return [];
      }
    })(),
    q0 = new URLSearchParams(location.search).get("r");
  /* the cloud of each room: a small canvas in the page behind the ring, painted by Lapang.titip and moved along with its
     room. Not inside the ring, whose edge would cut it off */
  const lAwan = S.lukis && D.createElement("div");
  if (lAwan) {
    lAwan.className = "lapis";
    lAwan.setAttribute("aria-hidden", "true");
    A.forEach((r) => {
      r.aw = D.createElement("canvas");
      r.aw.style.visibility = "hidden";
      lAwan.append(r.aw);
    });
    D.getElementById("langit").after(lAwan);
    W.atEnd(() => lAwan.remove());
  }
  function ukurAwan() {
    if (!lAwan) return;
    const p = S.posisi(ring),
      w = besar * (lebar < 760 ? 1.95 : 2.1),
      t = w * W.Lapang.RASIO.panjang;
    lAwan.style.cssText = `top:${p.y}px;height:${Math.ceil(besar * 1.34)}px`;
    A.forEach((r) => {
      r.aw.style.width = w + "px";
      r.aw.style.height = t + "px";
      r.aw.style.transformOrigin = "50% 100%";
      const q = { n: "panjang", w, k: 0.98, cermin: 1 };
      if (!r.tt) r.tt = W.Lapang.titip(r.aw, q);
      else if (Math.abs(r.tt.q.w - w) > 0.5) {
        r.tt.q = q;
        r.tt.kunci = "";
      }
    });
  }

  /* ---------- places: the one in the middle is near, the others go away ---------- */
  const jarak = () => (lebar < 760 ? besar * 1.12 : Math.min(besar * 1.72, lebar * 0.27));
  function gambar() {
    const hp = lebar < 760,
      jr = jarak();
    L.forEach((r, i) => {
      const d = i - s,
        u = Math.abs(d),
        ada = u < (hp ? 1.9 : 3.2);
      r.li.style.visibility = ada ? "visible" : "";
      if (r.aw) r.aw.style.visibility = ada ? "visible" : "hidden";
      if (!ada) return;
      const k = 1 / (1 + 0.62 * u),
        x = lebar / 2 + Math.sign(d) * jr * (u < 1 ? u : 1 + (u - 1) * 0.74),
        y = -besar * 0.1 * Math.min(u, 2.4),
        o = Math.max(0, Math.min(1, hp ? 1.7 - u * 0.9 : 1.12 - u * 0.22));
      r.li.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${k.toFixed(4)})`;
      r.li.style.transformOrigin = "50% 78%";
      r.li.style.opacity = o.toFixed(3);
      r.li.style.zIndex = 10 - Math.round(u * 2);
      if (r.aw) {
        const w = besar * (hp ? 1.95 : 2.1),
          a = r.aw.style;
        a.transform = `translate3d(${(x - w / 2).toFixed(1)}px,${(besar * 0.78 + y + besar * k * 0.39 - w * W.Lapang.RASIO.panjang).toFixed(1)}px,0) scale(${k.toFixed(4)})`;
        a.opacity = o.toFixed(3);
        a.zIndex = 10 - Math.round(u * 2);
      }
    });
    const r = L[Math.max(0, Math.min(L.length - 1, Math.round(s)))];
    if (r && r.i !== kini) sebut(r);
    $(".kiri", ring).disabled = s < 0.02;
    $(".kanan", ring).disabled = s > L.length - 1.02;
  }
  const tq = $("#tanya");
  let gt = 0;
  function sebut(r) {
    const awalnya = kini < 0,
      isi = () => {
        tq.textContent = r.tanya;
        tq.classList.remove("ganti");
      };
    kini = r.i;
    clearTimeout(gt);
    if (awalnya || TENANG) isi();
    else {
      tq.classList.add("ganti");
      gt = W.setTimeout(isi, 150);
    }
    $("#topik").textContent = r.topic;
    $("#ramai").textContent = r.said;
    const m = $("#masuk");
    m.href = r.tautan.getAttribute("href");
    m.textContent = r.closed ? words.read : words.join;
    L.forEach((x) => {
      if (x === r) x.tautan.setAttribute("aria-current", "true");
      else x.tautan.removeAttribute("aria-current");
    });
  }
  /* ---------- movement ---------- */
  let jalan = 0,
    tl = 0,
    pg = null,
    geser = 0;
  const batas = () => Math.max(0, L.length - 1),
    bangun = () => {
      if (!jalan) {
        tl = performance.now();
        jalan = W.requestAnimationFrame(maju);
      }
    };
  function maju(t) {
    jalan = 0;
    const dt = Math.min(0.034, (t - tl) / 1000 || 0.016);
    tl = t;
    if (!pg) {
      const j = tuju - s;
      v += (j * 60 - v * 14.5) * dt;
      s += v * dt;
      if (Math.abs(j) < 0.002 && Math.abs(v) < 0.01) {
        s = tuju;
        v = 0;
      }
    }
    gambar();
    if (pg || s !== tuju) jalan = W.requestAnimationFrame(maju);
  }
  const ke = (i) => {
    tuju = Math.max(0, Math.min(batas(), Math.round(i)));
    if (TENANG) {
      s = tuju;
      v = 0;
      gambar();
    } else bangun();
  };
  W.on(ring, "pointerdown", (e) => {
    if (e.button || e.target.closest(".arah")) return;
    pg = { x: e.clientX, s, id: e.pointerId, l: e.clientX, t: performance.now() };
    geser = 0;
    v = 0;
  });
  W.on(window, "pointermove", (e) => {
    if (!pg || e.pointerId !== pg.id) return;
    const d = e.clientX - pg.x,
      n = performance.now();
    geser = Math.max(geser, Math.abs(d));
    if (geser < 6) return;
    if (!ring.classList.contains("pegang")) {
      ring.classList.add("pegang");
      try {
        ring.setPointerCapture(e.pointerId);
      } catch {
        /* the finger has gone already */
      }
    }
    const j = jarak();
    v = v * 0.5 - ((e.clientX - pg.l) / j / Math.max(0.004, (n - pg.t) / 1000)) * 0.5;
    pg.l = e.clientX;
    pg.t = n;
    s = Math.max(-0.35, Math.min(batas() + 0.35, pg.s - d / j));
    if (TENANG) gambar();
    else bangun();
  });
  const lepas = (e) => {
    if (!pg || e.pointerId !== pg.id) return;
    if (performance.now() - pg.t > 90) v = 0;
    pg = null;
    ring.classList.remove("pegang");
    if (geser >= 6) ke(s + v * 0.22);
  };
  W.on(window, "pointerup", lepas);
  W.on(window, "pointercancel", lepas);
  W.on(ring, "dragstart", (e) => e.preventDefault());
  let wl = 0;
  W.on(
    ring,
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      const n = performance.now();
      if (Math.abs(e.deltaX) < 14 || n - wl < 300) return;
      wl = n;
      ke(tuju + Math.sign(e.deltaX));
    },
    { passive: false },
  );
  A.forEach((r) => {
    W.on(r.tautan, "click", (e) => {
      if (geser >= 6) {
        e.preventDefault();
        geser = 0;
        return;
      }
      const i = L.indexOf(r);
      if (i !== Math.round(s)) {
        e.preventDefault();
        ke(i);
      }
    });
    W.on(r.tautan, "focus", () => {
      if (r.tautan.matches(":focus-visible")) ke(L.indexOf(r));
    });
  });
  W.on(ring, "keydown", (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const i = Math.max(0, Math.min(batas(), tuju + d));
    ke(i);
    L[i].tautan.focus({ preventScroll: true });
  });
  W.on(ring, "scroll", () => {
    ring.scrollLeft = 0;
  });
  W.on($(".kiri", ring), "click", () => ke(tuju - 1));
  W.on($(".kanan", ring), "click", () => ke(tuju + 1));

  /* ---------- the choice ---------- */
  const isinya = [tq, ring, $(".siapa"), $("#masuk"), $("#semua")],
    pas = {
      all: () => true,
      active: (r) => r.lively,
      quiet: (r) => !r.lively,
      mine: (r) => ikut.includes(r.slug),
    },
    hitung = (kata) => kata.replace("#", L.length);
  function saring(mulai = 0) {
    /* one's own rooms may be of any week */
    L = A.filter((r) => pas[pil](r) && (!pk || r.week === pk || pil === "mine"));
    A.forEach((r) => {
      r.li.hidden = r.baris.hidden = !L.includes(r);
      if (r.li.hidden && r.aw) r.aw.style.visibility = "hidden";
    });
    const n = !L.length;
    isinya.forEach((x) => {
      x.hidden = n;
    });
    $("#hampa").hidden = !n;
    $("#h-semua").textContent = hitung(
      pil === "mine" ? words.roomsMine : pk === newest ? words.roomsWeek : words.rooms,
    );
    if (n) {
      $("#h-kata").textContent =
        pil === "mine" ? words.noneMine : pil === "active" ? words.noneActive : words.none;
      S.minta(1);
    } else {
      kini = -1;
      tuju = mulai;
      s = TENANG || mulai ? mulai : Math.min(0.6, batas());
      v = 0;
      gambar();
      ke(mulai);
    }
    S.ukur();
  }
  const sk = G.saklar(
    $("#saklar"),
    ["all", "active", "quiet", "mine"].map((k) => [k, words[k]]),
    (k) => {
      pil = k;
      saring();
    },
    { nama: words.show },
  );
  if (pekan)
    W.on(pekan, "change", () => {
      pk = pekan.value;
      saring();
    });
  W.on($("#ulang"), "click", () => {
    pk = "";
    if (pekan) pekan.value = "";
    sk.ke("all");
    saring();
  });
  W.Ruang.tinta([$(".siapa"), $("#hampa"), $(".semua .ket"), ...$$("#daftar b, #daftar small")]);
  const ukur = () => {
    if (ring.hidden || !L.length) return;
    lebar = ring.clientWidth;
    besar = L[0].li.offsetWidth || besar;
    ukurAwan();
    gambar();
  };
  /* `?r=<room>`: that one stands in the middle */
  const asked = A.find((r) => r.slug === q0);
  if (asked && asked.week !== newest) {
    pk = asked.week;
    if (pekan) pekan.value = pk;
  }
  lebar = ring.clientWidth;
  besar = A[0].li.offsetWidth;
  saring(asked ? A.filter((r) => r.week === pk).indexOf(asked) : first);
  S.saatUkur(ukur);
}
