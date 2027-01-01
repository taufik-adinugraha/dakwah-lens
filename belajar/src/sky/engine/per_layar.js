/**
 * One turn of the wheel, one push on a touchpad or one key = the next stop of the page. The browser alone springs back after
 * a small turn. A touchpad goes on sending for a second after the push: that is still the same push.
 *
 * `tujuan(a, y, d)`: where the page goes from `y` on a push down (a = 1) or up (-1) of `d` pixels; null: nowhere, the push is
 * used up; undefined: here the page scrolls like any other.
 */
export function perLayar(W, { aktif, tujuan }) {
  const { TENANG } = W.Situs,
    html = document.documentElement;
  let akhir = 0,
    kapan = -1e4,
    kuat = 0,
    puncak = 0,
    jumlah = 0,
    arah = 0,
    tuju = 0,
    dipakai = false; // the push that is going on has already moved the page on
  /* the way there takes most of a second and starts and ends softly: the browser's own glide crosses two thirds of the screen
     in a seventh of a second, which makes some people dizzy. A new push in the middle goes on at the same speed */
  const LAMA = 850;
  let luncur = null;
  const selesai = () => {
    if (!luncur) return;
    cancelAnimationFrame(luncur.id);
    luncur = null;
    html.style.scrollSnapType = "";
  };
  const luncurKe = (y1) => {
    const v0 = luncur ? luncur.v : 0,
      y0 = scrollY,
      t0 = performance.now(),
      g = { id: 0, v: v0, y: y0 };
    if (luncur) cancelAnimationFrame(luncur.id);
    luncur = g;
    html.style.scrollSnapType = "none";
    const maju = (t) => {
      /* somebody else moved the page (the keyboard, a link, the scroll bar): leave it there */
      if (Math.abs(scrollY - g.y) > 3) return selesai();
      const k = Math.min(1, Math.max(0, (t - t0) / LAMA)),
        a = k * k * (3 - 2 * k),
        b = k * (1 - k) * (1 - k) * LAMA;
      const y = y0 + (y1 - y0) * a + v0 * b;
      g.v = ((y1 - y0) * 6 * k * (1 - k)) / LAMA + v0 * (1 - k) * (1 - 3 * k);
      scrollTo({ top: k < 1 ? y : y1, behavior: "instant" });
      g.y = scrollY;
      if (k < 1) g.id = W.requestAnimationFrame(maju);
      else selesai();
    };
    g.id = W.requestAnimationFrame(maju);
  };
  /* a finger takes hold of the page; a mouse button may be on its way to a link, so the glide goes on */
  W.on(window, "pointerdown", (e) => e.pointerType === "touch" && selesai());
  /* while the page is on its way, the next push counts from where it is going */
  const dari = (t) => (t - kapan < 900 && luncur ? tuju : scrollY);
  const jalan = (ke, t) => {
    kapan = t;
    if (ke === null) return;
    tuju = ke;
    if (TENANG) scrollTo({ top: ke, behavior: "auto" });
    else luncurKe(ke);
  };
  /* something in the page that scrolls by itself, a window over it, or a page that stands still */
  const lain = (e) => {
    if (e.defaultPrevented || !aktif() || document.querySelector("dialog[open]")) return true;
    if (getComputedStyle(document.body).overflowY === "hidden") return true;
    for (let n = e.target; n instanceof Element && n !== document.body; n = n.parentElement)
      if (n.scrollHeight > n.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return true;
    return false;
  };
  W.on(
    window,
    "wheel",
    (e) => {
      const a = Math.sign(e.deltaY);
      if (!a || e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY) || lain(e)) return;
      const t = e.timeStamp,
        d = Math.abs(e.deltaY) * (e.deltaMode ? 30 : 1),
        sejak = t - kapan,
        dorong =
          a !== arah ||
          t - akhir > 180 ||
          (sejak > 420 && d > kuat * 1.6 + 8) ||
          (sejak > 700 && d > 30 && d >= puncak * 0.9),
        ke = tujuan(a, dari(t), d);
      akhir = t;
      kuat = d;
      if (dorong) dipakai = false;
      if (ke === undefined && (luncur || dipakai)) {
        /* on the way to a part that scrolls by itself: what is left of the push would stop the page half-way */
        e.preventDefault();
        return;
      }
      if (ke === undefined) {
        /* it scrolls by itself here; what is left of this push must not open the next part */
        arah = a;
        puncak = Math.max(dorong ? 0 : puncak, d);
        jumlah = 99;
        kapan = t;
        return;
      }
      e.preventDefault();
      if (dorong) {
        jumlah = 0;
        puncak = 0;
      }
      puncak = Math.max(puncak, d);
      /* a push counts from four points on: a finger resting on the touchpad is no push */
      const belum = jumlah < 4;
      jumlah += d;
      if (!belum || jumlah < 4 || (a === arah && sejak < 350)) return;
      arah = a;
      dipakai = true;
      jalan(ke, t);
    },
    { passive: false },
  );
  W.on(window, "keydown", (e) => {
    const a = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, " ": e.shiftKey ? -1 : 1 }[e.key];
    if (!a || e.metaKey || e.ctrlKey || e.altKey || lain(e)) return;
    if (
      e.target.closest?.("input, textarea, select, [contenteditable], [role=slider], [role=tablist]") ||
      (e.key === " " && e.target.closest?.("a, button, summary"))
    )
      return;
    const ke = tujuan(a, dari(e.timeStamp), e.key.startsWith("Arrow") ? 40 : innerHeight * 0.85);
    if (ke === undefined) return luncur ? e.preventDefault() : undefined;
    e.preventDefault();
    if (e.timeStamp - kapan > 250) jalan(ke, e.timeStamp);
  });
}
