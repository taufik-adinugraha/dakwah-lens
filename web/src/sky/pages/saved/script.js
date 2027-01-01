/* Yang Anda simpan: every saved thing is a ribbon; a tap opens the book at its page. "Lepas" pulls the ribbon out, and
 * its pale end stays to put it back. What is in the account is in the page already (View.tsx); the readings kept on
 * this device (lib/saved-readings) are added here. */
import { changeSaved, readSaved, savedList, SAVED_READINGS_KEY } from "@/lib/saved-readings";
import { coverUrl } from "@/lib/video";
import { closeTanwin } from "@/sky/arabic";
import { b_bersama } from "@/sky/engine/b_bersama";
import { grafik } from "@/sky/engine/grafik";
import { themeObject, themePicture } from "@/sky/themes";

import { lembaran } from "../kitab/turning";
import { satin, SATIN } from "./satin";

const NS = "http://www.w3.org/2000/svg";
const SHEET = "M5.5 3.5h9l4 4v13h-13ZM14.5 3.5v4h4M8.5 11.5h7M8.5 14.5h7M8.5 17.5h4.5";
const PAPER = "M3.5 5h14v13.5a1.8 1.8 0 0 0 3.6 0V9h-3.6M3.5 5v13.3c0 1.2.9 2.1 2 2.1h13.7M6.7 8.7h7.6M6.7 12.3h7.6M6.7 15.9h4.6";
const LENGTHS = [0, 15, 4, 22, 9, 18, 2, 13, 25];
/** As wide as "Kembalikan" with air on both sides; the gold threads wave up to 11 px in. */
const RELEASED = 118;

export function start(W) {
  b_bersama(W);
  grafik(W);
  const S = W.Situs,
    B = W.B,
    G = W.Grafik,
    { $, $$, TENANG } = S,
    D = document,
    { words: K, only, partly, opened, signedIn } = W.data,
    akar = $("#awal"),
    buku = $("#buku"),
    lembar = $("#lembar"),
    gt = $("#gantung"),
    ul = $("ul", gt),
    hampa = $("#hampa"),
    kabar = $("#kabar"),
    maju = $("#maju"),
    mundur = $("#mundur"),
    L = lembaran(W, { awal: akar, buku, lembar }),
    hp = () => S.W < 760,
    isi = (pola, v) => pola.replace(/\{\w+\}/, () => v);
  const el = (tag, name, text) => {
    const e = D.createElement(tag);
    if (name) e.className = name;
    if (text != null) e.textContent = text;
    return e;
  };
  const gambar = (kelas, d) => {
    const s = D.createElementNS(NS, "svg"),
      p = D.createElementNS(NS, "path");
    s.setAttribute("viewBox", kelas === "koran" ? "0 0 24 24" : "0 0 32 32");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("class", kelas);
    p.setAttribute("d", d);
    s.append(p);
    return s;
  };

  /* ---------- the readings of this device, as openings of the same book ---------- */
  const bahasa = D.documentElement.lang || "id",
    hari = (w) => new Date(w).toLocaleDateString(bahasa, { day: "numeric", month: "long", year: "numeric" });
  function bacaan(r) {
    const a = el("article", "terbuka"),
      ka = el("div", "hal kanan"),
      ki = el("div", "hal kiri"),
      kulit = el("div", "isi arab"),
      kata = el("div", "isi artinya pos bc"),
      sampul = el("div", "sampul"),
      g = el("img"),
      judul = el("h2", "ruj", r.name),
      arti = el("div", "arti"),
      baca = el("a", "tombol", K.read),
      kaki = el("div", "kakihal"),
      bagian = r.payload.section || K.reading,
      tema = /^(?:[dm]|briefings)\/\d{4}-\d\d-\d\d-([a-z0-9-]+)/.exec(r.ref),
      video = /^media\/video\/([\w-]+)$/.exec(r.ref),
      alamat = `/${bahasa}/${r.ref}`;
    a.id = "b-" + r.ref.replace(/\W+/g, "-");
    judul.id = a.id + "-n";
    judul.tabIndex = -1;
    a.setAttribute("aria-labelledby", judul.id);
    Object.assign(a.dataset, { jenis: "bacaan", merek: "lembar", nama: r.name, pita: bagian, judul: r.name, alamat });
    g.alt = "";
    g.decoding = "async";
    if (tema) {
      g.dataset.benda = themeObject(tema[1]);
      g.src = themePicture(tema[1], "siang", false);
    } else if (video) {
      g.className = "sampul-video";
      g.src = coverUrl({ youtubeId: video[1], shape: "vertical" }, "small");
    } else g.src = "/langit/lentera-kuning.webp";
    sampul.append(g, el("b", "", bagian));
    if (r.payload.theme) sampul.append(el("span", "", r.payload.theme));
    kulit.append(sampul);
    ka.append(kulit);
    if (r.payload.text) arti.append(el("p", "", r.payload.text));
    baca.href = alamat;
    arti.append(baca);
    const tombol = (jenis, kata2, d) => {
      const b = el("button"),
        s = el("span", "", kata2);
      b.type = "button";
      b.append(gambar("t", d), s);
      kaki.append(b);
      return [b, s];
    };
    const [c, cs] = tombol("salin", K.copy, "M11 9V6a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3M6 12a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z");
    c.dataset.salin = "";
    cs.dataset.tersalin = K.copied;
    cs.dataset.gagal = K.notCopied;
    tombol("bagi", K.share, "M19.5 7.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4.5 16a4 4 0 1 0 8 0a4 4 0 1 0-8 0M19.5 24.5a4 4 0 1 0 8 0a4 4 0 1 0-8 0M12 14l8-4.5M12 18l8 4.5")[0].dataset.bagi = "";
    const [l] = tombol("lepas", K.release, "M10 4h12v17l-6-5-6 5ZM16 21v7m0 0-3.5-3.5M16 28l3.5-3.5");
    l.setAttribute("aria-label", isi(K.releaseName, r.name));
    l.dataset.lepas = "";
    const t = el("time", "no", hari(r.when));
    kaki.append(t);
    kata.append(judul, arti, kaki);
    ki.append(kata);
    a.append(ka, ki);
    return a;
  }

  /* ---------- everything there is, the newest first ---------- */
  const dariHalaman = $$("article[data-jenis]", buku).map((a) => ({
    a,
    k: a.dataset.jenis,
    waktu: Date.parse($("time", a).dateTime),
  }));
  let A = [],
    H = [],
    di = -1,
    jenis = only || "semua";
  const nama = (x) => closeTanwin(x.a.dataset.nama);
  function kumpul() {
    const lama = new Map(A.filter((x) => x.ref).map((x) => [x.ref, x])),
      baru = opened
        ? []
        : savedList(readSaved()).map((r) => {
            const ada = lama.get(r.ref);
            if (ada) return Object.assign(ada, { bacaan: r, lepas: false });
            const a = bacaan(r);
            lembar.before(a);
            if (W.Ruang.gambar) W.Ruang.gambar(a);
            return { a, k: "bacaan", waktu: r.when, ref: r.ref, bacaan: r };
          });
    /* what was let go here keeps its pale ribbon; what is gone in another tab goes */
    lama.forEach((x, ref) => {
      if (baru.some((b) => b.ref === ref)) return;
      if (x.lepas) baru.push(x);
      else {
        x.a.remove();
        x.li?.remove();
      }
    });
    A = [...dariHalaman, ...baru].sort((a, b) => b.waktu - a.waktu);
    A.forEach((x, i) => (x.i = i));
  }

  /* ---------- a ribbon ---------- */
  const lebar = (x) => (x.lepas ? RELEASED : parseFloat(getComputedStyle(akar).getPropertyValue("--T")) || 104);
  function helai(x) {
    const T = lebar(x),
      P = Math.round((ul.clientHeight || 236) - 60 + LENGTHS[x.i % 9]) - (x.lepas ? 40 : 0),
      b = x.pt || (x.pt = el("button")),
      d = x.a.dataset,
      nm = el("span", "nm");
    /* long words may break after a hyphen, nowhere else */
    const kata = (t) => {
      const s = el("span");
      t.split(" ").forEach((w, i) => {
        if (i) s.append(" ");
        (w.length > 8 ? w.split(/(?<=-)/) : [w]).forEach((p) => s.append(el("i", "", p), D.createElement("wbr")));
      });
      return s;
    };
    b.type = "button";
    b.className = "pt" + (x.lepas ? " lepas" : "");
    b.style.setProperty("--L", P + "px");
    b.style.setProperty("--T", T + "px");
    x.li.style.width = T + "px";
    b.innerHTML = satin(P, T, SATIN[x.k]);
    if (x.lepas) nm.textContent = K.putBack;
    else if (x.k === "kitab") {
      const m = /^(.*?)[: ]+(\d+[a-z]?)$/.exec(d.pita);
      nm.append(kata(m ? m[1] : d.pita));
      if (m) nm.append(el("b", "", m[2]));
    } else {
      const merek = $(".merek-youtube", x.a);
      nm.append(d.merek === "youtube" && merek ? merek.cloneNode(true) : gambar("koran", d.merek === "lembar" ? SHEET : PAPER), kata(d.pita));
      $(".merek-youtube", nm)?.setAttribute("class", "merek");
    }
    b.append(nm);
    b.setAttribute(
      "aria-label",
      x.lepas ? isi(K.putBackName, nama(x)) : [closeTanwin(d.pita), x.k !== "kitab" && d.judul].filter(Boolean).join(": "),
    );
    x.lepas ? b.removeAttribute("aria-pressed") : b.setAttribute("aria-pressed", H[di] === x);
    return b;
  }

  /* ---------- letters and height: a passage as in Pustaka Kitab, a post and a reading in their own sizes ---------- */
  function ukur(x) {
    if (x.k === "kitab") return L.ukur(x.a);
    const k = $(".isi.arab", x.a),
      r = $(".isi.artinya", x.a),
      p = $(".arti", r),
      lebih = (e) => e.scrollHeight - e.clientHeight;
    akar.style.removeProperty("--perlu");
    if (hp()) {
      k.style.setProperty("--f", 21);
      r.style.setProperty("--f", 20);
      return;
    }
    const pas = (e, besar, kecil, cukup) => {
      let f = besar;
      do e.style.setProperty("--f", f);
      while (!cukup() && (f -= 1) >= kecil);
    };
    pas(k, 29, 19, () => lebih(k) <= 1);
    pas(r, 30, 17, () => lebih(p) <= 1);
    const kurang = Math.max(lebih(k), lebih(p));
    if (kurang > 1) akar.style.setProperty("--perlu", buku.offsetHeight + Math.ceil(kurang) + 6 + "px");
  }

  /* ---------- opening ---------- */
  const kosongkan = el("article", "terbuka");
  {
    const ka = el("div", "hal kanan"),
      ki = el("div", "hal kiri"),
      w = el("div", "isi artinya"),
      t = el("div", "arti");
    ka.append(el("div", "isi arab"));
    t.append(el("p", "", K.allReleased));
    w.append(t);
    ki.append(w);
    kosongkan.append(ka, ki);
    kosongkan.hidden = true;
    lembar.before(kosongkan);
  }
  const ada = (i, a) => {
    while (H[i] && H[i].lepas) i += a;
    return H[i] ? i : -1;
  };
  function panah() {
    mundur.disabled = di < 0 || ada(di - 1, -1) < 0;
    maju.disabled = di < 0 || ada(di + 1, 1) < 0;
  }
  const yangTampak = () => $$("article.terbuka", buku).find((a) => !a.hidden);
  /* the leaf falls towards the ribbon that was tapped: from the right when it hangs further to the right */
  function lembarKe(a, x, keKanan, diam) {
    const lama = yangTampak();
    L.selesai();
    if (diam || !lama || lama === a) {
      $$("article.terbuka", buku).forEach((b) => (b.hidden = b !== a));
      if (x) ukur(x);
      return;
    }
    L.balik(lama, a, keKanan === hp() ? 1 : -1, x ? () => ukur(x) : () => akar.style.removeProperty("--perlu"));
  }
  function buka(i, diam) {
    if (i < 0 || !H[i] || (i === di && !diam)) return;
    const lama = di,
      fokus = D.activeElement;
    di = i;
    H.forEach((x, j) => (x.lepas ? x.pt.removeAttribute("aria-pressed") : x.pt.setAttribute("aria-pressed", j === i)));
    lembarKe(H[i].a, H[i], i > lama, diam);
    if (!diam) kabar.textContent = nama(H[i]);
    panah();
    if (fokus === maju && maju.disabled) mundur.focus();
    if (fokus === mundur && mundur.disabled) maju.focus();
    keTengah(diam);
    S.minta(1);
  }
  /* the ribbon of the open page comes to the middle, as far as there are others beside it; with the one just let go
     next to it, the two together */
  function keTengah(diam, dekat = H[di]) {
    const dua = [H[di].li, dekat.li],
      kiri = Math.min(...dua.map((li) => li.offsetLeft)),
      kanan = Math.max(...dua.map((li) => li.offsetLeft + li.offsetWidth));
    gt.scrollTo({ left: (kiri + kanan - gt.clientWidth) / 2, behavior: diam || TENANG ? "auto" : "smooth" });
  }

  /* ---------- letting go and putting back ---------- */
  function lepas(x) {
    if (x.lepas) return;
    x.lepas = true;
    kabar.textContent = isi(K.released, nama(x));
    hitung();
    const i = H.indexOf(x),
      ganti = () => {
        helai(x);
        x.pt.focus({ preventScroll: true });
        if (di >= 0 && Math.abs(H.indexOf(x) - di) < 2) keTengah(false, x);
      },
      j = ada(i + 1, 1) >= 0 ? ada(i + 1, 1) : ada(i - 1, -1);
    /* the others make room while it falls */
    x.li.style.width = lebar(x) + "px";
    if (TENANG || !x.li.animate) ganti();
    else
      x.li.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(70%) rotate(7deg)", opacity: 0 }], {
        duration: 300,
        easing: "cubic-bezier(.5,0,.8,.6)",
      }).onfinish = () => {
        ganti();
        x.li.animate([{ transform: "translateY(-60%)" }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.2,.85,.25,1)" });
      };
    if (j >= 0) buka(j);
    else {
      di = -1;
      lembarKe(kosongkan, null, true);
      panah();
    }
    daftar();
  }
  function kembali(x, gagal) {
    if (!x.lepas) return;
    x.lepas = false;
    hitung();
    helai(x);
    const i = H.indexOf(x);
    if (di === i) di = -1;
    buka(i);
    x.pt.focus({ preventScroll: true });
    kabar.textContent = gagal ? K.failed : isi(K.savedAgain, nama(x));
    daftar();
  }
  const borang = (x) => $(".kakihal form", x.a);
  function minta(x) {
    if (x.ref) {
      const simpan = !!x.lepas;
      x.sendiri = true;
      const ok = changeSaved(x.ref, simpan ? x.bacaan : null);
      x.sendiri = false;
      if (ok) simpan ? kembali(x) : lepas(x);
      else kabar.textContent = K.failed;
    } else borang(x).requestSubmit();
  }
  /* the ribbon moves at once; if the server says no, it comes back */
  W.on(buku, "submit", (e) => {
    const x = A.find((y) => y.a.contains(e.target));
    if (x) x.lepas ? kembali(x) : lepas(x);
  });
  W.on(buku, "simpanan", (e) => {
    const x = A.find((y) => y.a.contains(e.target));
    if (!x || !e.detail.failed || !x.lepas === e.detail.saved) return;
    if (e.detail.saved) kembali(x, true);
    else {
      lepas(x);
      kabar.textContent = K.failed;
    }
  });

  /* ---------- all, kitab, posts, readings ---------- */
  const jenisnya = ["semua", "kitab", "post", "bacaan"],
    banyak = (k) => A.filter((x) => !x.lepas && (k === "semua" || x.k === k)).length;
  /* with more in the account than was sent, its own numbers count */
  const jumlah = (k) =>
    !partly
      ? banyak(k)
      : k === "bacaan"
        ? banyak(k)
        : k === "semua"
          ? K.counts.kitab + K.counts.post + banyak("bacaan")
          : K.counts[k];
  const tempat = $("#saklar");
  let ada2 = [];
  function saklar() {
    const mau = jenisnya.filter((k) => k === "semua" || k === jenis || A.some((x) => x.k === k) || (k !== "bacaan" && K.counts[k] > 0));
    if (mau.join() === ada2.join()) return hitung();
    ada2 = mau;
    tempat.replaceChildren();
    tempat.hidden = opened || mau.length < 3;
    if (tempat.hidden) return;
    G.saklar(
      tempat,
      mau.map((k) => [k, isi(K.kinds[k], jumlah(k))]),
      (k) => {
        const u = new URL(location.href);
        k === "semua" ? u.searchParams.delete("kind") : u.searchParams.set("kind", k);
        /* not everything is here: the server has to look */
        if (partly) return location.assign(u);
        jenis = k;
        history.replaceState(history.state, "", u);
        saring();
      },
      { nama: K.shown, kini: jenis },
    );
  }
  const hitung = () =>
    $$("label", tempat).forEach((l, i) => {
      l.firstChild.data = isi(K.kinds[ada2[i]], jumlah(ada2[i]));
    });

  /* more than hang from the book: all of them below it, to run through */
  const semuanya = $("#semuanya");
  function daftar() {
    const penuh = H.reduce((n, x) => n + lebar(x) + 10, 30) > gt.clientWidth;
    gt.classList.toggle("lebih", penuh);
    semuanya.hidden = !(penuh && H.length > 9);
    if (semuanya.hidden) return;
    $("#daftar").replaceChildren(
      ...H.filter((x) => !x.lepas).map((x) => {
        const li = el("li", x.k),
          b = el("button"),
          arti = $(".arti p:not(.tanpa)", x.a),
          asal = x.k === "kitab" ? arti || $(".ar", x.a) : null,
          s = el("span", "", x.k === "kitab" ? asal.textContent.slice(0, 200) : x.a.dataset.judul);
        b.type = "button";
        if (asal && asal !== arti) {
          s.lang = "ar";
          s.dir = "rtl";
        }
        b.append(el("b", "", x.a.dataset.pita), s);
        b.onclick = () => {
          scrollTo({ top: 0, behavior: "auto" });
          buka(H.indexOf(x));
          x.pt.focus({ preventScroll: true });
        };
        li.append(b);
        return li;
      }),
    );
  }

  function saring() {
    H.forEach((x) => x.li.remove());
    H = A.filter((x) => (jenis === "semua" || x.k === jenis) && !x.lepas);
    const kosong = !H.length;
    saklar();
    buku.hidden = kosong;
    gt.hidden = kosong || opened;
    hampa.hidden = !kosong;
    /* no open book: the words stand in the sky itself, so it is deeper */
    W.Ruang.pasang({ rapat: kosong ? [3, 2.6] : [1.7, 2], bulanRendah: true });
    if (kosong) {
      semuanya.hidden = true;
      di = -1;
      if (signedIn || jenis === "bacaan") {
        const [k, t, u] = K.empty[jenis === "semua" ? "all" : jenis],
          a = $("#h-tombol");
        $("#h-kata").textContent = k;
        a.textContent = t;
        a.href = u;
      }
      S.ukur();
      return;
    }
    H.forEach((x, i) => {
      x.li = x.li || el("li");
      x.li.style.setProperty("--i", i % 9);
      ul.append(x.li);
      x.li.append(helai(x));
      x.pt.onclick = () => (x.lepas ? minta(x) : buka(H.indexOf(x)));
    });
    maju.hidden = mundur.hidden = H.length < 2;
    di = -1;
    buka(0, true);
    daftar();
    S.ukur();
  }

  /* ---------- copy, share, read the whole of it ---------- */
  const teks = (x) => {
    if (x.k === "kitab") return L.teks(x.a);
    const d = x.a.dataset,
      awalnya = x.k === "bacaan" ? x.bacaan.payload.text : "";
    return [d.judul, awalnya].filter(Boolean).join("\n\n");
  };
  W.on(buku, "click", (e) => {
    const b = e.target.closest("[data-salin],[data-bagi],[data-utuh],[data-lepas]"),
      x = b && A.find((y) => y.a.contains(b));
    if (!x) return;
    const u = x.a.dataset.alamat ? new URL(x.a.dataset.alamat, location.origin).href : "";
    if ("salin" in b.dataset) B.salin([teks(x), x.k !== "kitab" && u].filter(Boolean).join("\n\n"), $("span", b));
    if ("bagi" in b.dataset) B.bagi({ title: nama(x), text: teks(x), ...(u ? { url: u } : {}) }, $("span", b));
    if ("utuh" in b.dataset) {
      x.a.classList.add("utuh");
      ukur(x);
      b.hidden = true;
      S.ukur();
      $(".ruj", x.a).focus({ preventScroll: true });
    }
    if ("lepas" in b.dataset) minta(x);
  });

  /* ---------- arrows, keyboard, swipe ---------- */
  const geser = (a) => {
    const i = ada(di + a, a);
    if (i >= 0) buka(i);
    return i;
  };
  mundur.onclick = () => geser(-1);
  maju.onclick = () => geser(1);
  W.on(window, "keydown", (e) => {
    const a = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!a || buku.hidden || di < 0 || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    e.preventDefault();
    const pita = e.target.closest?.(".pt"),
      i = geser(a);
    if (pita && i >= 0) H[i].pt.focus({ preventScroll: true });
  });
  let sx = null;
  W.on(buku, "pointerdown", (e) => {
    sx = e.pointerType === "mouse" ? null : [e.clientX, e.clientY];
  });
  W.on(buku, "pointerup", (e) => {
    if (!sx) return;
    const dx = e.clientX - sx[0],
      dy = e.clientY - sx[1];
    sx = null;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy)) geser(dx < 0 ? 1 : -1);
  });
  W.on(buku, "pointercancel", () => (sx = null));

  /* ---------- begin; and again when something is saved in another tab ---------- */
  buku.classList.add("jalan");
  $$("[data-salin],[data-bagi]", buku).forEach((b) => (b.hidden = false));
  const lagi = () => {
    const kini = H[di];
    kumpul();
    saring();
    const i = kini ? H.indexOf(kini) : -1;
    if (i > 0) buka(i, true);
  };
  W.on(window, "storage", (e) => {
    if ((e.key === SAVED_READINGS_KEY || e.key === null) && !A.some((x) => x.sendiri)) lagi();
  });
  W.on(window, "pageshow", (e) => e.persisted && lagi());
  /* only what is on this device: say so only when there is something */
  kumpul();
  if (!signedIn && !A.length) $("#milik").hidden = true;
  saring();
  W.Ruang.tinta([...$$(".ket"), $("#h-kata")]);
  let ukuran = S.W + ":" + ul.clientHeight;
  S.saatUkur(() => {
    const u = S.W + ":" + ul.clientHeight;
    if (u === ukuran || !ul.clientHeight) return;
    ukuran = u;
    if (di < 0) return;
    H.forEach(helai);
    ukur(H[di]);
    daftar();
  });
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(() => di >= 0 && !L.berbalik() && ukur(H[di]));
}
