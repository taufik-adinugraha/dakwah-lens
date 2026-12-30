import { backCloses } from "@/lib/back-closes";

/* Words a second. Two is an easy pace for a video. */
const PACES = [1, 1.5, 2, 2.5, 3, 3.5, 4];

/* The script of a video that runs over the screen while one records: a count of three and it runs, pause, faster and
   slower, or pushed by hand. Space on the button starts, the arrows change the speed, Escape and the phone's Back end it. */
export function prompter(W) {
  const S = W.Situs,
    B = W.B,
    { $ } = S,
    { jepit } = W.Langit,
    D = document,
    pr = $(".prompter");
  if (!pr) return;
  const kata = W.data.reading.words,
    gb = $(".gerbong"),
    pj = $("#p-jalan"),
    hitung = $("#p-hitung"),
    banyak = gb.textContent.trim().split(/\s+/).length + gb.children.length - 1,
    /* pixels of text to one word */
    perKata = () => {
      const a = gb.firstElementChild,
        z = gb.lastElementChild;
      return (z.offsetTop + z.offsetHeight - a.offsetTop) / banyak;
    },
    lantai = () => gb.offsetHeight - innerHeight * 0.9,
    geser = () => {
      gb.style.transform = `translateY(${(-y).toFixed(1)}px)`;
    };
  let y = 0,
    laju = PACES.indexOf(2),
    piksel = 0,
    tunggu = 0,
    jalan = false,
    t0 = 0,
    id = 0,
    asal = null,
    langkah = null;
  const gerak = (t) => {
      const dt = Math.min(0.05, Math.max(0, t - t0) / 1000);
      t0 = t;
      y += piksel * dt;
      if (y >= lantai()) {
        y = lantai();
        henti();
      }
      geser();
      if (jalan) id = W.requestAnimationFrame(gerak);
    },
    henti = () => {
      jalan = false;
      cancelAnimationFrame(id);
      clearTimeout(tunggu);
      hitung.textContent = "";
      pj.textContent = y > 0 && y < lantai() - 2 ? kata.goOn : kata.begin;
    },
    lari = () => {
      hitung.textContent = "";
      piksel = PACES[laju] * perKata();
      t0 = performance.now();
      id = W.requestAnimationFrame(gerak);
    },
    /* time to look at the camera, also after a pause */
    sebut = (n) => {
      if (!n) return lari();
      hitung.textContent = n;
      tunggu = W.setTimeout(() => sebut(n - 1), 1000);
    },
    mulai = () => {
      if (y >= lantai() - 2) y = 0;
      geser();
      jalan = true;
      pj.textContent = kata.pause;
      sebut(3);
    };
  const tutup = () => {
      if (!langkah) return;
      langkah.stop();
      langkah = null;
      henti();
      pr.close();
      D.body.style.overflow = "";
      B.nyala(false);
      if (asal) asal.focus();
    },
    cepat = (d) => {
      laju = jepit(laju + d, 0, PACES.length - 1);
      piksel = PACES[laju] * perKata();
      $("#p-laju").textContent = kata.pace.replace("#", PACES[laju].toLocaleString(D.documentElement.lang));
      $("#p-lambat").setAttribute("aria-disabled", laju === 0);
      $("#p-cepat").setAttribute("aria-disabled", laju === PACES.length - 1);
    };
  W.atEnd(tutup);
  pr.style.touchAction = "none";
  W.on($("#rekam"), "click", (e) => {
    asal = e.currentTarget;
    pr.showModal();
    langkah = backCloses(window, tutup);
    y = 0;
    gb.style.transform = "";
    D.body.style.overflow = "hidden";
    B.nyala(true, null);
    henti();
    pj.focus();
  });
  W.on(pj, "click", () => (jalan ? henti() : mulai()));
  W.on($("#p-selesai"), "click", () => langkah?.close());
  W.on(pr, "cancel", (e) => {
    e.preventDefault();
    langkah?.close();
  });
  /* a browser may close it by itself at a second Escape */
  W.on(pr, "close", () => langkah?.close());
  W.on($("#p-cepat"), "click", () => cepat(1));
  W.on($("#p-lambat"), "click", () => cepat(-1));
  let dy = null;
  W.on(pr, "pointerdown", (e) => {
    if (!e.target.closest(".kendali")) dy = [e.clientY, y];
  });
  W.on(pr, "pointermove", (e) => {
    if (!dy) return;
    y = jepit(dy[1] - (e.clientY - dy[0]), 0, lantai());
    geser();
  });
  ["pointerup", "pointercancel"].forEach((n) =>
    W.on(pr, n, () => {
      dy = null;
    }),
  );
  W.on(
    pr,
    "wheel",
    (e) => {
      e.preventDefault();
      y = jepit(y + e.deltaY, 0, lantai());
      geser();
    },
    { passive: false },
  );
  W.on(pr, "keydown", (e) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    cepat(e.key === "ArrowUp" ? -1 : 1);
  });
}
