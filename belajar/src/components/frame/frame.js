/* The sky behind Belajar's inner pages. It stands still, as behind the site's reading pages
 * (web/src/sky/reading/baca.js): the blue of high up while one reads, the horizon at the foot. */
import { startSky } from "@/sky/engine/start";

/** @param {HTMLElement} stage */
export const startFrame = (stage) => startSky(stage, null, frame);

/** The part of the sky that stands behind a page: how high the top and the lower edge of the window look
 *  (1 = where the sky's own colours end). frame.css has the same colours for the time before the script. */
const TOP = 1.3,
  BOTTOM = 0.86;

function frame(W) {
  const S = W.Situs,
    R = W.Ruang,
    root = document.documentElement,
    bar = S.$(".atas");
  let sheets = [],
    foot = 1e9,
    page = 0,
    top = "";
  S.saatUkur(() => {
    sheets = S.$$("[data-lembar]").map(S.posisi);
    foot = S.posisi(S.$(".kaki-lapang")).y;
    page++;
  });
  /* the frame stays while the page changes under it */
  W.on(document, "halaman", () => S.ukur());

  R.dalam = true;
  R.pasang({
    rapat: [3.3, 3.2],
    diam: true,
    awan: 0,
    mtKuat: 1,
    bulanDi: (nm, tn, w, H, y) => (nm === "malam" && w >= 1240 ? [w * 0.87, H * 0.21 - y] : [w * 0.5, -H * 3]),
  });
  S.atur((o) => {
    const y = S.y,
      H = S.H,
      on = (at) => sheets.some((q) => at > q.y && at < q.y + q.h);
    /* the header, and on a phone the bar below, take the ink of a sheet that lies under them */
    root.classList.toggle("di-lembar", on(y + 42));
    root.classList.toggle("lembar-bawah", on(y + H - 20));
    R.dalam = y + H < foot - H * 0.34;
    const sky = o.lapang;
    /* a page shorter than the window stands on the ground itself, under the engine's own sky */
    if (sky && sky.darat) {
      sky.rapat = TOP - BOTTOM;
      sky.hor = (H * TOP) / sky.rapat;
      const c = W.Lapang.warnaDi(o.langit, 0.5, TOP - (40 / H) * sky.rapat).map((v) => Math.round(v * 255));
      if (bar && top !== `${c}`) bar.style.setProperty("--l-atas", `rgb(${(top = `${c}`)})`);
    }
    /* a still sky is painted again only where it can be seen and the page has moved */
    const covered = sheets.some((q) => y > q.y && y + H < q.y + q.h);
    o.kunci = `${o.kunci || o.nama}|${page}|${covered ? "l" : y.toFixed(0)}`;
  });
  W.atEnd(() => root.classList.remove("di-lembar", "lembar-bawah"));
}
