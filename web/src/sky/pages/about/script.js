/* Tentang Kami: the line with three groups, the book of evidences, and the deeds: many lines run together and break
 * off at one point; three go on and become their own drawing. */
import { bagian } from "@/sky/engine/bagian";
import { ikon } from "@/sky/engine/ikon";

export function start(W) {
  ikon(W);
  bagian(W);
  const S = W.Situs,
    { $, $$ } = S,
    B = W.Bagian,
    { el, hp } = B;
  W.Ruang.pasang({ rapat: [1.9, 3], awan: 1, bulanRendah: true });
  W.Ruang.tinta($$(".ajak .gelar, .ajak .kecil-k, .ke-bawah"));
  B.garis($(".kami .enam"), { hp: 1, skHp: 1.05, sk: 1.35, lkMax: 340 });
  B.buku($(".dalil"));

  const sv = $(".aliran svg"),
    li = $$(".aliran li"),
    f = (v) => v.toFixed(1);
  S.saatUkur(() => {
    const p = S.posisi(sv.parentNode),
      m = hp(),
      w = p.w,
      h = p.h;
    /* where the lines break off */
    const xp = w * (m ? 0.4 : 0.46);
    sv.replaceChildren();
    const fade = el(
      "linearGradient",
      { id: "putus", gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: xp, y2: 0 },
      el("defs", {}, sv),
    );
    for (const [offset, strength] of [
      [0, 0.9],
      [0.72, 0.9],
      [1, 0],
    ])
      el("stop", { offset, "stop-color": "#dcebff", "stop-opacity": strength }, fade);

    const n = m ? 26 : 38;
    for (let i = 0; i < n; i++) {
      const v = (i + 0.5) / n,
        y0 = h * (0.06 + 0.88 * v),
        y1 = h * (0.3 + 0.4 * v),
        x1 = xp * (0.8 + 0.2 * Math.sin(i * 7.3) ** 2);
      el(
        "path",
        {
          class: "putus",
          style: "stroke:url(#putus)",
          d: `M-10 ${f(y0)}C${f(xp * 0.42)} ${f(y0)} ${f(xp * 0.5)} ${f(y1)} ${f(x1)} ${f(y1)}`,
        },
        sv,
      );
    }

    li.forEach((q, k) => {
      const ours = k === 1,
        y0 = h * [0.36, 0.5, 0.64][k],
        y = h * [0.24, 0.55, 0.86][k],
        size = (m ? 0.86 : 1.28) * (ours ? 1.22 : 1),
        half = W.Ikon.w(q.dataset.g, size),
        /* the words after the drawing end inside the window */
        x = m ? w * 0.74 : Math.min(w * [0.6, 0.66, 0.6][k], w - q.offsetWidth - half - 26 - 20),
        d =
          `M-10 ${f(y0)}C${f(xp * 0.7)} ${f(y0)} ${f(xp * 0.86)} ${f(y)} ` +
          `${f(Math.min(x - half - 4, xp * 1.14))} ${f(y)}L${W.Ikon.d(q.dataset.g, x, y, size)}H${w + 20}`;
      el("path", { class: ours ? "terus pilihan" : "terus", d }, sv);
      el("path", { class: "kilat", d, style: `--mu:${-k * 2.1}s` }, sv);
      q.style.setProperty("--x", f(m ? x : x + half + 26));
      q.style.setProperty("--y", f(m ? y + 8 : y - (ours ? 54 : 44)));
    });
  });
}
