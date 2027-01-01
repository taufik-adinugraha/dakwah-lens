/* One briefing: its chapters at the side while one reads, the graphs (graphs.js), the map (themes.js), the points, the book
 * of evidences, the materials, and one flyer large. `W.data`: see View.tsx; nothing on the page of a theme without briefing. */
import { backCloses } from "@/lib/back-closes";
import { track } from "@/lib/track";
import { b_bersama } from "@/sky/engine/b_bersama";
import { bagian } from "@/sky/engine/bagian";
import { batang } from "@/sky/engine/batang";
import { dibaca } from "@/sky/engine/dibaca";
import { grafik } from "@/sky/engine/grafik";
import { ikon } from "@/sky/engine/ikon";
import { simpan } from "@/sky/reading/simpan";
import { ukuran } from "@/sky/reading/ukuran";

import { graphs } from "./graphs";
import { themes } from "./themes";

export function start(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    X = W.data;
  const sky = {
    rapat: [3.3, 3.2],
    bulanDi: (nm, tn, w, H, y) => (w < 760 && nm === "malam" ? [w * 0.9, H * 0.075 - y] : null),
  };
  if (!X) return W.Ruang.pasang(sky);

  ikon(W);
  bagian(W);
  b_bersama(W);
  const Bg = W.Bagian,
    behaviour = TENANG ? "auto" : "smooth";
  let draw = null;
  if (X.numbers) {
    grafik(W);
    batang(W);
    draw = graphs(W, X.numbers);
  }
  W.Ruang.pasang({ ...sky, lukis: (_, dt) => draw && draw(W.Ruang.jam, dt) });

  ukuran(W, $$("main :is(.teks > *, .daftar-poin > li, .rujukan summary)"), X.sizes);
  aside(W);
  if ($("#tema")) themes(W);

  /* ---------- the points: one at a time ---------- */
  const points = $$(".p1");
  if (points.length) {
    let now = 0;
    const choose = Bg.garis($(".poin .enam"), { lebar: 1000, klik: (i) => show(i) });
    const show = (i) => {
      now = (i + points.length) % points.length;
      choose(now);
      points.forEach((p, k) => p.classList.toggle("kini", k === now));
    };
    show(0);
    Bg.usap($(".isi-poin"), (d) => show(now + d));
    Bg.panah($("#poin"), (d) => show(now + d));
  }

  /* ---------- the book: a point's evidence opens at its page ---------- */
  const book = $("#dalil .buku") && Bg.buku($("#dalil"));
  if (book)
    $$(".ke-dalil[data-d]").forEach((a) =>
      W.on(a, "click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        book.ke(+a.dataset.d, true);
        $("#dalil .buku").scrollIntoView({ behavior: behaviour, block: "center" });
        book.tombol.focus({ preventScroll: true });
      }),
    );

  /* ---------- the materials: one of them is lit and says its title, which leads to it as the drawing does. A finger can't
   * point: its first touch only says the title ---------- */
  const line = $(".sembilan");
  if (line) {
    const choose = Bg.garis(line, { lebar: 1000, sk: 0.86, skHp: 0.8 }),
      title = $("#judul-b"),
      open = $("#buka-b"),
      pieces = $$("li a", line);
    let now = -1,
      finger = false;
    const say = (i) => {
      if (i === now) return;
      now = i;
      choose(i);
      pieces.forEach((a, k) => a.classList.toggle("kini", k === i));
      title.textContent = $("em", pieces[i]).textContent;
      title.href = pieces[i].href;
      if (open) open.href = pieces[i].href;
    };
    say(0);
    pieces.forEach((a, i) => {
      W.on(a, "pointerdown", (e) => {
        finger = e.pointerType !== "mouse";
      });
      W.on(a, "pointerenter", (e) => e.pointerType === "mouse" && say(i));
      W.on(a, "focus", () => a.matches(":focus-visible") && say(i));
      W.on(a, "click", (e) => {
        if (finger && i !== now) e.preventDefault();
        finger = false;
        say(i);
      });
    });
    W.Ruang.tinta([$("#h-bahan"), ...$$("a span", line)]);
  }
  flyers(W);

  /* ---------- save, share, copy, print ---------- */
  simpan(W, X.keep);
  W.on($("[data-bagi]"), "click", (e) => W.B.bagi(X.share, e.currentTarget));
  W.on($("#cetak-p"), "click", () => window.print());
  W.on($("#salin-l"), "click", (e) => {
    track("copy", "link");
    W.B.salin(X.share.url, e.currentTarget);
  });
  W.on($("#salin-p"), "click", async (e) => {
    const button = e.currentTarget;
    const text = await fetch(`/api/briefings/${X.briefing}/markdown`)
      .then((r) => (r.ok ? r.text() : ""))
      .catch(() => "");
    if (text) {
      track("copy", "markdown");
      W.B.salin(text, button);
    }
  });
  /* On paper everything that is folded away opens. */
  let folded = [];
  W.on(window, "beforeprint", () => {
    folded = $$(".versi:not([open])");
    folded.forEach((d) => {
      d.open = true;
    });
  });
  W.on(window, "afterprint", () =>
    folded.forEach((d) => {
      d.open = false;
    }),
  );
}

/** The names of the chapters once more, at the left of a wide screen: the one being read is lit. */
function aside(W) {
  const S = W.Situs,
    { $, $$ } = S,
    root = document.documentElement,
    top = $(".garis-isi"),
    side = top.cloneNode(true),
    links = $$("a", side),
    chapters = links.map((a) => $(a.getAttribute("href")));
  side.className = "isi-kiri";
  side.setAttribute("aria-label", top.dataset.samping);
  $("#awal").after(side);
  W.atEnd(() => {
    side.remove();
    root.classList.remove("kiri-ada");
  });
  let Y = [],
    from = 0,
    to = 1e9,
    now = -1;
  S.saatUkur(() => {
    Y = chapters.map((c) => S.posisi(c).y);
    const p = S.posisi(top);
    from = p.y + p.h;
    /* What comes after the briefing isn't in the list. */
    to = S.posisi($("#briefing-lain")).y;
    now = -1;
  });
  S.atur(() => {
    const k = dibaca(Y, S.y, S.H);
    root.classList.toggle("kiri-ada", S.y > from - 40 && S.y + S.H * 0.66 < to);
    if (k === now) return;
    now = k;
    links.forEach((a, i) => (i === k ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  });
}

/** A flyer, or the poster, opens large in this page, with a button to keep it and one to pass it on. */
function flyers(W) {
  const { $, $$ } = W.Situs;
  /* Until its picture has come a flyer is a faint square with its name; if none comes, the name stands on paper. */
  $$(".flyer-p img").forEach((img) => {
    const failed = () => img.parentNode.classList.add("gagal");
    if (img.complete && img.currentSrc && !img.naturalWidth) failed();
    else W.on(img, "error", failed);
  });
  const dialog = $("#lihat");
  if (!dialog || !dialog.showModal) return;
  const picture = $("#l-gb"),
    name = $("#l-judul"),
    load = $("#l-unduh"),
    share = $("#l-bagi");
  let shown = null,
    step = null; // the phone's Back closes the flyer and not the briefing
  const failed = (yes) => {
    dialog.classList.toggle("gagal", yes);
    load.hidden = share.hidden = yes;
    if (yes) $(".tutup-l", dialog).focus();
  };
  $$(".flyer-p a, .poster-p a[data-nama]").forEach((a) => {
    a.setAttribute("aria-haspopup", "dialog");
    W.on(a, "click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      shown = a;
      const img = $("img", a);
      failed(false);
      /* The small one is here already: it stands in until the large one has come. */
      if (img?.naturalWidth) picture.src = img.currentSrc;
      else picture.removeAttribute("src");
      picture.alt = [a.dataset.nama, a.dataset.teks].filter(Boolean).join("\n\n");
      const large = new Image();
      large.onload = () => {
        if (shown === a) picture.src = large.src;
      };
      large.onerror = () => {
        if (shown === a) failed(true);
      };
      large.src = a.href;
      dialog.classList.toggle("tegak", "tegak" in a.dataset);
      name.textContent = $(".l-gb .kertas").textContent = a.dataset.nama;
      load.href = a.href;
      load.download = a.dataset.file;
      dialog.showModal();
      step = backCloses(window, close);
    });
  });
  const close = () => {
    step?.stop();
    step = null;
    dialog.close();
    shown?.focus({ preventScroll: true });
    shown = null;
  };
  W.atEnd(() => step?.stop());
  W.on($(".tutup-l", dialog), "click", () => step?.close());
  W.on(dialog, "click", (e) => {
    if (e.target === dialog || e.target.className === "l-isi") step?.close();
  });
  W.on(dialog, "cancel", (e) => {
    e.preventDefault();
    step?.close();
  });
  /* a browser may close it by itself at a second Escape */
  W.on(dialog, "close", () => step?.close());
  W.on(share, "click", async (e) => {
    const button = e.currentTarget,
      a = shown;
    if (!a) return;
    /* On a phone the picture itself goes along; elsewhere its address. */
    try {
      const file = new File([await (await fetch(a.href)).blob()], a.dataset.file, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: a.dataset.nama });
        return;
      }
    } catch (error) {
      if (error?.name === "AbortError") return;
    }
    W.B.bagi({ title: a.dataset.nama, text: a.dataset.nama, url: a.href }, button);
  });
}
