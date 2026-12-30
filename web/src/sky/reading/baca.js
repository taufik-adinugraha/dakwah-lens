/* The reading pages: size of the letters, save, share, copy, print, the line of progress, the list of contents, and
   reading from the pulpit. Nothing moves beside the text. Its looks: baca.css; its markup: ReadingParts.tsx.
   `W.data.reading` (ReadingData in ReadingParts.tsx) has what is saved, shared and copied, and every text it writes. */
import { changeSaved, readSaved } from "@/lib/saved-readings";
import { track } from "@/lib/track";

import { b_bersama } from "../engine/b_bersama";
import { copyText } from "./copy-text";

export function baca(W) {
  if (!W.B) b_bersama(W);
  const S = W.Situs,
    R = W.Ruang,
    B = W.B,
    { $, $$ } = S,
    { jepit } = W.Langit,
    D = document,
    akar = D.documentElement,
    data = W.data.reading,
    kata = data.words,
    lb = $(".bacaan"),
    adegan = akar.dataset.baca === "bawah"; // the room: its first screen has a view of its own
  if (!lb) return;
  const atas = (e) => e.getBoundingClientRect().top + scrollY;

  /* ---------- size of the letters: the sentence one is reading stays where it is ---------- */
  const UK = [0.88, 1, 1.16, 1.34, 1.56];
  let u = jepit(+(B.ambil("khutbah-ukuran") || 1), 0, 4),
    di = false;
  const butir = $$(".naskah>:not(h2):not(.bab):not(hr),.naskah>.bab>:not(h2):not(hr),#duduk").filter(
      (e) => !e.closest("form"),
    ),
    kini = () => {
      const g = innerHeight * 0.16;
      return (
        butir.find((e) => {
          const r = e.getBoundingClientRect();
          return r.height && r.bottom > g;
        }) || butir[butir.length - 1]
      );
    };
  const tetap = (f) => {
    const e = scrollY > 40 && kini(),
      t = e && e.getBoundingClientRect().top;
    f();
    if (e) B.gulir(scrollY + e.getBoundingClientRect().top - t, true);
  };
  const pasangU = () => {
    akar.style.setProperty("--besar", UK[u]);
    $$(".kecilkan").forEach((b) => {
      b.disabled = u === 0;
    });
    $$(".besarkan").forEach((b) => {
      b.disabled = u === 4;
    });
  };
  const besar = (k) => {
    u = jepit(u + k, 0, 4);
    tetap(pasangU);
    B.simpan("khutbah-ukuran", u);
    $(".ukuran").textContent = kata.sizes[u];
    S.ukur();
  };
  const tekan = (cari, f) =>
    $$(cari).forEach((b) =>
      W.on(b, "click", (e) => {
        e.stopPropagation();
        f(b);
      }),
    );
  tekan(".kecilkan", () => besar(-1));
  tekan(".besarkan", () => besar(1));
  pasangU();
  W.atEnd(() => akar.style.removeProperty("--besar"));

  /* ---------- share, copy, print, save on this device ---------- */
  tekan("[data-bagi]", async (b) => {
    const { title, url } = data;
    if (navigator.share) {
      try {
        await navigator.share({ title, text: title, url });
        track("share", "device");
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    // No share menu on this computer: the address is copied, and the button says so.
    await B.salin(url, b);
    track("copy", "link");
  });
  tekan("[data-salin]", async (b) => {
    const isi = $$(".naskah").map(copyText);
    const jaga = $(".habis-b .jaga");
    await B.salin(
      [data.title, data.heading, ...isi, jaga && jaga.textContent, data.url].filter(Boolean).join("\n\n"),
      b,
    );
    track("copy", "text");
  });
  tekan("[data-cetak]", () => window.print());
  /* what was just let go: for a while the button offers to put it back as it was */
  let lepas = null,
    jamL = 0;
  const rupaS = () => {
    const ada = Object.hasOwn(readSaved(), data.ref);
    $$("[data-simpan]").forEach((b) => {
      b.setAttribute("aria-pressed", ada);
      b.textContent = ada ? kata.saved : lepas ? kata.putBack : kata.save;
    });
  };
  tekan("[data-simpan]", (b) => {
    const ada = Object.hasOwn(readSaved(), data.ref) ? readSaved()[data.ref] : null;
    const ok = changeSaved(data.ref, ada ? null : (lepas ?? { ...data.saved, when: Date.now(), kind: "bacaan" }));
    clearTimeout(jamL);
    lepas = ok ? ada : null;
    if (lepas)
      jamL = W.setTimeout(() => {
        lepas = null;
        rupaS();
      }, 8000);
    rupaS();
    if (!ok) b.textContent = kata.cantSave;
  });
  W.on(window, "storage", rupaS);
  W.on(window, "pageshow", rupaS);
  rupaS();
  /* on paper everything that is folded is open */
  let tutupLagi = [];
  W.on(window, "beforeprint", () => {
    tutupLagi = $$("main details:not([open])");
    tutupLagi.forEach((d) => {
      d.open = true;
    });
  });
  W.on(window, "afterprint", () => {
    tutupLagi.forEach((d) => {
      d.open = false;
    });
  });
  /* the screen stays on while one reads */
  $$(".naskah").forEach((n) =>
    W.on(
      n,
      "pointerup",
      () => {
        if (!di) B.nyala(true, null);
      },
      { passive: true },
    ),
  );

  /* ---------- contents ---------- */
  const db = $(".daftar-b"),
    da = db ? $$("a", db) : [],
    tj = da.map((a) => D.getElementById(a.getAttribute("href").slice(1))), // a closed part opens when one goes there
    bi = $(".bantu-b .buka-isi");
  da.forEach((a, i) =>
    W.on(a, "click", () => {
      const d = tj[i]?.querySelector(":scope > details");
      if (d) d.open = true;
    }),
  );
  let kn = -1;
  const buka = (f) => {
    if (!bi) return;
    db.classList.toggle("buka", f);
    bi.setAttribute("aria-expanded", f);
  };
  if (bi) {
    W.on(bi, "click", (e) => {
      e.stopPropagation();
      buka(!db.classList.contains("buka"));
    });
    W.on(document, "click", (e) => {
      if (db.classList.contains("buka") && (!db.contains(e.target) || e.target.closest("a"))) buka(false);
    });
    W.on(document, "keydown", (e) => {
      if (e.key === "Escape" && db.classList.contains("buka")) {
        buka(false);
        bi.focus();
      }
    });
  }

  /* ---------- one place decides it all: the menu above the sheet, the progress, the part being read, the sky ---------- */
  let T0 = 0,
    T1 = 1,
    A = 0,
    Z = 1,
    K = 1e9,
    P = [],
    mj = -1;
  const nas = $$(".naskah"),
    mb = $(".maju-b"),
    kk = $(".kaki-lapang");
  S.saatUkur(() => {
    const b = S.posisi(lb),
      a = nas[0] ? S.posisi(nas[0]) : b,
      z = nas[0] ? S.posisi(nas[nas.length - 1]) : b;
    T0 = b.y;
    T1 =
      b.y +
      b.h +
      (b.h > 20 && $(".lanjut-b,.diskusi-l,.ke-langit")
        ? (parseFloat(getComputedStyle(akar).getPropertyValue("--kabut")) || 0) * 0.36
        : 0);
    A = adegan ? a.y - S.H * 0.5 : 0;
    Z = z.y + z.h - S.H * 0.8;
    K = kk ? S.posisi(kk).y : 1e9;
    P = tj.map((e) => (e ? S.posisi(e).y : 1e9));
    mj = -1;
  });
  S.atur(() => {
    const y = S.y,
      H = S.H;
    akar.classList.toggle("di-lembar", di || (y + 46 > T0 && y + 40 < T1));
    akar.classList.toggle("lembar-bawah", di || (y + H - 26 > T0 && y + H - 14 < T1));
    if (db && akar.classList.contains("turun") && db.classList.contains("buka")) buka(false);
    const m = Math.round(jepit((y - A) / Math.max(1, Z - A), 0, 1) * 500) / 500;
    if (m !== mj) {
      mj = m;
      mb.style.setProperty("--mj", m);
    }
    let k = 0;
    P.forEach((p, i) => {
      if (p - y < Math.max(150, H * 0.2)) k = i;
    });
    if (da.length && y + H >= S.tinggi - 4) k = da.length - 1;
    if (k !== kn) {
      kn = k;
      da.forEach((a, i) => (i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
    }
    if (adegan) R.pasang({ diam: y + H * 0.5 > T0 });
    else R.dalam = di || y + H < K - H * 0.34;
  });
  W.atEnd(() => akar.classList.remove("di-lembar", "lembar-bawah", "mimbar"));
  /* the sky stands still: deep at the head, its horizon at the foot. At night on a laptop the moon has the empty corner */
  if (!adegan) {
    R.dalam = true;
    R.pasang({
      rapat: [3.3, 3.2],
      diam: true,
      awan: 0,
      mtKuat: 1,
      bulanDi: (nm, tn, w, H, y) => (nm === "malam" && w >= 1240 ? [w * 0.87, H * 0.21 - y] : [w * 0.5, -H * 3]),
    });
  }
  /* a still sky is painted again only where it can be seen and the page has moved */
  S.atur((o) => {
    const y = S.y;
    o.kunci = (o.kunci || o.nama) + "|" + (y > T0 && y + S.H < T1 ? "l" : y.toFixed(0));
  });

  /* ---------- on the pulpit: one tap, one paragraph ---------- */
  const mi = $("[data-mimbar]"),
    papan = $("#papan-mimbar");
  if (mi && papan) {
    const ny = $("#nyala"),
      pmb = butir;
    let ke = 0,
      nyala = 0;
    const garis = () => Math.max(40, innerHeight * 0.09),
      bawah = () => innerHeight - 128;
    const lapor = (ok) => {
      ny.textContent = ok ? kata.screenOn : kata.screenOff;
      ny.classList.remove("lewat");
      clearTimeout(nyala);
      nyala = W.setTimeout(() => ny.classList.add("lewat"), ok ? 3500 : 9000);
    };
    const tuju = (i, l) => {
      ke = jepit(i, 0, pmb.length - 1);
      const e = pmb[ke];
      B.gulir(atas(e) - (e.id === "duduk" ? 0 : garis()), l);
    };
    const terus = () => {
      const e = pmb[ke],
        r = e.getBoundingClientRect(),
        lh = parseFloat(getComputedStyle(e).lineHeight) || 40;
      if (e.id !== "duduk" && r.bottom > bawah() + lh * 0.6 && r.bottom > innerHeight * 0.5) {
        B.gulir(scrollY + Math.min(bawah() - garis() - lh * 1.2, r.bottom - bawah() + lh));
        return;
      }
      if (ke >= pmb.length - 1) {
        keluar();
        $(".habis-b").scrollIntoView({ block: "center" });
        return;
      }
      tuju(ke + 1);
    };
    const balik = () => {
      const r = pmb[ke].getBoundingClientRect();
      if (r.top < -4) B.gulir(Math.max(atas(pmb[ke]) - garis(), scrollY - innerHeight * 0.6));
      else tuju(ke - 1);
    };
    const masuk = () => {
      const i = scrollY > innerHeight * 0.4 ? pmb.indexOf(kini()) : 0;
      di = true;
      akar.classList.add("mimbar");
      R.dalam = true;
      papan.hidden = false;
      S.ukur();
      tuju(i, true);
      B.nyala(true, lapor);
      B.penuh(true);
      history.scrollRestoration = "manual";
      history.pushState({ mimbar: 1 }, "", "#mimbar");
      $("#terus").focus({ preventScroll: true });
    };
    const keluar = (dari) => {
      if (!di) return;
      const e = pmb[ke];
      di = false;
      akar.classList.remove("mimbar");
      papan.hidden = true;
      S.ukur();
      B.gulir(atas(e) - 100, true);
      B.penuh(false);
      mi.focus({ preventScroll: true });
      if (!dari && history.state && history.state.mimbar) history.back();
      W.setTimeout(() => {
        history.scrollRestoration = "auto";
      }, 600);
    };
    W.on(mi, "click", masuk);
    tekan("#selesai", () => keluar());
    tekan("#terus", terus);
    W.on(lb, "click", (e) => {
      if (!di || e.target.closest("a,button") || String(getSelection())) return;
      if (e.clientY < innerHeight * 0.22) balik();
      else terus();
    });
    W.on(window, "popstate", () => {
      if (di) keluar(true);
    });
    W.on(window, "keydown", (e) => {
      if (!di || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key;
      if (["PageDown", "ArrowDown", "ArrowRight", " ", "Enter"].includes(k)) {
        if ((k === " " || k === "Enter") && e.target.closest("button") && e.target.id !== "terus") return;
        e.preventDefault();
        terus();
      } else if (["PageUp", "ArrowUp", "ArrowLeft", "Backspace"].includes(k)) {
        e.preventDefault();
        balik();
      } else if (k === "Escape") keluar();
      else if (k === "+" || k === "=") besar(1);
      else if (k === "-") besar(-1);
    });
    let w;
    W.on(
      window,
      "scroll",
      () => {
        clearTimeout(w);
        w = W.setTimeout(() => {
          if (!di) return;
          const k = pmb.indexOf(kini());
          if (k !== ke && Math.abs(pmb[ke].getBoundingClientRect().top - garis()) > 6) ke = k;
        }, 260);
      },
      { passive: true },
    );
    if (location.hash === "#mimbar") {
      history.replaceState(null, "", location.pathname + location.search);
      W.setTimeout(masuk, 60);
    }
  }
  S.ukur();
  const h = location.hash.replace(/[^#\w-]/g, "");
  if (h.length > 1 && h !== "#mimbar" && D.getElementById(h.slice(1)))
    W.setTimeout(() => D.getElementById(h.slice(1)).scrollIntoView(), 60);
}
