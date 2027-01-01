/* Privasi: the things in the jars, the cookies, the services and the rights each show their own point of the text;
   lines of light run from Jakarta to the services outside. */
import { bagian } from "@/sky/engine/bagian";
import { ikon } from "@/sky/engine/ikon";

import { choices } from "./choose";

export function start(W) {
  ikon(W);
  bagian(W);
  const S = W.Situs,
    { $, $$ } = S,
    B = W.Bagian,
    { group, line } = choices(W);
  W.Ruang.pasang({ rapat: [1.9, 2.3], awan: 1, bulanRendah: true });
  W.Ruang.tinta($$(".ayat-tutup, .arti-tutup, .lanjut a, #s-toples"));
  group($("#toples"), $("#s-toples"));
  group($("#cookie"), $("#s-cookie"));
  line($("#hak"));

  const td = $("#tempat"),
    sv = $(".garis-data", td),
    nu = $(".nus", td),
    li = $$(".layanan button", td);
  let pt = [];
  nu.style.setProperty("--px", nu.dataset.x + "%");
  nu.style.setProperty("--py", nu.dataset.y + "%");
  S.saatUkur(() => {
    const p = S.posisi(td),
      n = S.posisi(nu),
      x = n.x - p.x + (n.w * nu.dataset.x) / 100,
      y = n.y - p.y + (n.h * nu.dataset.y) / 100,
      f = (v) => v.toFixed(1);
    sv.replaceChildren();
    pt = li.map((b, i) => {
      const q = S.posisi(b),
        m = B.hp(),
        tx = m ? q.x - p.x - 14 : q.x - p.x + q.w / 2,
        ty = m ? q.y - p.y + 24 : q.y - p.y - 2,
        bx = tx - 22 - i * 7,
        d = m
          ? `M${f(x)} ${f(y)}C${f(x)} ${f(y + 62)} ${f(bx)} ${f(y + 20)} ${f(bx)} ${f(y + 100)}V${f(ty - 16)}Q${f(bx)} ${f(ty)} ${f(tx)} ${f(ty)}`
          : `M${f(x)} ${f(y)}C${f(x)} ${f(y + (ty - y) * 0.7)} ${f(tx)} ${f(y + (ty - y) * 0.34)} ${f(tx)} ${f(ty)}`,
        a = B.el("path", { d }, sv);
      B.el("path", { d, class: "lari", style: `--mu:${-i * 0.9}s` }, sv);
      return a;
    });
  });
  group($(".layanan", td), $("#s-layanan"), (i) =>
    pt.forEach((a, k) => a.classList.toggle("pilih", k === i)),
  );
}
