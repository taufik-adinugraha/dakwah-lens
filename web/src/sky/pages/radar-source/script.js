/* One source from near (/radar/<platform>): the lines from the balls of the map to their names, the ring of the tone, the
 * stream of the topics, the ladder, the covers of the videos, and the rest of the stories. `W.data`: see View.tsx. */
import { grafik as graphs } from "@/sky/engine/grafik";

import { TONE_LINES } from "./tone-lines";

export function start(W) {
  graphs(W);
  const S = W.Situs,
    { $, $$ } = S,
    G = W.Grafik,
    D = document,
    NS = "http://www.w3.org/2000/svg",
    R = W.data,
    kata = R.words;
  const el = (tag, name, text) => {
    const e = D.createElement(tag);
    if (name) e.className = name;
    if (text != null) e.textContent = text;
    return e;
  };

  W.Ruang.pasang({
    rapat: [3.6, 3.7],
    awan: 0,
    bulanRendah: true,
    /* sun and moon a little nearer to the edge, so that their glare isn't behind the numbers at the far right */
    bulanDi: (n, tn, w, H) =>
      S.W < 760
        ? n === "siang"
          ? [w * 1.2, tn - H * 0.44]
          : [w * 0.84, tn - H * (n === "malam" ? 0.165 : 0.085)]
        : n === "siang"
          ? [w * 1.12, tn - H * 0.44]
          : n === "pagi"
            ? [w * 1.05, tn - H * 0.06]
            : [w * 0.975, tn - H * (n === "malam" ? 0.2 : 0.1)],
  });
  W.Ruang.tinta($$("#dari, .dari, .pilihan a, .ket, .ket-v, h2.gelar, #awal .deret a"));

  /* ---------- the map: from each ball a thin line to its name ---------- */
  const pw = $(".peta-w");
  function garis() {
    if (!pw || !pw.offsetWidth) return;
    const w = pw.offsetWidth,
      h = pw.offsetHeight,
      hp = S.W < 760,
      fd = hp ? (S.H < 700 ? 0.088 : 0.1) : 0.063,
      sv = $("svg", pw);
    pw.style.setProperty("--dm", (w * fd).toFixed(1) + "px");
    sv.replaceChildren();
    $$("li", pw).forEach((li, i) => {
      if (li.dataset.w === "national") return;
      const s = getComputedStyle(li),
        v = (k) => +s.getPropertyValue(k),
        x = (v("--x") / 100) * w,
        y = (v("--y") / 100) * h,
        l = $("span", li),
        a0 = l.offsetLeft + (i || hp ? 0 : l.offsetWidth / 2),
        aw = l.offsetWidth / 2 - 14,
        a = hp ? Math.max(a0 - aw, Math.min(a0 + aw, x)) : a0,
        by = l.offsetTop,
        lh = l.offsetHeight,
        r = (v("--r") * w * fd) / 2,
        ty = by > y ? by - lh / 2 + 3 : by + lh / 2 - 3,
        d = Math.hypot(a - x, ty - y);
      if (!(d >= r + (hp ? 6 : 16))) return;
      const p = D.createElementNS(NS, "path"),
        u = r / d;
      p.setAttribute(
        "d",
        `M${(x + (a - x) * u).toFixed(1)} ${(y + (ty - y) * u).toFixed(1)}L${a.toFixed(1)} ${ty.toFixed(1)}`,
      );
      sv.append(p);
    });
  }
  S.saatUkur(garis);

  /* ---------- graphs ---------- */
  const elNada = $("#nada");
  const grafikNada =
    elNada &&
    G.nada(elNada, {
      data: { semua: R.tone },
      kini: "semua",
      satuan: kata.unit,
      klik: (k) => pilihNada(k ? NADA[k] : "", !!k),
    });
  /* the graph and the choice above the list always show the same tone */
  const samakan = (tone) => grafikNada && grafikNada.pilih(Object.keys(NADA).find((k) => NADA[k] === tone));
  const elArus = $("#arus");
  if (elArus)
    G.hari(elArus, {
      hari: R.days,
      seri: R.topics.map((t) => ({ n: t.name, v: t.days })),
      sementara: 2,
      satuan: kata.unit,
      ajakan: kata.hint,
    });
  /* the bars grow when they come into view */
  if (!S.TENANG)
    $$(".g-sinar").forEach((ul) => {
      ul.classList.add("tunggu");
      G.saatTerlihat(ul, () => W.requestAnimationFrame(() => ul.classList.remove("tunggu")));
    });

  /* ---------- up and down ---------- */
  const nn = $("#n-naik"),
    tangga = $(".tangga"),
    tl = $$(".tangga button");
  /* a number that would lie on one of the lines moves just past it, away from its picture */
  if (tangga)
    S.saatUkur(() => {
      const lines = $$(".grs", tangga).map((g) => g.offsetTop),
        u = lines[1] - lines[0];
      $$("li", tangga).forEach((li) => {
        const b = $("b", li),
          down = li.classList.contains("turun"),
          half = (li.firstChild.offsetHeight / 2 - 2) * (down ? -1 : 1),
          near = lines[1] - +li.style.getPropertyValue("--v") * u + half - (down ? 4 : 0),
          far = near + b.offsetHeight * (down ? -1 : 1),
          line = lines.find((y) => Math.min(near, far) < y && Math.max(near, far) > y);
        b.style.setProperty("--geser", line === undefined ? "0px" : (line - near + (down ? -2 : 1)).toFixed(1) + "px");
      });
    });
  function sebut(b) {
    if (b.getAttribute("aria-pressed") === "true") return;
    tl.forEach((x) => x.setAttribute("aria-pressed", x === b));
    nn.replaceChildren(el("b", "", $(".nm-n", b).textContent), b.dataset.k);
  }
  tl.forEach((b) => {
    W.on(b, "click", () => sebut(b));
    W.on(b, "pointerenter", (e) => {
      if (e.pointerType === "mouse") sebut(b);
    });
    W.on(b, "focus", () => sebut(b));
  });

  /* ---------- YouTube: the covers are the graph. What is new about one appears when it is touched ---------- */
  const papan = $$(".papan-s"),
    kv = $("#ket-v");
  let dipilih = null;
  function pilihV(li) {
    if (dipilih) dipilih.classList.remove("kini");
    dipilih = li;
    if (li) li.classList.add("kini");
    kv.textContent = li ? $(".rinci", li).textContent : kata.videosHint;
  }
  function besar() {
    papan.forEach((p) => {
      if (!p.offsetWidth) return;
      const ul = $("ul", p),
        q = [...ul.children].map((l) => +l.style.getPropertyValue("--p")),
        five = q.slice(0, 5).reduce((x, y) => x + y, 0);
      ul.style.setProperty(
        "--bs",
        (S.W < 760 ? Math.min(286, S.W * 0.72) : Math.min(300, (p.clientWidth - 4 * 30 - 2) / five)).toFixed(1) + "px",
      );
    });
  }
  /* a row wider than the screen moves once by itself, so that one sees there is more; any touch stops it */
  function intip(e) {
    const j = e.scrollWidth - e.clientWidth;
    if (j < 40 || S.TENANG) return;
    let id = 0,
      t0 = 0;
    const stop = () => cancelAnimationFrame(id),
      f = (t) => {
        t0 = t0 || t + 600;
        const u = Math.max(0, Math.min(1, (t - t0) / 2500));
        e.scrollLeft = j * 0.34 * Math.sin(Math.PI * u) ** 2;
        if (u < 1) id = W.requestAnimationFrame(f);
      };
    ["pointerdown", "touchstart", "wheel", "focusin"].forEach((n) => W.on(e, n, stop, { passive: true }));
    id = W.requestAnimationFrame(f);
  }
  if (papan.length) {
    papan.forEach((p, i) => {
      p.classList.toggle("tutup", i > 0);
      const ul = $("ul", p);
      W.on(ul, "pointerleave", (e) => {
        if (e.pointerType === "mouse") pilihV(null);
      });
      $$("li", ul).forEach((li) => {
        const a = $("a", li) || li.firstChild;
        /* mouse or keyboard: at once. Finger: the first touch tells about it, the second opens the video */
        let jari = false;
        W.on(a, "pointerdown", (e) => {
          jari = e.pointerType !== "mouse" && dipilih !== li;
        });
        W.on(a, "pointerenter", (e) => {
          if (e.pointerType === "mouse") pilihV(li);
        });
        W.on(a, "focus", () => {
          if (!jari) pilihV(li);
        });
        W.on(a, "click", (e) => {
          if (!jari) return;
          e.preventDefault();
          jari = false;
          pilihV(li);
        });
        const im = $("img", li);
        if (im) {
          const gone = () => im.remove();
          if (im.complete && !im.naturalWidth && im.loading !== "lazy") gone();
          else W.on(im, "error", gone);
        }
      });
    });
    if (papan.length > 1)
      G.saklar(
        $("#saklar-v"),
        papan.map((p) => [p.dataset.v, kata[p.dataset.v]]),
        (k) => {
          papan.forEach((p) => p.classList.toggle("tutup", p.dataset.v !== k));
          pilihV(null);
          S.ukur();
        },
        { nama: kata.sort },
      );
    S.saatUkur(besar);
    intip($("ul", papan[0]));
  }

  /* ---------- the stories: the first stand in the page, the rest comes when somebody asks ---------- */
  const NADA = { positif: "positive", netral: "neutral", negatif: "negative" },
    kr = $("#koran"),
    lagi = $("#lagi"),
    gagal = $("#gagal"),
    kosong = $("#kosong"),
    pn = $$("#pilih-nada a");
  let semua = null,
    usai = false,
    nada = (pn.find((a) => a.hasAttribute("aria-current")) || { dataset: { n: "" } }).dataset.n,
    tampil = 13;
  W.atEnd(() => {
    usai = true;
  });
  if (nada) samakan(nada);
  const muat = () =>
    (semua ??= fetch(kr.dataset.url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .catch((e) => {
        semua = null;
        throw e;
      }));
  function butir(p) {
    const li = el("li"),
      a = el(p.url ? "a" : "div"),
      m = el("small");
    if (p.url) {
      a.href = p.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    if (p.tone) {
      const s = D.createElementNS(NS, "svg"),
        d = D.createElementNS(NS, "path");
      s.setAttribute("viewBox", "0 0 21 14");
      s.setAttribute("class", "n-" + p.tone);
      s.setAttribute("aria-hidden", "true");
      d.setAttribute("d", TONE_LINES[p.tone]);
      s.append(d);
      m.append(s);
    }
    m.append(
      el(
        "span",
        "",
        [p.author, p.theme, p.match != null && kata.match.replace("#", p.match)].filter(Boolean).join(" · "),
      ),
    );
    if (p.tone) m.append(el("span", "sr", ", " + kata.toneOf[p.tone]));
    a.append(el("span", "", p.title), m);
    li.append(a);
    return li;
  }
  /** Draws the first `tampil` of the chosen tone; resolves false when they couldn't be fetched. */
  async function gambar(fokus) {
    gagal.textContent = "";
    kr.setAttribute("aria-busy", "true");
    let all;
    try {
      all = (await muat()).stories;
    } catch {
      gagal.textContent = gagal.dataset.pesan;
      return false;
    } finally {
      kr.removeAttribute("aria-busy");
    }
    if (usai) return true;
    const isi = nada ? all.filter((p) => p.tone === nada) : all,
      [utama, kecil] = $$("ul", kr),
      lama = kr.querySelectorAll("li").length;
    utama.replaceChildren(...isi.slice(0, 4).map(butir));
    kecil.replaceChildren(...isi.slice(4, tampil).map(butir));
    kosong.hidden = isi.length > 0;
    if (!isi.length) kosong.textContent = kata.none[nada];
    lagi.hidden = isi.length <= tampil;
    S.ukur();
    if (fokus) {
      const baru = $$("li > a, li > div", kr)[lama];
      if (baru) baru.focus({ preventScroll: true });
    }
    return true;
  }
  async function pilihNada(k, turun) {
    if (!kr) return;
    const dulu = nada;
    nada = k;
    tampil = 13;
    if (!(await gambar())) {
      kr.before(gagal); // told where it was asked: under the choice, not below the whole list
      nada = dulu;
      samakan(dulu);
      return;
    }
    pn.forEach((a) => {
      if (a.dataset.n === k) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
    samakan(k);
    if (turun) $("#daftar").scrollIntoView({ behavior: S.TENANG ? "auto" : "smooth", block: "start" });
  }
  const biasa = (e) => !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.button;
  pn.forEach((a) =>
    W.on(a, "click", (e) => {
      if (!biasa(e)) return;
      e.preventDefault();
      pilihNada(a.dataset.n);
    }),
  );
  if (lagi)
    W.on(lagi, "click", (e) => {
      if (!biasa(e)) return;
      e.preventDefault();
      tampil += 24;
      gambar(true).then((ok) => {
        if (ok) return;
        lagi.parentNode.after(gagal);
        tampil -= 24;
      });
    });
}
