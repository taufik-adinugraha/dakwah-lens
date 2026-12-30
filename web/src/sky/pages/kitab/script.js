/* Kitab: the book turns its pages through the answers, the shelf chooses the kitab, and while the server looks, the
 * leaves run. The answers are in the page already (Opening.tsx); this shows one opening at a time. The place in the
 * answers is the part after the # ("#hasil-7"), so a link, the back button and a page without scripts mean the same. */
import { track } from "@/lib/track";
import { closeTanwin } from "@/sky/arabic";
import { b_bersama } from "@/sky/engine/b_bersama";
import { ketik } from "@/sky/engine/ketik";

import { lembaran } from "./turning";

export function start(W) {
  b_bersama(W);
  ketik(W);
  const S = W.Situs,
    B = W.B,
    { $, $$, TENANG } = S,
    D = document,
    kata = W.data;
  W.Ruang.pasang({ rapat: [1.5, 3.4], bulanRendah: true });
  W.Ruang.tinta($$(".lentera b, .lentera a > span:last-child"));

  const awal = $("#awal"),
    q = $("#q"),
    papan = $("#cari"),
    judul = $("#judul"),
    buku = $("#buku"),
    lembar = $("#lembar"),
    maju = $("#maju"),
    mundur = $("#mundur"),
    kabar = $("#kabar"),
    H = $$("article.terbuka", buku),
    hp = () => S.W < 760,
    di = () => H.findIndex((a) => !a.hidden);
  const el = (tag, name) => {
    const e = D.createElement(tag);
    if (name) e.className = name;
    return e;
  };

  const L = lembaran(W, { awal, buku, lembar });

  const rak = $$("#rak a.punggung");
  function tandai(i) {
    maju.disabled = i >= H.length - 1;
    mundur.disabled = i <= 0;
    maju.classList.toggle("ajak", i === 0 && H.length > 1);
    rak.forEach((b) =>
      b.dataset.k === H[i].dataset.k ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"),
    );
  }
  function tampil(i, { diam, langsung } = {}) {
    i = Math.max(0, Math.min(H.length - 1, i));
    const lama = di(),
      fokus = D.activeElement;
    if (lama !== i) {
      if (langsung || lama < 0) {
        H.forEach((a, k) => (a.hidden = k !== i));
        L.ukur(H[i]);
      } else L.balik(H[lama], H[i], i > lama === hp() ? 1 : -1);
    }
    tandai(i);
    /* an arrow that is gone gives the cursor to the other one */
    if (fokus === maju && maju.disabled) mundur.focus();
    if (fokus === mundur && mundur.disabled) maju.focus();
    if (diam) return;
    kabar.textContent = closeTanwin(
      kata.place
        .replace("{n}", i + 1)
        .replace("{total}", H.length)
        .replace("{name}", L.nama(H[i])),
    );
    history.replaceState(history.state, "", i ? `#hasil-${i + 1}` : location.pathname + location.search);
  }
  const dari = () => Math.min(H.length, Math.max(1, +(/^#hasil-(\d+)$/.exec(location.hash) || [])[1] || 1)) - 1;

  /* on a phone the opening ends above the bottom bar, its arrows with it, also under a title of two lines */
  const bar = $(".bagian"),
    muatkan = () => {
      const ruang = S.H - (bar ? bar.offsetHeight : 0) - 70 - S.posisi(buku).y;
      hp() ? awal.style.setProperty("--muat", ruang + "px") : awal.style.removeProperty("--muat");
    };

  buku.classList.add("jalan");
  if (H.length) {
    H.forEach((a, k) => (a.hidden = k !== dari()));
    muatkan();
    L.ukur(H[dari()]);
    maju.hidden = mundur.hidden = H.length < 2;
    tandai(dari());
    maju.onclick = () => tampil(di() + 1);
    mundur.onclick = () => tampil(di() - 1);
    W.on(window, "keydown", (e) => {
      if (L.semua || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const a = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!a || di() + a < 0 || di() + a >= H.length) return;
      e.preventDefault();
      tampil(di() + a);
    });
    let sx = null;
    W.on(buku, "pointerdown", (e) => {
      sx = e.pointerType === "mouse" ? null : [e.clientX, e.clientY];
    });
    W.on(buku, "pointerup", (e) => {
      if (!sx || L.semua) return;
      const dx = e.clientX - sx[0],
        dy = e.clientY - sx[1];
      sx = null;
      if (Math.abs(dx) < 46 || Math.abs(dy) > Math.abs(dx)) return;
      const a = dx < 0 ? 1 : -1;
      if (di() + a >= 0 && di() + a < H.length) tampil(di() + a);
    });
    W.on(buku, "pointercancel", () => (sx = null));
    W.on(window, "hashchange", () => !L.semua && di() !== dari() && tampil(dari(), { langsung: true }));
    /* a spine opens the first answer of its kitab, wherever the book is just now */
    rak.forEach((b) =>
      W.on(b, "click", (e) => {
        if (L.semua || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        tampil(+b.hash.slice(7) - 1);
        const y = S.posisi(buku).y - 150;
        if (S.y > y + 80) B.gulir(y);
      }),
    );
    /* all of them at once */
    const sk = $("#sekaligus");
    if (sk) {
      sk.hidden = false;
      sk.onclick = () => {
        L.selesai();
        const i = Math.max(0, L.semua ? H.findIndex((a) => a.getBoundingClientRect().bottom > 120) : di());
        L.semua = !L.semua;
        awal.classList.toggle("semua", L.semua);
        [sk.textContent, sk.dataset.lain] = [sk.dataset.lain, sk.textContent];
        maju.hidden = mundur.hidden = L.semua;
        H.forEach((a, k) => (a.hidden = !L.semua && k !== i));
        awal.style.removeProperty("--perlu");
        H.filter((a) => !a.hidden).forEach(L.ukur);
        tandai(i);
        if (L.semua) rak.forEach((b) => b.removeAttribute("aria-current"));
        S.ukur();
        B.gulir(S.posisi(L.semua ? H[i] : buku).y - 150, true);
      };
    }

    /* ---------- copy, share, whole ---------- */
    H.forEach((a) => {
      const c = $("[data-salin]", a),
        b = $("[data-bagi]", a),
        u = $("[data-utuh]", a);
      if (c) {
        c.hidden = false;
        c.onclick = () => {
          B.salin(L.teks(a), $("span", c));
          track("copy", "daleel");
        };
      }
      if (b) {
        b.hidden = false;
        b.onclick = () => {
          B.bagi({ title: L.nama(a), text: L.teks(a), url: location.origin + a.dataset.alamat }, $("span", b));
          track("share", "device");
        };
      }
      if (u)
        u.onclick = () => {
          a.classList.add("utuh");
          L.ukur(a);
          u.hidden = true;
          S.ukur();
          $(".ruj", a).focus({ preventScroll: true });
        };
    });
    /* what was looked for gets a thin line of gold under it, where the browser can do that */
    const cari = q.value.toLowerCase().match(/[\p{L}']{4,}/gu);
    if (cari && window.Highlight && CSS.highlights) {
      const R = [],
        pola = new RegExp(cari.map((k) => k.replace(/'/g, "['’]")).join("|"), "gi");
      H.forEach((a) => {
        const jalan = D.createTreeWalker($(".arti", a), NodeFilter.SHOW_TEXT);
        for (let n; (n = jalan.nextNode());)
          for (const m of n.data.matchAll(pola)) {
            const r = new Range();
            r.setStart(n, m.index);
            r.setEnd(n, m.index + m[0].length);
            R.push(r);
          }
      });
      CSS.highlights.set("kitab-kata", new window.Highlight(...R));
      W.atEnd(() => CSS.highlights.delete("kitab-kata"));
    }
    let lebar = S.W;
    const lagi = () => {
      if (L.berbalik()) return;
      muatkan();
      H.filter((a) => !a.hidden).forEach(L.ukur);
    };
    S.saatUkur(() => {
      if (lebar === S.W) return;
      lebar = S.W;
      W.requestAnimationFrame(lagi);
    });
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(lagi);
  }

  /* ---------- the shelf before a search: choosing ---------- */
  const kotak = $$("#rak input"),
    pilih = () => kotak.filter((k) => k.checked),
    tulis = awal.classList.contains("tulis");
  const isiJudul = (pola, isi) => {
    const [a, b, c] = pola.split(/<b>|<\/b>/),
      t = el("b", "rona"),
      ganti = (s) => (s || "").replace(/\{\w+\}/, () => isi);
    t.textContent = ganti(b);
    judul.replaceChildren(ganti(a), t, ganti(c));
  };
  if (tulis) {
    const uT = $("#utama"),
      sT = $("#semua"),
      ir = $("#isi-rak"),
      utama = kotak.filter((k) => k.closest(".r1")),
      nm = (k) => $(".nm", k.parentElement).textContent;
    let lama = pilih().length;
    const jumlah = (bilang) => {
      const p = pilih();
      lama = p.length;
      p.length === 1 ? isiJudul(kata.titles.one, nm(p[0])) : isiJudul(kata.titles.many, p.length);
      sT.hidden = p.length === kotak.length;
      uT.hidden = p.length === utama.length && utama.every((k) => k.checked);
      if (bilang) kabar.textContent = judul.textContent;
    };
    const sebut = (k) => {
      const b = k.parentElement,
        n = el("b"),
        s = el("span");
      n.textContent = b.dataset.j || "";
      s.textContent = $("#tentang-" + b.dataset.k)?.textContent || "";
      ir.replaceChildren(nm(k) + " ", n, " ", s);
      ir.classList.add("ada");
    };
    kotak.forEach((k) => {
      W.on(k, "change", () => {
        /* all of them are chosen: the first tap means "only this one" */
        if (lama === kotak.length) kotak.forEach((x) => (x.checked = x === k));
        else if (!pilih().length) kotak.forEach((x) => (x.checked = true));
        jumlah(true);
      });
      W.on(k.parentElement, "pointerenter", () => sebut(k));
      W.on(k, "focus", () => sebut(k));
      W.on(k, "click", () => sebut(k));
    });
    const semuanya = (f) => () => {
      kotak.forEach((k) => (k.checked = f(k)));
      jumlah(true);
      (uT.hidden ? sT : uT).focus();
    };
    uT.onclick = semuanya((k) => utama.includes(k));
    sT.onclick = semuanya(() => true);
    jumlah();
  }
  /* a short address: no list when all are chosen, one list instead of one word for each */
  const ringkas = (e) => {
    if (!tulis) return;
    const p = pilih();
    e.formData.delete("kitab");
    if (p.length < kotak.length) e.formData.set("kitab", p.map((k) => k.value).join(","));
  };

  /* ---------- while the server looks: the leaves run ---------- */
  let lari = null,
    jam = [];
  const judulAsal = [...judul.childNodes];
  function berhenti() {
    jam.forEach(clearTimeout);
    jam = [];
    awal.classList.remove("mencari");
    awal.removeAttribute("aria-busy");
    if (lari) lari.cancel();
    lari = null;
    lembar.hidden = true;
  }
  function mencari(k) {
    if (awal.classList.contains("mencari")) return;
    L.selesai();
    awal.classList.add("mencari");
    awal.setAttribute("aria-busy", "true");
    isiJudul(kata.titles.searching, k);
    kabar.textContent = judul.textContent;
    if (S.y > S.posisi(buku).y) B.gulir(0);
    jam.push(
      W.setTimeout(() => {
        isiJudul(kata.titles.still, k);
        kabar.textContent = judul.textContent;
      }, 9e3),
      W.setTimeout(() => {
        window.stop();
        berhenti();
        judul.textContent = kabar.textContent = kata.stopped;
      }, 45e3),
    );
    if (TENANG) return;
    const [muka, pg] = lembar.children,
      garis = tulis ? " bergaris" : "";
    muka.replaceChildren();
    pg.replaceChildren();
    lembar.className = "lembar dari-kanan";
    muka.className = (hp() ? "muka satu" : "muka sisi-kanan") + garis;
    pg.className = "punggungnya sisi-kiri" + garis;
    lembar.hidden = false;
    const w = hp()
      ? [
          { transform: "rotateY(0)", opacity: 1 },
          { opacity: 1, offset: 0.7 },
          { transform: "rotateY(96deg)", opacity: 0 },
        ]
      : [{ transform: "rotateY(0)" }, { transform: "rotateY(-180deg)" }];
    lari = lembar.animate(w, { duration: 620, easing: "cubic-bezier(.5,.1,.4,1)", iterations: Infinity });
  }
  W.on(papan, "submit", () => {
    q.blur();
    mencari(q.value.trim());
  });
  W.on(papan, "formdata", ringkas);
  const misal = $(".misal", buku);
  if (misal) {
    W.on(misal, "submit", (e) => mencari(e.submitter?.value || ""));
    W.on(misal, "formdata", ringkas);
  }
  /* back from the answers: the page as it was before the search */
  W.on(window, "pageshow", (e) => {
    if (!e.persisted) return;
    berhenti();
    judul.replaceChildren(...judulAsal);
  });

  /* "Cari" in the header, while one is here already: up to the field, the cursor in it */
  const keKolom = () => {
    scrollTo({ top: 0, behavior: "instant" });
    q.focus({ preventScroll: true });
    if (q.value) q.select();
  };
  if (location.hash === "#cari") keKolom();
  $$('.alat a[href*="#cari"]').forEach((a) =>
    W.on(a, "click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      keKolom();
    }),
  );
}
