/* Progres saya: five rings of glass. Light fills each from twelve o'clock on, as far as the visitor has come; what is still to
 * do stays dark glass. The one that is chosen changes places with the one in front, empties, and fills again. A click on
 * the one in front opens it: the small ones step aside and what it holds stands around it. What is saved hangs from the upper
 * edge as a ribbon. The counting is in record.js, the painting in rings.js and pictures.js. */
import { wordVoice } from "@/lib/belajar";
import { coverUrl, videoPath } from "@/lib/video";
import { clock, resumeAt, watchedShare } from "@/lib/video-record";
import { changeVideoRecord } from "@/lib/use-stored";
import { closeTanwin } from "@/sky/arabic";
import { themePicture } from "@/sky/themes";

import { satin, SATIN } from "../saved/satin";
import { glassWord, lights, speaker } from "./pictures";
import { AYAHS, progress } from "./record";
import { rings } from "./rings";

const TAU = Math.PI * 2,
  PIECES_MOST = 12;
const KINDS = ["kata", "ayat", "tempat", "video", "bahan"];
/* what stands in the middle, the part of the site (its colour), dots on the glass, and the light: itself, dark, core.
   Words and ayahs are both Belajar, so both are green. Never yellow: that is for buttons */
const GREEN = { w: [134, 226, 92], tua: [24, 134, 44], inti: [238, 255, 224] };
const LOOK = {
  kata: { bagian: "belajar", marks: 10, ...GREEN, inner: '<canvas class="b-huruf"></canvas>' },
  ayat: { bagian: "belajar", ...GREEN, inner: '<img alt="" width="538" height="466">' },
  tempat: {
    bagian: "atlas",
    marks: 10,
    w: [84, 224, 246],
    tua: [4, 126, 176],
    inti: [226, 252, 255],
    inner: '<img src="/langit/bumi-atlas.webp" alt="" width="560" height="560"><canvas class="b-titik"></canvas>',
  },
  video: {
    bagian: "video",
    w: [255, 138, 186],
    tua: [198, 36, 110],
    inti: [255, 232, 242],
    inner: '<span class="hp"><img alt=""><b></b></span>',
  },
  bahan: { bagian: "bahan", w: [184, 162, 255], tua: [104, 66, 214], inti: [244, 234, 255], inner: '<img alt="">' },
};
/* how deep the sky is behind the number and its word, on a laptop and a phone */
const DEPTH = { pagi: [2.4, 3.7], siang: [2.3, 3.7], sore: [1.9, 2.2], malam: [1.5, 1.7] };
const ICONS = {
  bacaan: "M5.5 3.5h9l4 4v13h-13ZM14.5 3.5v4h4M8.5 11.5h7M8.5 14.5h7M8.5 17.5h4.5",
  kitab: "M12 6.2C9.8 4.6 6.6 4.2 3 4.6v13.2c3.6-.4 6.8 0 9 1.6 2.2-1.6 5.4-2 9-1.6V4.6c-3.6-.4-6.8 0-9 1.6Zm0 0v13.2",
  post: "M3.5 5h17v11.5H11L6.5 20.5v-4h-3Z",
  kubah:
    "M12 1.6c.3 2 1 2.7 2.6 3.9 3 2.2 5 4 5 7.1 0 .8-.2 1.5-.5 2.2H4.9c-.3-.7-.5-1.4-.5-2.2 0-3.1 2-4.9 5-7.1C11 4.3 11.7 3.6 12 1.6ZM4 16.3h16v5.2H4Z",
};

export function start(W) {
  const S = W.Situs,
    L = W.Lapang,
    { $, $$, TENANG } = S,
    { jepit, halus, campur } = W.Langit,
    D = document,
    { words: K, to: TO } = W.data,
    sec = $("#lima"),
    wadah = $("#lima5"),
    pusat = $("#pusat"),
    tb = $("#b-tombol"),
    pita = $("#pita"),
    kiri = $("#kiri"),
    kanan = $("#kanan"),
    lain = $("#lain"),
    kabar = $("#kabar"),
    bahasa = D.documentElement.lang || "id",
    id = bahasa !== "en",
    CH = () => D.documentElement.dataset.cahaya,
    depth = (nm) => (DEPTH[nm] || [1.9, 2.2])[S.W < 760 ? 1 : 0],
    nf = new Intl.NumberFormat(bahasa),
    pct = new Intl.NumberFormat(bahasa, { maximumFractionDigits: 1 }),
    nol = (v) => nf.format(v),
    isi = (pola, v = {}) => pola.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? ""),
    say = speaker(W),
    R = rings({ jepit, campur });
  const el = (tag, name, text) => {
    const e = D.createElement(tag);
    if (name) e.className = name;
    if (text != null) e.textContent = text;
    return e;
  };
  const link = (name, href, text) => Object.assign(el("a", name, text), { href });
  const icon = (d) => {
    const s = D.createElementNS("http://www.w3.org/2000/svg", "svg"),
      p = D.createElementNS("http://www.w3.org/2000/svg", "path");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    p.setAttribute("d", d);
    s.append(p);
    return s;
  };
  const videoTo = (v) => `/${bahasa}${videoPath(v.youtubeId)}`,
    ayahTo = (n) => `${TO.surah}/${n}`,
    atlasTo = (at) => `${TO.atlas}#${at}`,
    theme = (slug) => themePicture(slug.replace(/^\d{4}-\d\d-\d\d-/, ""), CH(), false);

  let E = progress(W.data);

  /* ---------- how many, of how many, and which pieces ---------- */
  const done = (i) =>
      [E.level.words, E.lessons.ayahs.length, E.lands.length, E.done.length, E.week.filter((b) => b.opened).length][i],
    total = (i) => [E.level.total, AYAHS.length, E.places, W.data.videos.length, E.week.length][i],
    share = (i) => (total(i) ? done(i) / total(i) : 0),
    pieceDone = (i, j) => (i === 1 ? E.lessons.ayahs.includes(j + 1) : !!E.week[j].opened);
  const nothing = () =>
    !E.words.started &&
    !E.lessons.done &&
    !E.begun &&
    !E.lands.length &&
    !E.rooms.length &&
    !E.done.length &&
    !E.half.length &&
    !done(4) &&
    !E.earlier.length;

  /* the one button of each ring: t its words, u where to, j what it is about */
  const go = [
    () => {
      const n = E.words.next;
      if (!n) return { t: K.words_all, u: TO.path, ar: E.wordOf(5, 1) };
      return {
        t: E.words.started ? isi(K.words_go_on, n) : K.words_begin,
        u: `${TO.path}/${n.level}/${n.batch}`,
        ar: E.wordOf(n.level, n.batch),
      };
    },
    () => {
      if (E.begun) return { t: isi(K.ayah_go_on, { n: E.begun }), u: ayahTo(E.begun) };
      const n = AYAHS.findIndex((_, j) => !pieceDone(1, j)) + 1;
      return { t: !n ? K.ayah_again : n === 1 ? K.ayah_first : isi(K.ayah_next, { n }), u: ayahTo(n || 1) };
    },
    () => ({ t: isi(K.place_open, { name: E.next.name }), u: atlasTo(`${E.next.id}-3d`) }),
    () => {
      const h = E.half[0],
        v = h || E.offer || W.data.videos[0];
      if (!v) return { t: K.videos_all, u: TO.video };
      return {
        t: h ? isi(K.resume, { time: clock(resumeAt(E.rec[h.youtubeId])) }) : E.offer ? K.watch : K.watch_again,
        u: videoTo(v),
        j: v.title,
        v,
      };
    },
    () => {
      const b = E.week.find((x) => !x.opened) || E.week[0];
      return b
        ? { t: b.opened ? K.read_again : K.read, u: b.to, j: b.name, b }
        : { t: K.briefings_all, u: TO.briefings };
    },
  ];

  /* ---------- the five rings ---------- */
  const it = KINDS.map((k, i) => {
    const b = LOOK[k],
      e = el("div", "ling l-" + k),
      ket = el("div", "ket");
    e.style.cssText = `--w:${b.w.join(" ")};--lama:${[7.1, 7.9, 8.6, 7.4, 8.2][i]}s`;
    e.innerHTML = `<canvas class="dasar"></canvas><canvas class="nyala"></canvas><canvas class="awal"></canvas><i class="sapu"></i><i class="mata"></i><div class="bd"><div class="ap b-${k}">${b.inner}</div></div><button type="button"></button>`;
    wadah.append(e);
    ket.setAttribute("aria-hidden", "true");
    ket.append(el("span"));
    sec.append(ket);
    return {
      i,
      k,
      b,
      e,
      ket,
      tk: $("button", e),
      dasar: $(".dasar", e),
      nyala: $(".nyala", e),
      awal: $(".awal", e),
      sapu: $(".sapu", e),
      bd: $(".ap", e),
      marks: b.marks || 0,
      pieces: 0,
      lit: [],
      f: 0,
      painted: -1,
      fill: null,
      slot: i,
      x: 0,
      y: 0,
      k1: 1,
    };
  });
  let open = 0,
    G = null,
    kini = 0,
    turn = null,
    jam = 0,
    tl = 0,
    ink = "",
    soon = 0,
    stars = 1,
    /* the word that was tapped, and what the pointer is on */
    tapped = null,
    point = null;

  /* ---------- where they stand: slot 0 in front, 1 to 4 small ---------- */
  function measure() {
    const w = S.W,
      H = sec.offsetHeight;
    // The page is already being left (signing out goes on without loading a new page): nothing to measure.
    if (!H) return;
    const hp = w < 760,
      m = S.posisi($(".atas .nama")).x || 24;
    let r;
    if (hp) {
      const h = H - 58,
        low = H < 700,
        Db = Math.min(h * 0.352, w * 0.74),
        y0 = 58 + (low ? 5 : 12) + Db / 2,
        ang = jepit(h * 0.068, 36, 54),
        jr = Db / 2 + (low ? 5 : 10),
        jt = low ? 8 : 14,
        bw = low ? 104 : 114,
        foot = H - bw + 2,
        d = Math.min(82, (w - 36 - 36) / 4),
        /* a fifth of the room that is left goes to the sky under the menu */
        down = Math.max(0, foot - (y0 + jr + ang + 70 + jt) - d - 28) * 0.22,
        y = y0 + down,
        py = y + jr,
        ps = py + ang + 70 + jt,
        ya = ps + Math.max(0, foot - ps - d - 28) * 0.52 + d / 2,
        gx = (w - 36 - d * 4) / 3;
      r = {
        hp,
        D: Db,
        ang,
        py,
        jt,
        bw,
        slot: [[w / 2, y, 1]].concat([0, 1, 2, 3].map((j) => [18 + d / 2 + j * (d + gx), ya, d / Db])),
      };
    } else {
      const Db = Math.min(H * 0.485, w * 0.305),
        y = 78 + H * 0.012 + Db / 2,
        py = y + Db / 2 + H * 0.022;
      let d = Db * 0.405,
        g = Math.min(Db * 0.19, (w / 2 - m - Db / 2 - d * 2) / 2);
      if (g < 22) {
        g = 22;
        d = (w / 2 - m - Db / 2 - 44) / 2;
      }
      const x1 = Db / 2 + g + d / 2,
        x2 = x1 + d + g;
      r = {
        hp,
        D: Db,
        ang: jepit(H * 0.088, 50, 96),
        py,
        jt: jepit(H * 0.02, 12, 22),
        slot: [
          [0, 1],
          [-x2, d / Db],
          [-x1, d / Db],
          [x1, d / Db],
          [x2, d / Db],
        ].map(([x, k]) => [w / 2 + x, y, k]),
      };
    }
    const other = !G || Math.abs(G.D - r.D) > 0.5;
    G = { ...r, w, H, y0: S.posisi(sec).y, m };
    R.size(G.D);
    for (const [k, v] of [
      ["--D", G.D.toFixed(1)],
      ["--ang", G.ang.toFixed(0)],
      ["--py", G.py.toFixed(0)],
      ["--jt", G.jt.toFixed(0)],
    ])
      sec.style.setProperty(k, v + "px");
    shut();
    ribbon();
    if (other) {
      it.forEach((q) => {
        R.glass(q);
        q.painted = -1;
      });
      objects();
    }
    ink = "";
    place();
    if (!S.lukis) L.darat($(".darat", sec));
    S.minta(1);
  }
  const smooth = (u) => u * u * u * (u * (u * 6 - 15) + 10);
  function place() {
    const u = turn ? smooth(jepit((performance.now() - turn.t0) / turn.T, 0, 1)) : 1;
    for (const q of it) {
      const a = G.slot[q.slot];
      let [x, y, k] = a,
        small = q.slot ? 1 : 0,
        z = q.slot ? 5 : 6;
      if (turn && (q.i === turn.a || q.i === turn.b)) {
        const s = G.slot[q.from],
          up = q.i === turn.b,
          l = Math.sin(Math.PI * u) * G.D * (G.hp ? 0.1 : up ? 0.34 : 0.06);
        x = campur(s[0], a[0], u);
        y = campur(s[1], a[1], u) + (G.hp ? 0 : up ? l : -l);
        if (G.hp) x += up ? l : -l;
        k = campur(s[2], a[2], up ? Math.pow(u, 1.7) : 1 - Math.pow(1 - u, 2.4));
        small = q.slot ? halus(0.72, 1, u) : 1 - halus(0, 0.25, u);
        z = up ? 8 : 3;
      }
      q.e.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) scale(${k.toFixed(4)})`;
      q.e.style.setProperty("--k", k.toFixed(3));
      q.e.style.zIndex = z;
      q.ket.style.transform = `translate(${x.toFixed(1)}px,${(y + (G.D * k) / 2 + (G.hp ? 5 : 9)).toFixed(1)}px)`;
      q.ket.style.opacity = small.toFixed(3);
    }
  }
  const paint = (q) => {
    if (Math.abs(q.painted - q.f) < 1e-5) return;
    q.painted = q.f;
    R.fill(q, q.f, q.i ? 0 : E.level.finished);
    q.e.style.setProperty("--f", q.f.toFixed(3));
  };

  /* ---------- the thing in the middle: the next one, or the one that is pointed at ---------- */
  const source = (img, u) => {
    if (img.getAttribute("src") !== u) img.src = u;
  };
  function objects() {
    if (!G) return;
    source($("img", it[1].bd), `/langit/mushaf-${CH()}.webp`);
    {
      const v = point?.video || go[3]().v,
        w = v && E.rec[v.youtubeId],
        hp = $(".hp", it[3].bd);
      if (v) source($("img", hp), coverUrl(v, "small"));
      hp.classList.toggle("lebar", v?.shape === "wide");
      $("b", hp).style.width = w && resumeAt(w) ? watchedShare(w) + "%" : 0;
    }
    source($("img", it[4].bd), theme(point?.theme || go[4]().b?.slug || ""));
    lights(
      $("canvas", it[2].bd),
      G.D * 0.57,
      E.lands.map((v) => v.c),
      E.next.c,
      point?.place,
    );
    word();
  }
  const word = () =>
    glassWord($("canvas", it[0].bd), closeTanwin(tapped || point?.ar || go[0]().ar), G.D * 0.78, campur);

  /* ---------- the number, its word, the button ---------- */
  const satu = $("#satu span"),
    angka = $("#angka"),
    unit = (i) => (i ? K[`unit_${KINDS[i]}`] : isi(K.unit_kata, { n: E.level.n })),
    /* "60 dari 100", with everything but the first number small */
    number = (m, n) => {
      const [a, b] = K.of.split("{done}");
      angka.replaceChildren(a, nol(m), el("small", "", isi(b, { total: nol(n) })));
    },
    spoken = (i) =>
      [
        `${isi(K.of, { done: nol(done(i)), total: nol(total(i)) })} ${unit(i)}`,
        !i && E.level.finished && isi(K.levels_done, { n: E.level.finished }),
      ]
        .filter(Boolean)
        .join(", ");
  let last = "";
  const writeNumber = () => {
    if (tapped || point || open === "s" || (open && !kini)) return;
    const f = it[kini].f,
      m = Math.abs(f - share(kini)) < 1e-4 ? done(kini) : Math.floor(f * total(kini) + 1e-6),
      t = kini + ":" + m;
    if (t !== last) number(m, total(kini));
    last = t;
  };
  function write(aloud) {
    const l = go[kini](),
      all =
        !kini && !E.words.next
          ? K.words_done
          : kini === 3 && !E.offer && !E.half.length && E.done.length
            ? K.videos_done
            : "";
    satu.textContent = all || unit(kini);
    tb.textContent = l.t;
    tb.href = l.u;
    if (l.j) tb.setAttribute("aria-label", `${l.t}: ${l.j}`);
    else tb.removeAttribute("aria-label");
    writeNumber();
    if (aloud) kabar.textContent = [spoken(kini), all, l.j && isi(K.next, { name: l.j })].filter(Boolean).join(". ");
  }
  /* what stands at place m of the ring in front, counted from twelve o'clock */
  function meaning(i, m) {
    const n = done(i);
    if (i === 0) {
      const { ar, covered } = E.wordAt(m);
      return { s: isi(K.covers, { pct: pct.format(covered) }), ar, on: m <= n };
    }
    if (i === 1) {
      const on = pieceDone(1, m - 1);
      return { big: isi(K.ayah, { n: m }), s: on ? K.ayah_done : K.ayah_open, on };
    }
    if (i === 2) {
      const v = m <= n && E.lands[n - m];
      return v ? { s: v.name, place: v.c, on: 1 } : { big: isi(K.left, { n: nol(total(2) - n) }), s: K.not_opened };
    }
    if (i === 3) {
      const seen = E.done.concat(E.half),
        v = m <= seen.length ? seen[m - 1] : W.data.videos.filter((x) => !seen.includes(x))[m - 1 - seen.length];
      return { s: v.title, video: v, on: m <= n };
    }
    const b = E.week[m - 1];
    return { s: b.name, theme: b.slug, on: b.opened };
  }
  function pointAt(m, aloud) {
    const n = total(kini);
    if (open || turn || !n) m = 0;
    if (m) m = jepit(m, 1, n);
    if (m === (point ? point.m : 0)) return;
    const before = point;
    point = m ? { m, i: kini, ...meaning(kini, m) } : null;
    if (before && !point) it[before.i].e.classList.remove("sorot");
    if (point) {
      const q = it[kini];
      q.e.classList.add("sorot");
      $(".mata", q.e).style.transform = `rotate(${(((q.pieces ? m - 0.5 : m) / n) * 360).toFixed(2)}deg)`;
      angka.classList.toggle("belum", !point.on);
      if (point.big) angka.textContent = point.big;
      else number(m, n);
      satu.textContent = point.s;
      if (aloud) kabar.textContent = `${angka.textContent}, ${point.s}`;
    } else {
      angka.classList.remove("belum");
      last = "";
      write();
    }
    if ((point || before).i === 0) word();
    else if ((point || before).i > 1) objects();
  }
  /* which place of the ring is under that point of the screen; 0 when it is not on the ring */
  function onRing(e, wide) {
    const b = it[kini].tk.getBoundingClientRect(),
      half = b.width / 2,
      x = e.clientX - b.left - half,
      y = e.clientY - b.top - half,
      r = Math.hypot(x, y) / half;
    if (r < (wide ? 0.66 : 0.7) || r > 1.14) return 0;
    return Math.floor((((Math.atan2(x, -y) + TAU) % TAU) / TAU) * total(kini)) + 1;
  }
  function counts() {
    it.forEach((q) => {
      const { i } = q,
        v = done(i),
        n = total(i),
        span = $("span", q.ket),
        name = K[`name_${q.k}`],
        before = [q.pieces, q.marks, q.empty, q.lit.join()].join();
      q.goal = share(i);
      span.replaceChildren(...(v ? [el("b", "", nol(v)), name] : [name]));
      q.tk.setAttribute("aria-label", `${K[`ring_${q.k}`]}, ${spoken(i)}`);
      q.empty = !v;
      q.e.classList.toggle("kosong", q.empty);
      /* ayahs always, briefings while the pieces are long enough to be seen as pieces */
      if (i === 1 || (i === 4 && n > 1 && n <= PIECES_MOST)) {
        const all = Array.from({ length: n }, (_, j) => j);
        q.pieces = n;
        q.lit = all.filter((j) => pieceDone(i, j));
        q.next = all.filter((j) => !pieceDone(i, j)).slice(0, 1);
      } else {
        q.pieces = 0;
        q.marks = i > 2 ? Math.min(n, 60) : LOOK[q.k].marks;
      }
      if (G && before !== [q.pieces, q.marks, q.empty, q.lit.join()].join()) R.glass(q);
      q.painted = -1;
    });
    $("#tabel tbody").replaceChildren(
      ...KINDS.map((k, i) => {
        const tr = el("tr"),
          th = el("th", "", K[`ring_${k}`]);
        th.scope = "row";
        tr.append(th, el("td", "", nol(done(i))), el("td", "", nol(total(i))));
        return tr;
      }),
    );
    marks();
    $("b", pita).textContent = E.saved.total;
    pita.setAttribute("aria-label", `${K.saved}, ${E.saved.total}`);
    pita.classList.toggle("tiada", !E.saved.total);
    pita.inert = !E.saved.total;
    if (G) ribbon();
  }
  const marks = () => {
    sec.dataset.bagian = open === "s" ? "kitab" : it[kini].b.bagian;
    it.forEach((q) => {
      const front = q.i === kini;
      q.e.classList.toggle("besar", front);
      if (front) {
        q.tk.setAttribute("aria-current", "true");
        q.tk.setAttribute("aria-expanded", open === 1);
      } else {
        q.tk.removeAttribute("aria-current");
        q.tk.removeAttribute("aria-expanded");
      }
    });
  };
  const fill = (q, wait = 0, T = 1350) => {
    q.e.classList.remove("penuh");
    if (TENANG) {
      q.f = q.goal;
      q.fill = null;
      return filled(q);
    }
    q.fill = { from: q.f, to: q.goal, t0: performance.now() + wait, T };
  };
  function filled(q) {
    const p = q.f > 0.9995;
    if (p && !q.e.classList.contains("penuh") && !TENANG && q.i === kini) {
      q.sapu.classList.remove("jalan");
      void q.sapu.offsetWidth;
      q.sapu.classList.add("jalan");
    }
    q.e.classList.toggle("penuh", p);
  }

  function to(i) {
    i = (i + 5) % 5;
    if (i === kini || turn) return;
    pointAt(0);
    shut();
    const a = it[kini],
      b = it[i];
    a.from = a.slot;
    b.from = b.slot;
    [a.slot, b.slot] = [b.slot, a.slot];
    kini = i;
    marks();
    if (TENANG) {
      b.f = b.goal;
      write(1);
      place();
      S.minta(1);
      return;
    }
    turn = { a: a.i, b: i, t0: performance.now(), T: 1050 };
    sec.classList.add("ganti");
    it.forEach((q) => q.e.classList.toggle("lewat", q !== a && q !== b));
    b.e.classList.remove("penuh");
    b.fill = { from: b.f, to: 0, t0: turn.t0, T: 380 };
    S.minta();
  }

  /* ---------- pointer, finger, keyboard ---------- */
  let finger = null,
    touch = null,
    swiped = 0;
  it.forEach((q) => {
    W.on(q.tk, "click", () => {
      if (swiped) return;
      if (q.i !== kini) return to(q.i);
      if (open) return shut();
      if (turn) return;
      const m = finger && onRing(finger, 1);
      finger = null;
      if (m) return pointAt(m, 1);
      unfold();
    });
    /* the pointer: the number follows; a finger: one touch on the ring; arrow up and down: one by one */
    W.on(q.tk, "pointermove", (e) => {
      if (e.pointerType !== "touch" && q.i === kini) pointAt(onRing(e));
    });
    W.on(q.tk, "pointerleave", (e) => {
      if (e.pointerType !== "touch" && q.i === kini) pointAt(0);
    });
    W.on(q.tk, "blur", () => q.i === kini && pointAt(0));
    W.on(q.tk, "keydown", (e) => {
      const d = e.key === "ArrowUp" ? 1 : e.key === "ArrowDown" ? -1 : 0;
      if (!d || q.i !== kini || open || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      pointAt(jepit((point ? point.m : q.pieces ? 0 : done(kini)) + d, 1, total(kini)), 1);
    });
  });
  W.on($("#satu"), "click", () => !swiped && !turn && (open ? shut() : unfold()));
  W.on(window, "keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || scrollY > S.H * 0.5 || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))
      return;
    if (e.key === "Escape") {
      if (!open) return pointAt(0);
      const s = open === "s";
      shut();
      (s && E.saved.total ? pita : it[kini].tk).focus({ preventScroll: true });
      return;
    }
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const f = wadah.contains(D.activeElement);
    to(kini + d);
    if (f) it[kini].tk.focus({ preventScroll: true });
  });
  W.on(sec, "pointerdown", (e) => {
    swiped = 0;
    touch = [e.clientX, e.clientY];
    finger = e.pointerType === "touch" ? { clientX: e.clientX, clientY: e.clientY } : null;
    if (point && !e.target.closest(".besar button")) pointAt(0);
  });
  W.on(window, "pointerup", (e) => {
    if (!touch) return;
    const dx = e.clientX - touch[0],
      dy = e.clientY - touch[1];
    touch = null;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swiped = 1;
      W.setTimeout(() => (swiped = 0), 60);
      to(kini + (dx < 0 ? 1 : -1));
    }
  });
  W.on(window, "pointercancel", () => (touch = null));

  /* ---------- what the ring in front holds, around it ---------- */
  const bright = (y) => {
    const q = L.warnaDi(L.langit(S, 1), 0.5, ((G.H - y) / S.H) * (S.lukis ? depth(CH()) : 1));
    return 0.2126 * Math.pow(q[0], 2.2) + 0.7152 * Math.pow(q[1], 2.2) + 0.0722 * Math.pow(q[2], 2.2) > 0.24;
  };
  function shut() {
    if (!open) return;
    const p = point;
    open = 0;
    point = null;
    if (p) objects();
    sec.classList.remove("buka", "buka-s", "tanya");
    kiri.inert = kanan.inert = lain.inert = true;
    it.forEach((q) => (q.e.inert = false));
    if (tapped) {
      tapped = null;
      word();
    }
    last = "";
    write();
    marks();
    ribbon();
  }
  const HOLD = {
    /* the known words, the more often they occur the larger */
    kata() {
      return E.known.map((w) => {
        const text = closeTanwin(w.ar),
          e = w.voice ? el("button", "ar kt", text) : link("ar kt", `${TO.path}/${w.level}/${w.batch}`, text);
        e.lang = "ar";
        e.dir = "rtl";
        e.style.setProperty("--u", Math.sqrt((w.count || 60) / 3226).toFixed(3));
        if (!w.voice) return e;
        e.type = "button";
        const means = id ? w.id : w.en;
        e.setAttribute("aria-label", `${text}, ${means}, ${isi(K.times, { n: nol(w.count) })}`);
        e.onclick = () => {
          $$(".kt.pilih", sec).forEach((x) => x.classList.remove("pilih"));
          e.classList.add("pilih");
          tapped = w.ar;
          word();
          angka.replaceChildren(el("i", "", means));
          satu.textContent = isi(K.times, { n: nol(w.count) });
          kabar.textContent = means;
          say(wordVoice(w.voice));
        };
        return e;
      });
    },
    ayat: () =>
      AYAHS.map((ar, j) => {
        const on = pieceDone(1, j),
          a = link("ar ay" + (on ? " ada" : ""), ayahTo(j + 1), ar);
        a.lang = "ar";
        a.dir = "rtl";
        a.setAttribute("aria-label", `${isi(K.ayah, { n: j + 1 })}, ${on ? K.ayah_done : K.ayah_open}`);
        return a;
      }),
    tempat() {
      const place = (v, c) => {
        const a = link("tp", atlasTo(v.at), v.name);
        for (const t of ["pointerover", "focus"])
          a.addEventListener(t, () => ((point = { i: 2, place: c }), objects()));
        for (const t of ["pointerout", "blur"]) a.addEventListener(t, () => ((point = null), objects()));
        return a;
      };
      return [
        ...E.lands.map((v) => place(v, v.c)),
        ...E.rooms.map((v) => {
          const a = link("tp bg", atlasTo(v.at));
          a.append(icon(ICONS.kubah), v.name);
          return a;
        }),
      ];
    },
    video() {
      const shown = [...E.half, ...E.done];
      return (shown.length ? shown : W.data.videos.slice(0, 6)).map((v) => {
        const a = link(v.shape === "wide" ? "sp lebar" : "sp", videoTo(v)),
          img = el("img"),
          from = resumeAt(E.rec[v.youtubeId]);
        img.alt = "";
        img.src = coverUrl(v, "small");
        a.append(img);
        a.title = v.title;
        a.setAttribute("aria-label", v.title + (from ? `, ${isi(K.resume, { time: clock(from) }).toLowerCase()}` : ""));
        if (from) {
          const line = el("b");
          line.style.setProperty("--s", watchedShare(E.rec[v.youtubeId]).toFixed(0) + "%");
          a.append(line);
        }
        return a;
      });
    },
    bahan: () => [
      ...E.week.map((b) => {
        const a = link("gl" + (b.opened ? " ada" : ""), b.to),
          span = el("span"),
          img = el("img"),
          n = b.opened?.length || 0,
          dots = el("i");
        img.alt = "";
        img.src = theme(b.slug);
        span.append(img);
        dots.style.setProperty("--n", Math.min(9, n));
        a.append(span, dots, b.name);
        a.setAttribute("aria-label", `${b.name}, ${!b.opened ? K.not_opened : n ? isi(K.parts, { n }) : K.opened}`);
        return a;
      }),
      ...E.earlier.map((b) => {
        const a = link("lm", `${TO.briefings}/${b.slug}`),
          img = el("img"),
          day = new Date(b.slug.slice(0, 10)).toLocaleDateString(bahasa, {
            day: "numeric",
            month: "short",
            timeZone: "UTC",
          });
        img.alt = "";
        img.src = theme(b.slug);
        a.append(img, `${b.name} `, el("small", "", day));
        return a;
      }),
    ],
  };
  /* under the button: every level as a small ring, or where all of it is */
  const BELOW = {
    kata() {
      const a = link("tingkat", TO.path),
        zero = E.words.next?.level === 0 ? 0 : 1;
      const all = [{ n: 0, words: zero, total: 1 }, ...E.words.levels];
      a.setAttribute(
        "aria-label",
        `${K.all_levels}: ${all
          .map((l) =>
            l.n
              ? isi(K.level_words, { n: l.n, done: nol(l.words), total: nol(l.total) })
              : zero
                ? isi(K.level, { n: 0 })
                : "",
          )
          .filter(Boolean)
          .join(", ")}`,
      );
      a.append(
        ...all.map((l) => {
          const s = el("span", l.words >= l.total ? "tuntas" : "", l.n);
          s.style.setProperty("--p", (l.words * 100) / l.total + "%");
          return s;
        }),
      );
      return [a];
    },
    ayat: () => [],
    tempat: () => [link("", TO.atlas, K.atlas_open)],
    video() {
      const list = [link("", TO.video, K.videos_all)];
      if (E.done.length || E.half.length) {
        const b = el("button", "", K.clear);
        b.type = "button";
        b.onclick = () => ask(true);
        list.push(b);
      }
      return list;
    },
    bahan: () => [link("", TO.khutbah, K.khutbah), link("", TO.briefings, K.briefings_all)],
  };
  /* the record of the videos can be forgotten, after a second question */
  function ask(yes) {
    sec.classList.toggle("tanya", yes);
    if (!yes) {
      lain.replaceChildren(...BELOW.video());
      $("button", lain)?.focus({ preventScroll: true });
      return;
    }
    const q = el("span", "", K.clear_ask),
      a = el("button", "ya", K.clear_yes),
      b = el("button", "", K.clear_no);
    q.id = "yakin";
    a.type = b.type = "button";
    b.setAttribute("aria-describedby", "yakin");
    a.onclick = () => {
      changeVideoRecord(null);
      shut();
      again();
      it[3].tk.focus({ preventScroll: true });
    };
    b.onclick = () => ask(false);
    lain.replaceChildren(q, a, b);
    b.focus({ preventScroll: true });
  }
  function unfold() {
    if (open || turn) return;
    pointAt(0);
    open = 1;
    const k = KINDS[kini],
      y = G.slot[0][1],
      w = G.w;
    let B = HOLD[k]();
    lain.replaceChildren(...BELOW[k]());
    /* a phone has room for some of the ayahs: the ones up to the next */
    if (k === "ayat" && G.hp) {
      const next = AYAHS.findIndex((_, j) => !pieceDone(1, j)),
        fit = Math.max(2, Math.floor((G.H - G.bw - (G.py + G.ang + G.jt + 80)) / 40));
      B = B.slice(0, next < 0 ? 7 : next + 1).slice(-fit);
      if (B.length < 2) B = HOLD.ayat().slice(0, 2);
    }
    const X = [[], []];
    if (G.hp) X[1] = B;
    else if (k === "ayat") [X[1], X[0]] = [B.slice(0, 4), B.slice(4)];
    else B.forEach((b, j) => X[(j + 1) % 2].push(b));
    [kiri, kanan].forEach((e, j) => {
      e.replaceChildren(...X[j]);
      e.className = "sisi s-" + k + (X[j].length > 8 ? " banyak" : "");
      if (G.hp) {
        const t = G.py + G.ang + 22 + G.jt + 48 + 10,
          tg = G.H - G.bw - t - (lain.firstChild ? 44 : 0);
        e.style.cssText = `left:14px;width:${w - 28}px;top:${t}px;height:${tg}px;--ay:${Math.min(w * 0.064, tg / Math.max(1, X[j].length) / 1.9).toFixed(1)}px`;
      } else {
        const l = G.D / 2 + G.D * 0.11;
        e.style.cssText = `left:${j ? w / 2 + l : G.m}px;width:${w / 2 - l - G.m}px;top:84px;height:${(y - 84) * 2}px`;
      }
      e.classList.add("ukur");
      while (e.children.length > 1 && e.scrollHeight > e.clientHeight + 2)
        (k === "ayat" ? e.firstChild : e.lastChild).remove();
      e.classList.remove("ukur");
      e.inert = false;
      e.classList.toggle("tinta-gelap", bright(G.hp ? parseFloat(e.style.top) + parseFloat(e.style.height) * 0.42 : y));
    });
    lain.inert = false;
    lain.style.top =
      (G.hp ? parseFloat(kanan.style.top) + parseFloat(kanan.style.height) - 2 : G.py + G.ang + G.jt + 86) + "px";
    lain.classList.toggle("tinta-gelap", bright(parseFloat(lain.style.top) + 22));
    it.forEach((q) => (q.e.inert = q.i !== kini));
    sec.classList.add("buka");
    if (k === "kata" && E.words.words) {
      angka.replaceChildren(nol(E.words.words), el("small", "", ` ${K.name_kata}`));
      satu.textContent = isi(K.covers, { pct: pct.format(E.words.covered) });
      last = "";
    }
    if (k === "ayat") satu.textContent = isi(K.exercises, { done: E.lessons.done, total: E.lessons.total });
    kabar.textContent = `${angka.textContent} ${satu.textContent}`;
    marks();
  }
  W.on(sec, "click", (e) => open && !e.target.closest("button,a,.lain") && shut());

  /* ---------- what is saved: one ribbon from the upper edge, with how many. Nothing saved: no ribbon ---------- */
  function ribbon() {
    const {
        D: Db,
        hp,
        slot: [[cx, cy]],
      } = G,
      T = Math.round(Db * (hp ? 0.34 : 0.4)),
      P = Math.round(T * 2.9),
      b = open === "s";
    if (pita._t !== T) {
      pita._t = T;
      pita.style.width = T + "px";
      pita.style.height = P + "px";
      $("i", pita).innerHTML = satin(P, T, SATIN.red, { gloss: 1 });
    }
    /* small: in the widest gap of the header, so it covers no link; open: where the large ring was */
    const at = (e) => {
        const p = e && S.posisi(e);
        return p && p.w && p.y < 80 ? p : null;
      },
      row = [at($(".atas .nama")), ...$$(".atas .bagian a").map(at), at($(".atas .alat"))].filter(Boolean),
      gaps = row.slice(1).map((p, i) => [row[i].x + row[i].w, p.x]),
      gap = gaps.reduce((m, q) => (q[1] - q[0] > m[1] - m[0] + 8 ? q : m), gaps.pop() || [cx, cx]),
      /* never as wide as its gap */
      k = b ? 1 : (hp ? 34 : Math.max(28, Math.min(46, gap[1] - gap[0] - 20))) / T,
      x = b ? cx : (gap[0] + gap[1]) / 2,
      y = b
        ? cy + Db * 0.43 - P
        : pita.classList.contains("tiada") || sec.classList.contains("mula")
          ? -P * k - 30
          : (hp ? cy - Db / 2 - 7 : 126) - P * k;
    pita.style.transform = `translate(${(x - T / 2).toFixed(1)}px,${y.toFixed(1)}px) scale(${k.toFixed(4)})`;
    pita.style.setProperty("--k", k.toFixed(4));
    pita.style.setProperty("--T", T + "px");
    pita.setAttribute("aria-expanded", b);
  }
  function unfoldSaved() {
    if (turn || open === "s" || !E.saved.total) return;
    pointAt(0);
    shut();
    open = "s";
    const { hp, w } = G,
      T = hp ? 46 : 50,
      jr = hp ? 8 : 11,
      cw = hp ? w : w / 2 - G.D * 0.5 - 26,
      y = G.slot[0][1],
      t = hp ? G.py + G.ang + 22 + G.jt + 58 : 92,
      tg = hp ? G.H - G.bw - t : (y - 92) * 2,
      m = Math.max(1, Math.floor((tg + jr) / (T + jr))),
      all = [
        ...(W.data.account?.newest ?? []),
        ...E.saved.readings.map((r) => ({ k: "bacaan", n: r.name, when: r.when, to: `/${bahasa}/${r.ref}` })),
      ].sort((a, b) => b.when - a.when),
      X = hp ? [all.slice(0, m), []] : [0, 1].map((s) => all.filter((_, j) => j % 2 !== s).slice(0, m));
    lain.replaceChildren();
    [hp ? kanan : kiri, hp ? kiri : kanan].forEach((e, s) => {
      e.className = "sisi s-simpan" + (s ? " kn" : "");
      e.style.cssText = `${s ? "right" : "left"}:0;width:${cw.toFixed(0)}px;top:${t}px;height:${tg.toFixed(0)}px;gap:${jr}px`;
      e.replaceChildren(
        ...X[s].map((x, j) => {
          const P = Math.round(
              Math.min(cw * 0.98, 520, Math.max(hp ? 210 : 250, x.n.length * (hp ? 8.1 : 8.6) + (hp ? 96 : 116))),
            ),
            a = link("tl" + (s ? " kn" : ""), x.to);
          a.style.cssText = `--j:${j};width:${P}px;height:${T}px`;
          a.innerHTML = satin(P, T, SATIN[x.k], { lying: true, gloss: 1 });
          const nm = el("span", "nm"),
            i = icon(ICONS[x.k]);
          i.setAttribute("class", "ik");
          nm.append(i, el("span", "", closeTanwin(x.n)));
          a.append(nm);
          a.title = x.n;
          a.setAttribute("aria-label", `${K[`saved_${x.k}`]}: ${closeTanwin(x.n)}`);
          return a;
        }),
      );
      e.inert = false;
    });
    it.forEach((q) => (q.e.inert = true));
    sec.classList.add("buka", "buka-s");
    angka.replaceChildren(el("i", "", K.saved));
    last = "";
    satu.textContent = "\u00a0";
    tb.textContent = K.saved_all;
    tb.href = W.data.account ? TO.saved : TO.readings;
    tb.removeAttribute("aria-label");
    kabar.textContent = `${K.saved}, ${E.saved.total}`;
    marks();
    ribbon();
  }
  W.on(pita, "click", () => !swiped && (open === "s" ? shut() : unfoldSaved()));

  /* ---------- the sky, and what moves: one loop, the site's own ---------- */
  /* land, the clouds over it and the sun or moon stand on the page at the lower edge of the first screen and scroll away with
     the rings (Lapang.mendarat); behind them only the sky is left */
  const drift = (tn, w, sk, aw) => (n, x0, lb, up, speed, k, kb) => {
    const j = w + lb + 80,
      x = ((((x0 - aw * speed + lb + 40) % j) + j) % j) - lb - 40;
    return { n, x, y: tn - up * sk, w: lb, k, cermin: 1, kabut: kb };
  };
  const clouds = (tn, w, H, hp, sk, aw) => {
    const a = drift(tn, w, sk, aw);
    return hp
      ? [a("hampar", w * 0.55, w * 0.8, 30, 1.1, 0.5, 0.75), a("gumul", -w * 0.3, w * 0.8, 10, 2.2, 0.85, 0.45)]
      : [
          a("hampar", w * 0.68, w * 0.22, 34, 1.5, 0.55, 0.8),
          a("panjang", w * 0.77, w * 0.2, 52, 1.9, 0.7, 0.6),
          a("gumul", w * 0.02, Math.min(w * 0.27, H * 0.56), 16, 2.4, 1, 0.45),
        ];
  };
  const sun = (nm, tn, w, H, hp) =>
    nm === "pagi" || nm === "sore"
      ? hp
        ? [w * 0.85, tn - H * 0.15]
        : [w * 0.925, tn - H * 0.16]
      : nm === "siang"
        ? [w * 1.03, tn - H * 0.44]
        : hp
          ? [w * 0.11, H * 0.118]
          : [w * 0.935, tn - H * 0.285];
  const text = (w, H, hp) => [w / 2, H - G.H + G.py + G.ang * 0.9, hp ? 190 : 330, hp ? 120 : 130],
    foot = $(".kaki-lapang"),
    edge = () => {
      const p = S.posisi(sec);
      return p.y + p.h;
    };
  const land = L.mendarat(S, foot, {
      di: () => (S.W < 760 ? S.posisi(foot).y : edge()),
      geser: (y, hp) => (hp ? y - edge() : 0),
      /* phone: on the first screen the land lies at its lower edge, then glides down to the road at the foot of the page, so the
         sentence between them stays in the sky */
      rapat: (hp, low, nm) => depth(nm || CH()),
      awan: clouds,
      mt: sun,
      kuat: (nm, hp) => (nm === "malam" && hp ? 0 : 1),
      pudar: (hp) => (hp ? 0.62 : 0.74),
      tulisan: (w, H, hp) => (G ? text(w, H, hp) : undefined),
    }),
    of = [310, 30, 26];
  S.atur((o) => {
    if (!G) return;
    const t = performance.now(),
      dj = TENANG || t - tl > 400 ? 0 : (t - tl) / 1000;
    tl = t;
    jam += dj;
    const w = S.W,
      H = S.H,
      hp = G.hp,
      g = L.langit(S, 1),
      nm = S.alih && S.alih[1] < 0.5 ? S.alih[0] : CH();
    o.t = jam;
    o.kunci = nm;
    let more = false;
    /* a star may look like the dot of a letter: they go out while a ring is open, and in the morning and evening while
       the word is in front. By day there are none */
    {
      const m = nm === "siang" || open === 1 || (nm !== "malam" && !kini) ? 0 : 1;
      if (stars !== m) {
        stars = TENANG || !dj ? m : m > stars ? Math.min(m, stars + dj * 2.5) : Math.max(m, stars - dj * 4);
        more = true;
      }
      /* by day and in the morning the light on the right is held back, so words can be read there */
      const rd = nm === "siang" ? (hp ? 0.3 : 0.6) : nm === "pagi" ? (hp ? 0.4 : 0.65) : 1;
      o.langit = { ...g, bintang: (g.bintang || 0) * stars, gl: [g.gl[0], g.gl[1] * rd, g.gl[2]] };
    }
    if (turn) {
      more = true;
      const u = (t - turn.t0) / turn.T;
      if (u > 0.62 && !turn.written) {
        turn.written = 1;
        const q = it[kini];
        q.f = 0;
        q.fill = { from: 0, to: q.goal, t0: t + 160, T: 1350 };
        write(1);
        sec.classList.remove("ganti");
      }
      if (u >= 1) turn = null;
      place();
    }
    for (const q of it) {
      const a = q.fill;
      if (a) {
        more = true;
        const u = jepit((t - a.t0) / a.T, 0, 1),
          e = a.to < a.from ? u * u * (3 - 2 * u) : 1 - Math.pow(1 - u, 3);
        q.f = campur(a.from, a.to, e);
        if (u >= 1) {
          q.f = a.to;
          q.fill = null;
          if (a.to) filled(q);
        }
      }
      paint(q);
    }
    writeNumber();
    const tn = G.y0 + G.H - S.y,
      rapat = S.lukis ? depth(nm) : 1;
    if (S.lukis) {
      const down = G.y0 + G.H + H * 0.74 * halus(0, hp ? 0.42 : 0.54, S.y / H);
      of[0] = 310 + jam * 1.3;
      of[1] = 30 + jam * 2.7;
      of[2] = 26 + jam * 5;
      /* scrolling climbs into the sky: the far sky sinks slowly behind the first screen */
      o.lapang = {
        mt:
          nm === "malam"
            ? hp
              ? [w * 0.11, H * 0.118 - S.y * 0.5]
              : [w * 0.935, down - H * 0.285]
            : sun(nm, down, w, H, hp),
        mtKuat: nm !== "malam" ? 1 : hp ? 1 - halus(H * 0.02, H * 0.12, S.y) : 0,
        hor: down,
        rapat,
        tanah: down - 14,
        geser: -jam * 0.12,
        tulisan: S.y < 2 ? text(w, H, hp) : undefined,
        awan: [],
        darat: null,
      };
      land.gerak(g, nm, jam, jam, of);
    }
    /* ink by how bright the sky is behind the words */
    if (S.y < H * 0.6) {
      const key = nm + (S.alih ? S.alih[1].toFixed(1) : "") + it.map((q) => q.slot).join("") + (turn ? "p" : "");
      if (key !== ink) {
        ink = key;
        const light = (y) => {
          const q = L.warnaDi(g, 0.5, ((G.H - y) / H) * rapat);
          return 0.2126 * Math.pow(q[0], 2.2) + 0.7152 * Math.pow(q[1], 2.2) + 0.0722 * Math.pow(q[2], 2.2) > 0.27;
        };
        pusat.classList.toggle("tinta-gelap", light(G.py + G.ang * 0.5));
        it.forEach((q) => {
          const s = G.slot[q.slot || 1];
          q.ket.classList.toggle("tinta-gelap", light(s[1] + (G.D * s[2]) / 2 + 18));
        });
        const c = L.warnaDi(g, 0.5, Math.max(0, ((tn - 40) / H) * rapat)).map((v) => Math.round(v * 255));
        D.documentElement.style.setProperty("--l-atas", `rgb(${c})`);
      }
    }
    if (more) o.lagi = true;
    if (!TENANG && !soon && !D.hidden && S.y < H * 1.05 && S.lukis)
      soon = W.setTimeout(() => {
        soon = 0;
        S.minta(1);
      }, 50);
  });
  W.on(D, "visibilitychange", () => !D.hidden && S.minta(1));
  W.on(D, "cahaya", () => {
    ink = "";
    objects();
    if (!S.lukis) L.darat($(".darat", sec));
    S.minta(1);
  });

  /* ---------- begin; and again when something changed in another tab or on the way back here ---------- */
  function again() {
    const before = JSON.stringify(E);
    E = progress(W.data);
    if (JSON.stringify(E) === before) return;
    pointAt(0);
    shut();
    counts();
    objects();
    it.forEach((q, j) => fill(q, j * 60));
    last = "";
    write(1);
    S.minta(1);
  }
  W.on(window, "storage", again);
  W.on(window, "pageshow", (e) => e.persisted && again());

  for (const e of [pusat, pita, $("#tabel")]) e.hidden = false;
  /* nothing yet, or a verse begun and no word learnt: Al-Fatihah stands in front */
  if (nothing() || ((E.begun || E.lessons.done) && !E.words.started)) {
    kini = 1;
    it[0].slot = 1;
    it[1].slot = 0;
  }
  counts();
  S.saatUkur(measure);
  S.ukur();
  it.forEach((q, j) => {
    if (!TENANG) return fill(q, 250 + (q.i === kini ? 0 : 160 + j * 110), 1500);
    q.f = q.goal;
    q.e.classList.toggle("penuh", q.f > 0.9995);
  });
  write();
  S.minta(1);
  W.setTimeout(
    () => {
      sec.classList.remove("mula");
      ribbon();
    },
    TENANG ? 0 : 900,
  );
  if (D.fonts?.load)
    D.fonts
      .load(`400 80px ${getComputedStyle(D.documentElement).getPropertyValue("--ar")}`, AYAHS[0])
      .then(() => G && word());
}
