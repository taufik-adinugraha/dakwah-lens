/* Copy and share of one du'a: its Arabic, how it is read, what it means, where it stands, and the way back to it. And its sound: one at a time, or all of them one after the other. */
import { copyText } from "@/sky/reading/copy-text";

export function start(W) {
  const { $$ } = W.Situs,
    B = W.B,
    { title, url } = W.data.reading;
  $$(".doa-d").forEach((li) => {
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
  dengar(W);
}

const JEDA = 1100; // between two du'a when all are played: time to say the last words after him

function dengar(W) {
  const { $, $$ } = W.Situs,
    semua = $("#dengar-semua"),
    all = $$(".dengar-d");
  if (!all.length) return;
  const a = new Audio(),
    nama = semua?.textContent;
  let kini = null, // the button whose du'a is heard
    terus = false,
    nanti = 0;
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
    terus = on;
    if (semua) semua.textContent = on ? semua.dataset.henti : nama;
  };
  const henti = () => {
    clearTimeout(nanti);
    a.pause();
    tandai(null);
    ubahSemua(false);
  };
  const putar = (b) => {
    clearTimeout(nanti);
    tandai(b);
    a.src = b.dataset.suara;
    a.play().catch((e) => e?.name !== "AbortError" && henti());
    if (!terus) return;
    const r = b.closest(".doa-d").getBoundingClientRect();
    if (r.top < 90 || r.bottom > innerHeight - 90)
      scrollBy({
        top: r.top - Math.max(90, (innerHeight - r.height) / 2),
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
  };
  W.on(a, "ended", () => {
    const next = terus && all[all.indexOf(kini) + 1];
    if (!next) return henti();
    nanti = setTimeout(() => putar(next), JEDA);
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
}
