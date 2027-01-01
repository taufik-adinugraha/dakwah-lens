/**
 * One scroll, one whole part, on every page that is made of parts (the homepage has its own rules, pages/home/script.js).
 * Between two parts nobody comes to rest. A part that fits stands in the middle of what the bars leave free; a part that is
 * higher is read as always, and only its end leads on to the next. On a touch screen the browser does it (scroll-snap), with
 * a wheel or the keys per_layar.js. Long readings (a khutbah, a page of du'a) scroll like any text.
 */
import { perLayar } from "./per_layar";

const SELA = ".celah, .jeda";

export function layar(W) {
  const S = W.Situs,
    { $ } = S,
    html = document.documentElement,
    main = $("main");
  if (!main || $(".lanjutan", main) || $(":scope > .kepala-baca", main)) return;
  const jari = matchMedia("(pointer: coarse)");
  let bagian = []; // where the page may rest: anywhere between `dari` and `sampai`
  const ada = (e) => e.offsetHeight > 0 && !/absolute|fixed/.test(getComputedStyle(e).position);
  const diubah = new Set();
  const lepas = () => {
    diubah.forEach((e) => {
      e.style.height = e.style.marginTop = "";
      e.removeAttribute("data-henti");
    });
    diubah.clear();
  };

  /** The parts of the page, each with the empty sky before it. */
  function kumpul() {
    const isi = [];
    let sela = [],
      baru = true;
    for (const e of ($(":scope > .ruang-tema", main) ?? main).children) {
      if (!ada(e)) continue;
      if (e.matches(SELA)) {
        sela.push(e);
        baru = true;
      } else if (baru || e.matches("section, .bacaan") || e.offsetHeight > S.H * 0.3) {
        isi.push({ e: [e], sela });
        sela = [];
        baru = false;
      } else isi.at(-1).e.push(e); // a line under a part belongs to it
    }
    isi.ekor = sela[0]; // the sky under the last part
    return isi;
  }

  /**
   * The reader's place stays where it is while the page is measured. A browser that keeps the place by itself also counts the
   * margins that are away for that moment: an answer in an exercise then threw the page hundreds of pixels up. So it looks
   * away until the next frame, and the part in the middle of the screen is put back where it was.
   */
  let pertama = true;
  function pegang() {
    if (pertama) {
      pertama = false;
      return () => {};
    }
    const kaki = $(".kaki-lapang"),
      e = [...kumpul().flatMap((b) => b.e), ...(kaki ? [kaki] : [])].findLast(
        (e) => e.getBoundingClientRect().top <= S.H / 2,
      ),
      y = e?.getBoundingClientRect().top;
    html.style.overflowAnchor = "none";
    return () => {
      const geser = e && scrollY > 0 ? e.getBoundingClientRect().top - y : 0;
      if (Math.abs(geser) >= 1) scrollBy({ top: geser, behavior: "instant" });
      W.requestAnimationFrame(() => (html.style.overflowAnchor = ""));
    };
  }

  S.saatUkur(() => {
    const kembali = pegang();
    hitung();
    kembali();
  });
  function hitung() {
    /* not while it is measured: with its stops gone for a moment the page would run to the foot */
    html.classList.remove("berlayar");
    lepas();
    const isi = kumpul(),
      aktif = isi.length > 1;
    bagian = [];
    if (!aktif) return;
    const hp = S.W < 760,
      atas = hp ? 64 : 78, // what the bars cover
      bawah = hp ? 76 : 0,
      bebas = S.H - atas - bawah,
      y = (e) => S.posisi(e).y,
      /* asked of the foot itself: to S.posisi it answers with the horizon of its road (kaki_jalan.js) */
      yKaki = (e) => e.getBoundingClientRect().top + scrollY,
      ujung = ({ e }) => y(e.at(-1)) + e.at(-1).offsetHeight,
      muat = (h) => h <= S.H * 1.05;
    html.style.setProperty("--bar-atas", atas + "px");
    html.style.setProperty("--bar-bawah", bawah + "px");
    const T = isi.map((b) => ujung(b) - y(b.e[0]));
    /* as much sky between two parts that the neighbours are out of sight, also while the bars are away (going down) */
    const sisa = (h, bar) => (muat(h) ? Math.max(0, bar + (bebas - h) / 2) : bar) + 14;
    isi.forEach((b, i) => {
      if (!i) return;
      const perlu = Math.max(sisa(T[i - 1], bawah), sisa(T[i], atas)),
        kurang = Math.round(perlu - (y(b.e[0]) - ujung(isi[i - 1]))),
        e = b.sela[0] ?? b.e[0];
      if (kurang <= 0) return;
      if (b.sela[0]) e.style.height = e.offsetHeight + kurang + "px";
      else e.style.marginTop = (parseFloat(getComputedStyle(e).marginTop) || 0) + kurang + "px";
      diubah.add(e);
    });
    const kaki = $(".kaki-lapang");
    if (kaki) {
      /* also at the very end of the page, where a low foot leaves room above it */
      const perlu = Math.max(sisa(T.at(-1), bawah), S.H - kaki.offsetHeight + 14),
        kurang = Math.round(perlu - (yKaki(kaki) - ujung(isi.at(-1)))),
        e = isi.ekor;
      if (kurang > 0) {
        if (e) e.style.height = e.offsetHeight + kurang + "px";
        else kaki.style.marginTop = (parseFloat(getComputedStyle(kaki).marginTop) || 0) + kurang + "px";
        diubah.add(e ?? kaki);
      }
    }
    const batas = html.scrollHeight - S.H,
      jepit = (v) => Math.round(Math.min(batas, Math.max(0, v))),
      satu = (v) => ({ dari: jepit(v), sampai: jepit(v) });
    bagian = isi.map((b, i) => {
      const y0 = y(b.e[0]),
        h = T[i],
        besar = b.e.reduce((m, e) => (e.offsetHeight > m.offsetHeight ? e : m)),
        akhir = b.e.at(-1);
      diubah.add(besar);
      besar.dataset.henti = !muat(h) ? "awal" : i ? "tengah" : "mula";
      if (!muat(h) && akhir !== besar) {
        diubah.add(akhir);
        akhir.dataset.henti = "akhir";
      }
      if (muat(h) && !i) return satu(0);
      if (h <= bebas) return satu(y0 - atas - (bebas - h) / 2);
      if (muat(h)) return satu(y0 + (h - S.H) / 2);
      return { dari: jepit(i ? y0 - atas : y0), sampai: jepit(y0 + h - S.H + bawah) };
    });
    if (kaki) bagian.push({ dari: jepit(yKaki(kaki)), sampai: batas });
    html.classList.toggle("berlayar", jari.matches);
  }
  W.atEnd(() => {
    lepas();
    html.style.overflowAnchor = "";
  });

  perLayar(W, {
    aktif: () => bagian.length > 1 && !jari.matches,
    tujuan: (a, kini, d) => {
      const di = bagian.find((b) => kini >= b.dari - 2 && kini <= b.sampai + 2);
      if (di) {
        const sisa = a > 0 ? di.sampai - kini : kini - di.dari;
        if (sisa > 2) return sisa > Math.max(d, 160) ? undefined : a > 0 ? di.sampai : di.dari;
      }
      const ke = a > 0 ? bagian.find((b) => b.dari > kini + 2) : bagian.findLast((b) => b.sampai < kini - 2);
      return ke ? (a > 0 ? ke.dari : ke.sampai) : null;
    },
  });
}
