/* The size of the letters: `--besar` on <html>, one choice for every page with long text, kept on this device. The buttons are
   <Sizes /> (ReadingParts.tsx), `.ukuran` tells a screen reader what was chosen. The sentence one is reading stays where it is:
   `butir` are the pieces of the text, in order; `kata` the five names. */
export function ukuran(W, butir, kata) {
  const S = W.Situs,
    B = W.B,
    { $, $$ } = S,
    { jepit } = W.Langit,
    akar = document.documentElement,
    UK = [0.88, 1, 1.16, 1.34, 1.56];
  let u = jepit(+(B.ambil("khutbah-ukuran") || 1), 0, 4);
  const kini = () => {
    const g = innerHeight * 0.16;
    return (
      butir.find((e) => {
        const r = e.getBoundingClientRect();
        return r.height && r.bottom > g;
      }) || butir[butir.length - 1]
    );
  };
  const pasang = () => {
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
    const e = scrollY > 40 && kini(),
      t = e && e.getBoundingClientRect().top;
    pasang();
    if (e) B.gulir(scrollY + e.getBoundingClientRect().top - t, true);
    B.simpan("khutbah-ukuran", u);
    $(".ukuran").textContent = kata[u];
    S.ukur();
  };
  for (const [cari, k] of [
    [".kecilkan", -1],
    [".besarkan", 1],
  ])
    $$(cari).forEach((b) =>
      W.on(b, "click", (e) => {
        e.stopPropagation();
        besar(k);
      }),
    );
  pasang();
  W.atEnd(() => akar.style.removeProperty("--besar"));
  return { besar, kini };
}
