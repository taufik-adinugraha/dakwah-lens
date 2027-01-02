/* The bead at the foot of the screen counts the dzikir that is being read. When one is full it goes on to the next; what was
   counted stays until the end of the day, on this device only. While all of them are played, the voice does the counting. */
import { dengar, keTengah, salinBagi } from "@/sky/reading/dengar";

const LAMA = 7; // what is read more often than this isn't played again and again: heard once, then the reader goes on alone

/** The day of the reader's own clock. */
const hari = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");

export function start(W) {
  const { $, $$ } = W.Situs,
    nama = `dzikir-${W.data.time}`,
    biji = $("#biji"),
    khatam = $("#khatam"),
    semua = $$(".doa-d"),
    kali = (li) => Number(li.dataset.kali);
  salinBagi(W);

  let n = {};
  try {
    const s = JSON.parse(localStorage.getItem(nama));
    if (s?.hari === hari()) n = s.n;
  } catch {
    /* nothing kept, or not allowed: starts from nothing */
  }
  const simpan = () => {
    try {
      localStorage.setItem(nama, JSON.stringify({ hari: hari(), n }));
    } catch {
      /* counts all the same */
    }
  };
  const berapa = (li) => Math.min(n[li.id] ?? 0, kali(li)),
    penuh = (li) => berapa(li) >= kali(li);

  let kini = semua.find((li) => !penuh(li)) ?? semua[0],
    menunggu = null, // the dzikir that the voice has left to the reader
    diam = 0; // on the way to the next one the screen doesn't choose (a timer)
  const gambar = () => {
    const k = kali(kini),
      b = berapa(kini);
    $("b", biji).textContent = b;
    $("i", biji).textContent = `/${k}`;
    biji.style.setProperty("--b", b / k);
    biji.setAttribute("aria-label", `${biji.dataset.nama}: ${$(".untuk-d", kini).textContent.trim()}, ${b}/${k}`);
    biji.classList.toggle("ratus", k > 99);
    semua.forEach((li) => {
      li.classList.toggle("kini", li === kini);
      li.classList.toggle("sudah", penuh(li));
    });
    khatam.hidden = !semua.every(penuh);
    biji.classList.toggle("usai", !khatam.hidden);
  };
  const pilih = (li) => {
    if (li === kini) return;
    kini = li;
    gambar();
  };
  /* the dzikir in the middle of the screen is the one that is counted */
  const tengah = () => {
    if (diam || biji.disabled) return;
    const y = innerHeight * 0.465,
      li = semua.find((x) => {
        const r = x.getBoundingClientRect();
        return r.top <= y && r.bottom > y;
      });
    if (li) pilih(li);
  };
  const ke = (el) => {
    clearTimeout(diam);
    diam = setTimeout(() => {
      diam = 0;
      tengah();
    }, 900);
    keTengah(el);
  };
  const berikut = () => {
    const sisa = semua.filter((li) => !penuh(li)),
      next = sisa.find((li) => semua.indexOf(li) > semua.indexOf(kini)) ?? sisa[0];
    if (!next) return ke(khatam);
    pilih(next);
    ke(next);
  };
  const hitung = (li) => {
    n[li.id] = berapa(li) + 1;
    simpan();
    pilih(li);
    gambar();
  };

  const suara = dengar(W, {
    kali: (li) => (kali(li) > LAMA ? 1 : kali(li)),
    mulai: pilih,
    selesai(li) {
      if (!penuh(li)) hitung(li);
      if (penuh(li)) return true;
      if (kali(li) <= LAMA) return true;
      menunggu = li;
      biji.disabled = false;
      return false;
    },
    ganti(main) {
      menunggu = null;
      biji.disabled = main;
    },
  });

  let nanti = 0;
  W.on(biji, "click", () => {
    clearTimeout(nanti);
    if (penuh(kini)) return berikut();
    // somebody who comes back later today is first brought to where they stopped
    const r = kini.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return ke(kini);
    hitung(kini);
    biji.classList.remove("tekan");
    void biji.offsetWidth;
    biji.classList.add("tekan");
    if (!penuh(kini)) return navigator.vibrate?.(12);
    navigator.vibrate?.([30, 50, 30]);
    if (menunggu === kini) {
      menunggu = null;
      biji.disabled = true;
      suara.lanjut();
      return semua.every(penuh) && ke(khatam);
    }
    nanti = setTimeout(berikut, 450); // long enough to see it full
  });
  W.on($("#ulang"), "click", () => {
    n = {};
    simpan();
    kini = semua[0];
    gambar();
    ke(kini);
  });

  const garis = new IntersectionObserver(tengah, { rootMargin: "-46% 0px -53% 0px" });
  semua.forEach((li) => garis.observe(li));
  const lembar = new IntersectionObserver(([e]) => (biji.hidden = !e.isIntersecting), {
    rootMargin: "-30% 0px -20% 0px",
  });
  lembar.observe($("#naskah"));
  W.atEnd?.(() => {
    clearTimeout(nanti);
    clearTimeout(diam);
    garis.disconnect();
    lembar.disconnect();
  });
  gambar();
}
