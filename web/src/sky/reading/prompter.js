/* The script of a video that runs over the screen while one records: start and pause, faster and slower, or pushed by
   hand. Space on the button starts, the arrows change the speed, Escape ends. */
export function prompter(W) {
  const S = W.Situs,
    B = W.B,
    { $, $$ } = S,
    { jepit } = W.Langit,
    D = document,
    pr = $(".prompter");
  if (!pr) return;
  const kata = W.data.reading.words,
    gb = $(".gerbong"),
    pj = $("#p-jalan"),
    lantai = () => gb.offsetHeight - innerHeight * 0.9,
    geser = () => {
      gb.style.transform = `translateY(${(-y).toFixed(1)}px)`;
    };
  let y = 0,
    laju = 46,
    jalan = false,
    t0 = 0,
    id = 0,
    asal = null;
  const gerak = (t) => {
      const dt = Math.min(0.05, Math.max(0, t - t0) / 1000);
      t0 = t;
      y += laju * dt;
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
      pj.textContent = y > 0 && y < lantai() - 2 ? kata.goOn : kata.begin;
    },
    mulai = () => {
      if (y >= lantai() - 2) y = 0;
      jalan = true;
      pj.textContent = kata.pause;
      t0 = performance.now();
      id = W.requestAnimationFrame(gerak);
    };
  const tutup = () => {
      henti();
      pr.hidden = true;
      D.body.style.overflow = "";
      B.nyala(false);
      if (asal) asal.focus();
    },
    cepat = (f) => {
      laju = jepit(laju * f, 14, 190);
    };
  W.atEnd(() => {
    D.body.style.overflow = "";
  });
  pr.style.touchAction = "none";
  W.on($("#rekam"), "click", (e) => {
    asal = e.currentTarget;
    pr.hidden = false;
    y = 0;
    gb.style.transform = "";
    D.body.style.overflow = "hidden";
    B.nyala(true, null);
    henti();
    pj.focus();
  });
  W.on(pj, "click", () => (jalan ? henti() : mulai()));
  W.on($("#p-selesai"), "click", tutup);
  W.on($("#p-cepat"), "click", () => cepat(1.25));
  W.on($("#p-lambat"), "click", () => cepat(0.8));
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
    if (e.key === "Escape") tutup();
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      cepat(e.key === "ArrowUp" ? 0.8 : 1.25);
    } else if (e.key === "Tab") {
      const b = $$("button", pr),
        i = b.indexOf(D.activeElement);
      e.preventDefault();
      b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus();
    }
  });
}
