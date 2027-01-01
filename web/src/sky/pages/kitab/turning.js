/* The book of passages (Opening.tsx, styles/buku.css, styles/petikan.css): the letters fit their page, the leaf turns, and what
 * is copied is the text of the database. Used by Kitab and by Yang Anda simpan.
 *
 *   const buku = lembaran(W, { awal, buku, lembar });
 *   buku.ukur(article)                 letters and height for this opening; all of them at once: `buku.semua = true` first
 *   buku.balik(before, after, 1 | -1)  1: the leaf goes from left to right, -1: from right to left; on a phone, with one page
 *                                      only, 1 lifts the old page off and -1 lays the new one on. The next page is always
 *                                      to the right, as in every book of this website.
 *                                      a fourth argument measures the new opening instead of `ukur`
 *   buku.keAtas()                      whoever is far down in a long passage comes back to the top of the book (`balik` does it too)
 *   buku.teks(article)                 Arabic, meaning and citation as plain text
 */
import { closeTanwin } from "@/sky/arabic";
import { copyText } from "@/sky/reading/copy-text";

export function lembaran(W, { awal, buku, lembar }) {
  const S = W.Situs,
    { $, TENANG } = S,
    D = document,
    hp = () => S.W < 760;
  const el = (tag, name) => {
    const e = D.createElement(tag);
    if (name) e.className = name;
    return e;
  };

  /* ---------- the letters shrink until the passage fits its page, but never too small: then the book grows, up to a
     point; what is longer still runs on below the edge until somebody wants it whole ---------- */
  const pas = (atur, besar, kecil, cukup) => {
    atur(besar);
    if (cukup()) return true;
    let a = kecil,
      b = besar;
    for (let i = 0; i < 7; i++) {
      const m = (a + b) / 2;
      atur(m);
      cukup() ? (a = m) : (b = m);
    }
    atur(Math.floor(a * 2) / 2);
    return cukup();
  };
  function ukur(a) {
    const k = $(".isi.arab", a),
      r = $(".isi.artinya", a),
      ar = $(".ar", k),
      p = $(".arti", r),
      utuh = a.classList.contains("utuh"),
      tombol = $("[data-utuh]", a),
      F = (ka, ar_) => {
        k.style.setProperty("--f", ka);
        r.style.setProperty("--f", ar_);
      },
      n = ar.textContent.length;
    awal.style.removeProperty("--perlu");
    a.classList.remove("potong", "tinggi");
    [k, r].forEach((e) => {
      e.classList.remove("muat-a", "muat-t");
      ["--f", "--ma", "--mt"].forEach((v) => e.style.removeProperty(v));
    });
    const potong = (ya) => {
      a.classList.toggle("potong", ya);
      if (tombol) tombol.hidden = !ya;
    };
    potong(false);
    if (L.semua) {
      potong(!utuh && a.offsetHeight > Math.max(700, S.H * 1.05));
      if (a.classList.contains("potong")) muat(k, r, ar, p);
      else a.classList.toggle("tinggi", a.offsetHeight > S.H * 0.9);
      return;
    }
    if (hp()) {
      const dasar = parseFloat(getComputedStyle(buku).minHeight) || 0;
      if (
        pas(
          (v) => F(v, Math.min(19, 11.2 + v * 0.22)),
          n < 60 ? 44 : n > 420 ? 27 : 33,
          n > 420 ? 21 : 23,
          () => buku.offsetHeight <= dasar + 1,
        )
      )
        return;
      const batas = Math.max(dasar, S.H * 1.05);
      if (utuh || buku.offsetHeight <= batas * 1.2) return;
      /* both have to be seen: the shorter one whole, the longer one gets the rest */
      const ha = ar.offsetHeight,
        ht = p.offsetHeight,
        ruang = batas - (buku.offsetHeight - ha - ht);
      potong(true);
      k.style.setProperty("--ma", Math.max(ruang / 2, ruang - ht) + "px");
      r.style.setProperty("--mt", Math.max(ruang / 2, ruang - ha) + "px");
      if (ha <= Math.max(ruang / 2, ruang - ht)) k.classList.add("muat-a");
      if (ht <= Math.max(ruang / 2, ruang - ha)) r.classList.add("muat-t");
      return;
    }
    const lebih = () => Math.max(k.scrollHeight - k.clientHeight, p.scrollHeight - p.clientHeight);
    pas(
      (v) => k.style.setProperty("--f", v),
      n < 60 ? 62 : n > 420 ? 32 : 44,
      24,
      () => k.scrollHeight <= k.clientHeight + 1,
    );
    pas(
      (v) => r.style.setProperty("--f", v),
      25,
      17,
      () => p.scrollHeight <= p.clientHeight + 1,
    );
    if (lebih() <= 1) return;
    const H0 = buku.offsetHeight,
      batas = Math.max(H0, Math.min(S.H * 0.84, 780));
    let perlu = H0 + Math.ceil(lebih()) + 6;
    if (!utuh && perlu > batas) {
      F(25, 18);
      potong(true);
      awal.style.setProperty("--perlu", batas + "px");
      muat(k, r, ar, p);
      return;
    }
    if (utuh) {
      F(27, 19);
      perlu = H0 + Math.ceil(lebih()) + 6;
    }
    a.classList.toggle("tinggi", perlu > S.H * 0.9);
    awal.style.setProperty("--perlu", perlu + "px");
  }
  /* which of the two pages has all of its text on it: that one doesn't fade */
  function muat(k, r, ar, p) {
    if (ar.scrollHeight <= ar.clientHeight + 1) k.classList.add("muat-a");
    if (p.scrollHeight <= p.clientHeight + 1) r.classList.add("muat-t");
  }

  /* ---------- turning ---------- */
  let gerak = null;
  const sisi = (a, k) => $(".hal." + k, a),
    salin = (dari) => {
      const isi = [...dari.childNodes].map((n) => n.cloneNode(true));
      isi.forEach(
        (n) => n.querySelectorAll && [n, ...n.querySelectorAll("[id]")].forEach((e) => e.removeAttribute("id")),
      );
      return isi;
    };
  /* the next opening begins at its beginning, also when the arrow was tapped halfway down a long passage */
  function keAtas() {
    const y = S.posisi(buku).y - 84;
    if (S.y > y + 80) W.B.gulir(y);
  }
  /* on a phone the two arrows wait below the book; as long as that is out of sight they stand over its words (buku.css) */
  const melayang = () =>
    buku.classList.toggle("melayang", hp() && !L.semua && buku.getBoundingClientRect().bottom > innerHeight - 130);

  function balik(lama, baru, arah, siap = () => ukur(baru)) {
    keAtas();
    if (gerak) gerak();
    lama.hidden = true;
    baru.hidden = false;
    siap();
    if (TENANG || D.hidden) return;
    const [muka, pg] = lembar.children;
    let tahan = null,
      A;
    lembar.hidden = false;
    if (hp()) {
      lembar.className = "lembar dari-kiri";
      muka.className = "muka satu";
      const dari = arah > 0 ? lama : baru;
      muka.replaceChildren(
        ...["kanan", "kiri"].map((k) => {
          const c = el("div", "hal " + k);
          c.append(...salin(sisi(dari, k)));
          return c;
        }),
      );
      const buka = [
        { transform: "rotateY(0)", opacity: 1 },
        { opacity: 1, offset: 0.75 },
        { transform: "rotateY(96deg)", opacity: 0 },
      ];
      const tutup = [
        { transform: "rotateY(96deg)", opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: "rotateY(0)", opacity: 1 },
      ];
      A = lembar.animate(arah > 0 ? buka : tutup, { duration: 480, easing: "cubic-bezier(.45,.05,.35,1)" });
    } else {
      const m = arah > 0;
      lembar.className = "lembar " + (m ? "dari-kiri" : "dari-kanan");
      muka.className = m ? "muka sisi-kiri" : "muka sisi-kanan";
      pg.className = m ? "punggungnya sisi-kanan" : "punggungnya sisi-kiri";
      muka.replaceChildren(...salin(sisi(lama, m ? "kiri" : "kanan")));
      pg.replaceChildren(...salin(sisi(baru, m ? "kanan" : "kiri")));
      /* the side the leaf has not reached yet stays the old page until it gets there */
      tahan = el("div", "tahan " + (m ? "sisi-kanan" : "sisi-kiri"));
      tahan.setAttribute("aria-hidden", "true");
      tahan.append(...salin(sisi(lama, m ? "kanan" : "kiri")));
      lembar.before(tahan);
      A = lembar.animate([{ transform: "rotateY(0)" }, { transform: `rotateY(${m ? 180 : -180}deg)` }], {
        duration: 760,
        easing: "cubic-bezier(.45,.05,.3,1)",
      });
      muka.animate([{ "--gelap": 0 }, { "--gelap": 0.3 }], 380);
    }
    const habis = () => {
      gerak = null;
      A.onfinish = null;
      A.cancel();
      lembar.hidden = true;
      tahan && tahan.remove();
    };
    A.onfinish = habis;
    gerak = habis;
  }

  /* ---------- copy ---------- */
  const nama = (a) => $(".ruj", a).textContent.trim();
  const teks = (a) => {
    const isi = $(".arti", a).cloneNode(true);
    isi.querySelectorAll("table").forEach((t) =>
      t.replaceWith(
        ...[...t.rows].map((r) => {
          const p = el("p");
          p.textContent = [...r.cells].map((c) => c.textContent.trim()).join(" · ");
          return p;
        }),
      ),
    );
    isi.querySelectorAll(".tanpa").forEach((t) => t.remove()); // our own words, not the kitab's
    return [closeTanwin($(".isi.arab .ar", a).textContent).trim(), copyText(isi), "— " + closeTanwin(nama(a))]
      .filter(Boolean)
      .join("\n\n");
  };

  const L = {
    /** All openings stand one below the other. */
    semua: false,
    ukur,
    balik,
    keAtas,
    nama,
    teks,
    /** Ends a leaf that is still turning. */
    selesai: () => gerak && gerak(),
    berbalik: () => !!gerak,
  };
  W.on(window, "scroll", melayang, { passive: true });
  S.saatUkur(melayang);
  return L;
}
