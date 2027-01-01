/* "Tema & pola": the map with the towns of a theme, a line of light from each down to its name, and one theme at a time. */
export function themes(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    Bg = W.Bagian,
    { hp, el } = Bg,
    pt = $("#tema"),
    tm = $$(".kabar-tema", pt),
    sv = $(".garis-kota", pt),
    nus = $(".nus", pt),
    kota = tm.map((t) => $$("li[data-x]", t));
  let kt = 0;
  if (!tm.length) return;

  function letakPeta() {
    if (!nus || !nus.offsetWidth) return;
    const n = S.posisi(nus),
      X = (v) => (v / 100) * n.w,
      Y = (v) => (v / 100) * n.h,
      /* a theme that names no town speaks of all of them */
      semua = !kota[kt].length;
    sv.replaceChildren();
    const df = el("radialGradient", { id: "cahaya-kota" }, el("defs", {}, sv));
    [
      [0, "#fff", 1],
      [0.18, "#fff2dc", 0.9],
      [0.45, "#ffcf9a", 0.34],
      [1, "#ffcf9a", 0],
    ].forEach(([o, s, a]) => el("stop", { offset: o, "stop-color": s, "stop-opacity": a }, df));
    if (!hp())
      kota[kt].forEach((l, j) => {
        const x = X(+l.dataset.x),
          y = Y(+l.dataset.y),
          q = S.posisi(l),
          x2 = q.x + q.w / 2 - n.x,
          y2 = q.y - n.y - 8;
        el(
          "path",
          {
            class: "sinar",
            d: `M${x} ${y + 7}C${x} ${(y + y2) / 2 + 14 - 9 * j} ${x2} ${(y + y2) / 2 - 14 + 9 * j} ${x2} ${y2}`,
          },
          sv,
        );
      });
    kota.forEach((L, i) =>
      L.forEach((l) => {
        const nyala = semua || i === kt,
          g = el("g", { class: "kota" + (nyala ? " kini" : "") }, sv),
          x = X(+l.dataset.x),
          y = Y(+l.dataset.y),
          k = hp() ? 0.72 : 1;
        el("circle", { class: "cahaya", cx: x, cy: y, r: (nyala ? 24 : 12) * k }, g);
        el("circle", { class: "inti", cx: x, cy: y, r: (nyala ? 3.4 : 2) * k }, g);
        if (i !== kt) {
          g.dataset.i = i;
          el("circle", { class: "sentuh", cx: x, cy: y, r: 15 }, g);
        }
      }),
    );
  }
  S.saatUkur(letakPeta);

  function temaKe(i, naik) {
    kt = (i + tm.length) % tm.length;
    tm.forEach((t, k) => t.classList.toggle("kini", k === kt));
    letakPeta();
    if (naik) {
      pt.scrollIntoView({ behavior: TENANG ? "auto" : "smooth" });
      const h = $("h3", tm[kt]);
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
  if (sv)
    W.on(sv, "click", (e) => {
      const g = e.target.closest("[data-i]");
      if (g) temaKe(+g.dataset.i);
    });
  $$("[data-ke]", pt).forEach((b) => W.on(b, "click", () => temaKe(+b.dataset.ke, true)));
  if (tm.length < 2) return;
  W.on($("#t-kiri"), "click", () => temaKe(kt - 1));
  W.on($("#t-kanan"), "click", () => temaKe(kt + 1));
  Bg.panah(pt, (d) => temaKe(kt + d));
  Bg.usap($(".papan-t", pt), (d) => temaKe(kt + d));
}
