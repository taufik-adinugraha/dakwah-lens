/* What every list of du'a can do: copy and share one of them (its Arabic, how it is read, what it means, where it stands,
   and the way back to it), and its sound, one at a time or all of them one after the other. */
import { copyText } from "./copy-text";

export function salinBagi(W) {
  const B = W.B,
    { title, url } = W.data.reading;
  W.Situs.$$(".doa-d").forEach((li) => {
    const alamat = `${url}#${li.id}`,
      salin = (b) => B.salin(`${copyText(li)}\n\n${alamat}`, b);
    W.on(li.querySelector(".salin-d"), "click", (e) => salin(e.currentTarget));
    W.on(li.querySelector(".bagi-d"), "click", async (e) => {
      const b = e.currentTarget;
      if (!navigator.share) return salin(b);
      try {
        await navigator.share({ title, text: copyText(li), url: alamat });
      } catch (err) {
        if (err?.name !== "AbortError") await salin(b);
      }
    });
  });
}

/** Into the middle of the screen; what is taller than the screen with its beginning below the header. */
export const keTengah = (el) => {
  const r = el.getBoundingClientRect();
  scrollBy({
    top: r.top - Math.max(90, (innerHeight - r.height) / 2),
    behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
  });
};

const JEDA = 1100, // between two du'a when all are played: time to say the last words after him
  ULANG = 800; // before the same du'a once more

/**
 * `data-suara`: the files of a du'a, one after the other; `data-dari`: the second at which the first one begins.
 *
 * When all are played: `kali(li)`, how often a du'a is heard; `mulai(li)`, now it begins. `selesai(li)`: it was heard once; says `false` when the reader
 * goes on alone from here, and then `lanjut()` plays the next one. `ganti(playing)`: all are played, or no longer.
 */
export function dengar(W, { kali = () => 1, mulai = () => {}, selesai = () => true, ganti = () => {} } = {}) {
  const { $, $$ } = W.Situs,
    semua = $("#dengar-semua"),
    all = $$(".dengar-d");
  if (!all.length) return { lanjut() {} };
  const a = new Audio(),
    nama = semua?.textContent;
  let kini = null, // the button whose du'a is heard
    terus = false,
    nanti = 0,
    berkas = [],
    ke = 0, // which of its files
    sisa = 0; // how often it is still heard
  a.preload = "auto";
  const tandai = (b) => {
    if (kini) {
      kini.setAttribute("aria-pressed", "false");
      kini.closest(".doa-d").classList.remove("bunyi");
    }
    kini = b;
    if (!b) return;
    b.setAttribute("aria-pressed", "true");
    b.closest(".doa-d").classList.add("bunyi");
  };
  const ubahSemua = (on) => {
    if (terus === on) return;
    terus = on;
    if (semua) semua.textContent = on ? semua.dataset.henti : nama;
    ganti(on);
  };
  const henti = () => {
    clearTimeout(nanti);
    a.pause();
    tandai(null);
    ubahSemua(false);
  };
  const bunyikan = (i) => {
    ke = i;
    a.src = berkas[i];
    a.play().catch((e) => e?.name !== "AbortError" && henti());
  };
  const putar = (b) => {
    clearTimeout(nanti);
    tandai(b);
    const li = b.closest(".doa-d");
    berkas = b.dataset.suara.split(" ");
    sisa = terus ? kali(li) : 1;
    bunyikan(0);
    if (!terus) return;
    mulai(li);
    const r = li.getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight - 90) keTengah(li);
  };
  const lanjut = () => {
    const next = terus && all[all.indexOf(kini) + 1];
    if (next) putar(next);
    else henti();
  };
  W.on(a, "loadedmetadata", () => {
    const dari = ke ? 0 : Number(kini?.dataset.dari);
    if (dari) a.currentTime = dari;
  });
  W.on(a, "ended", () => {
    if (ke + 1 < berkas.length) return bunyikan(ke + 1);
    if (!terus) return henti();
    if (selesai(kini.closest(".doa-d")) === false) return;
    nanti = --sisa > 0 ? setTimeout(() => bunyikan(0), ULANG) : setTimeout(lanjut, JEDA);
  });
  all.forEach((b) =>
    W.on(b, "click", () => {
      if (b === kini) return henti();
      putar(b); // while all are played: goes on from here
    }),
  );
  if (semua)
    W.on(semua, "click", () => {
      if (terus) return henti();
      ubahSemua(true);
      putar(all[0]);
    });
  W.atEnd?.(henti);
  return { lanjut };
}
