/* Semua video: a curved wall of covers around the visitor. Drag it, swipe it, wheel sideways, press the arrows, or let it
 * drift by itself. A series or a word brings what fits to the middle; the others go back into the haze. In the middle
 * stands what goes on for this visitor: a video half watched, then the next one (lib/next-video.ts), then the newest. */
import { halfWatched, nextVideos, watchedVideos } from "@/lib/next-video";
import { PROGRESS_KEYS } from "@/lib/progress";
import { videoRecord } from "@/lib/video-record";
import { ketik } from "@/sky/engine/ketik";
import { ikon } from "@/sky/engine/ikon";
import { showWatched } from "@/sky/films";

import { finds, ON_THE_LINE, ring } from "./data";

const RAD = Math.PI / 180;
/** Seconds the wall stands still after somebody moved it, and before it starts to drift. */
const REST = 8;

export function start(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    { jepit } = W.Langit,
    wall = $("#dinding");
  W.Ruang.pasang({
    rapat: [3.4, 5],
    awan: 0,
    bulanRendah: true,
    // at night the moon stands under the line, not behind the last cover
    bulanDi: (nm, tn, w, H) => (nm === "malam" && w >= 760 ? [w * 0.955, tn - H * 0.115] : null),
  });
  W.Ruang.tinta($$(".jaga > *"));
  if (!wall) return;
  ketik(W);
  ikon(W);
  const ul = $("ul", wall),
    q = $("#q"),
    empty = $("#kosong"),
    arrows = [$("#lalu"), $("#maju")],
    buttons = $$(".seri button"),
    { films, text, words: K } = W.data,
    fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => v[k]);
  const L = $$("li", ul).map((el, i) => {
    const id = el.dataset.f;
    return {
      el,
      a: $("a", el),
      id,
      film: films.find((f) => f.youtubeId === id),
      i,
      on: 1,
      k: 0,
      x: 0,
      y: 0,
      z: 0,
      yT: 0,
    };
  });

  let th = 0, // where the wall stands (degrees), and where it goes
    thT = 0,
    pace = 0,
    series = "",
    G = null,
    range = 1,
    drag = null,
    still = false,
    look = [0, 0],
    lookT = [0, 0],
    wait = REST - 3,
    aside = false,
    size = 1,
    sizeT = 1,
    keys = false, // somebody goes from cover to cover with the keyboard
    dragged = 0;

  /* ---------- what this browser has watched ---------- */
  let order = L;
  function watched() {
    let rec = {};
    try {
      rec = videoRecord(localStorage.getItem(PROGRESS_KEYS.videos));
    } catch {
      // blocked storage: nothing is known
    }
    const some = watchedVideos(films, rec).length > 0,
      half = some ? halfWatched(films, rec).slice(0, 1) : [],
      next = some ? nextVideos(films, rec).slice(0, 2 - half.length) : [],
      first = [...half, ...next].map((f) => f.youtubeId);
    order = [...L].sort(
      (a, b) =>
        (first.indexOf(b.id) >= 0) - (first.indexOf(a.id) >= 0) ||
        first.indexOf(a.id) - first.indexOf(b.id) ||
        a.i - b.i,
    );
    for (const o of L) showWatched(o.el, rec[o.id], K, next.some((f) => f.youtubeId === o.id) ? K.next : "");
  }

  /* ---------- which covers fit, and their places: the first in the middle, then to the right and the left in turn ---------- */
  const column = (n) => (n % 2 ? (n + 1) / 2 : -n / 2);
  function lay() {
    if (!G) return;
    const typed = q.value.trim(),
      fits = () => order.filter((o) => (!series || o.film.series === series) && (!typed || finds(text[o.id], typed)));
    let fit = fits();
    /* "nothing about this" has to be true of all videos: when only another series has it, the choice of series is let go */
    if (!fit.length && series && typed) {
      const chosen = series;
      series = "";
      fit = fits();
      if (!fit.length) series = chosen;
    }
    const s = fit.length,
      row = s <= (G.hp ? 3 : 6);
    for (const o of L) {
      const n = fit.indexOf(o);
      o.on = n < 0 ? 0 : 1;
      if (o.on) {
        const c = row ? column(n) - (s % 2 ? 0 : 0.5) : column(Math.floor(n / 2));
        o.k = c;
        o.yT = row ? 0 : (n % 2 ? 0.97 : -0.97) + (Math.abs(c) % 2 ? 0.055 : -0.055);
      }
      o.a.tabIndex = o.on ? 0 : -1;
      o.el.setAttribute("aria-hidden", String(!o.on));
    }
    sizeT = row && s ? jepit((G.seen * 1.6) / (s * G.step), 1, G.hp ? 1.25 : 1.75) : 1;
    range = ring(row ? s : Math.ceil(s / 2), G.step * sizeT, G.seen);
    if (!range) thT = th = 0;
    const said = s
      ? typed || series
        ? fill(K.found, { count: s })
        : ""
      : typed
        ? fill(K.nothing, { q: typed })
        : K.nothing_series;
    if (empty.textContent !== said) empty.textContent = said;
    empty.classList.toggle("sr", s > 0);
    buttons.forEach((b, k) => {
      const f = b.dataset.s === series;
      b.setAttribute("aria-pressed", String(f));
      icons[k].classList.toggle("pilih", f);
    });
    aside = !!typed || s < 2; // what somebody looked for stays in front until they move it
    arrows.forEach((b) => (b.disabled = !range));
    /* the keyboard goes round the wall in one direction: from the middle to the right, and on from the left end */
    if (!wall.contains(document.activeElement)) {
      const turn = (o) => (o.on ? (o.k < 0 ? o.k + 1000 : o.k) : 2000 + o.i),
        list = [...L].sort((a, b) => turn(a) - turn(b) || a.yT - b.yT);
      if (list.some((o, n) => ul.children[n] !== o.el)) ul.append(...list.map((o) => o.el));
    }
    S.minta(1);
  }

  /* ---------- five series, five pictures on one line; on a laptop the line goes on under the search field ---------- */
  const group = $(".ikon"),
    icons = buttons.map(() => group.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "path")));
  S.saatUkur(() => {
    const w = S.W,
      hp = w < 760,
      sk = hp ? 0.66 : 0.9,
      y = hp ? 46 : 66,
      el = $(".seri"),
      cw = hp ? 0 : Math.min(300, w * 0.22),
      lk = hp ? (w - 16) / 5 : Math.min(168, (w * 0.92 - cw - 90) / 5),
      x0 = hp ? lk / 2 + 3 : (w - lk * 5 - cw - 40) / 2 + lk / 2,
      f = (v) => v.toFixed(1);
    let d = `M-10 ${y}`;
    ON_THE_LINE.forEach((name, k) => {
      const x = x0 + k * lk;
      buttons[k].style.setProperty("--x", f(x));
      icons[k].setAttribute("d", "M" + W.Ikon.d(name, x, y, sk));
      d += `H${f(x - W.Ikon.w(name, sk))}M${f(x + W.Ikon.w(name, sk))} ${y}`;
    });
    d += `H${w + 10}`;
    $(".garis", el).setAttribute("d", d);
    el.style.setProperty("--lk", f(lk));
    const b = $(".bawah-dinding");
    b.style.setProperty("--cx", f(x0 + lk * 4.5 + 46));
    b.style.setProperty("--cw", f(cw));
  });
  buttons.forEach((b, k) => {
    const point = (v) => icons[k].classList.toggle("tunjuk", v && b.getAttribute("aria-pressed") !== "true");
    W.on(b, "pointerenter", (e) => e.pointerType === "mouse" && point(true));
    W.on(b, "pointerleave", () => point(false));
    W.on(b, "focus", () => b.matches(":focus-visible") && point(true));
    W.on(b, "blur", () => point(false));
    W.on(b, "click", () => {
      series = series === b.dataset.s ? "" : b.dataset.s;
      middle();
    });
  });

  S.saatUkur(() => {
    const w = S.W,
      sw =
        parseFloat(getComputedStyle(ul).getPropertyValue("--lebar-f")) ||
        L.find((o) => o.el.offsetWidth).el.offsetWidth,
      hp = w < 760,
      d = hp ? w * 1.5 : Math.max(900, w * 0.8),
      R = d * 1.02;
    G = {
      sw,
      d,
      R,
      step: (sw * (hp ? 1.13 : 1.22)) / R / RAD,
      seen: Math.atan((w * 0.5) / d) / RAD + 9,
      hp,
    };
    wall.style.setProperty("--pd", d.toFixed(0) + "px");
    lay();
  });

  const wrap = (a, r) => (r ? ((((a + r / 2) % r) + r) % r) - r / 2 : a);
  S.atur((o, _, step) => {
    if (!G || S.y >= S.H * 0.95) return;
    const dt = Math.min(0.05, step || 0.016);
    let more = false;
    if (Math.abs(sizeT - size) > 0.002) {
      size = TENANG ? sizeT : size + (sizeT - size) * (1 - Math.exp(-dt * 4.6));
      more = true;
    }
    if (!drag) {
      if (Math.abs(pace) > 0.05) {
        thT += pace * dt;
        pace *= Math.exp(-dt * 2.6);
        more = true;
      } else if (range && !TENANG && !still && !aside && !keys) {
        if (wait > 0) wait -= dt;
        else thT += dt * 0.85;
        more = true;
      }
    }
    const u = TENANG ? 1 : 1 - Math.exp(-dt * (drag ? 26 : 7)),
      v = TENANG ? 1 : 1 - Math.exp(-dt * 4.6);
    th += (thT - th) * u;
    if (Math.abs(thT - th) > 0.01) more = true;
    look[0] += (lookT[0] - look[0]) * v;
    look[1] += (lookT[1] - look[1]) * v;
    if (Math.abs(lookT[0] - look[0]) + Math.abs(lookT[1] - look[1]) > 0.004) more = true;
    ul.style.transform = `translateZ(${G.d.toFixed(0)}px) rotateX(${(look[1] * -1.6).toFixed(2)}deg) rotateY(${(look[0] * 1.8).toFixed(2)}deg)`;
    for (const c of L) {
      const a = wrap(c.k * G.step * size + th, range),
        zT = c.on ? 0 : 1;
      if (!c.there) {
        c.z = zT;
        c.y = c.yT;
        c.x = a;
        c.there = true;
        c.at = c.k;
      } else {
        c.z += (zT - c.z) * v;
        c.y += (c.yT - c.y) * v;
        /* a new place on the wall: it glides there from where it was */
        if (c.at !== c.k) {
          c.at = c.k;
          c.from = c.x - a;
        }
      }
      if (c.from) {
        c.from *= 1 - v;
        if (Math.abs(c.from) < 0.05) c.from = 0;
        else more = true;
      }
      if (Math.abs(zT - c.z) + Math.abs(c.yT - c.y) > 0.004) more = true;
      c.x = a;
      const A = a + (c.from || 0),
        al = 1 - c.z,
        seen = al > 0.02 && Math.abs(A) < G.seen + 8,
        shown = seen || (keys && c.on === 1);
      if (c.shown !== shown) {
        c.shown = shown;
        c.el.style.display = shown ? "block" : "none"; // a cover that is not shown is not loaded either
      }
      if (!shown) continue;
      const breath = TENANG ? 0 : Math.sin(o.t * 0.55 + c.i * 1.7) * 0.022;
      c.el.style.transform = `rotateY(${(-A).toFixed(3)}deg) translate3d(0,${((c.y + breath) * G.sw * 0.965).toFixed(1)}px,${(-G.R - c.z * G.R * 0.7).toFixed(1)}px) scale(${size.toFixed(3)})`;
      c.el.style.opacity = seen ? al.toFixed(2) : "0";
    }
    wall.classList.add("tata");
    if (more) o.lagi = true;
  });

  /* ---------- moving the wall ---------- */
  const degrees = (px) => px / G.d / RAD,
    rest = () => (wait = REST);
  function middle() {
    th = thT = 0;
    rest();
    lay();
    /* back from a video, the wall stands as it was left */
    const p = new URLSearchParams(location.search);
    for (const [k, v] of [
      ["seri", series],
      ["q", q.value.trim()],
    ])
      if (v) p.set(k, v);
      else p.delete(k);
    history.replaceState(history.state, "", location.pathname + (p.size ? `?${p}` : ""));
  }
  W.on(wall, "pointerdown", (e) => {
    if (e.button) return;
    keys = false;
    drag = { x: e.clientX, from: thT, far: 0, lx: e.clientX, lt: performance.now(), v: 0 };
    pace = 0;
    rest();
  });
  W.on(
    window,
    "pointermove",
    (e) => {
      if (!G) return;
      if (!G.hp) {
        lookT = [(e.clientX / S.W - 0.5) * 2, (e.clientY / S.H - 0.5) * 2];
        S.minta(1);
      }
      if (!drag) return;
      const dx = e.clientX - drag.x;
      drag.far = Math.max(drag.far, Math.abs(dx));
      if (drag.far <= 5) return;
      wall.classList.add("tarik");
      if (range) thT = drag.from + degrees(dx);
      const n = performance.now();
      if (n - drag.lt > 8) {
        drag.v = (degrees(e.clientX - drag.lx) / (n - drag.lt)) * 1000;
        drag.lx = e.clientX;
        drag.lt = n;
      }
      S.minta(1);
    },
    { passive: true },
  );
  for (const n of ["pointerup", "pointercancel"])
    W.on(window, n, () => {
      if (!drag) return;
      if (drag.far > 5) {
        dragged = performance.now();
        if (range && performance.now() - drag.lt < 90) pace = jepit(drag.v, -70, 70);
      }
      wall.classList.remove("tarik");
      drag = null;
      S.minta(1);
    });
  const shift = (k) => {
    if (!range) return;
    rest();
    pace = 0;
    thT -= k * G.step * sizeT * (G.hp ? 2 : 3);
    S.minta(1);
  };
  arrows.forEach((b, i) => W.on(b, "click", () => shift(i ? 1 : -1)));
  W.on(
    wall,
    "wheel",
    (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !range) return;
      e.preventDefault();
      rest();
      thT -= degrees(e.deltaX);
      S.minta(1);
    },
    { passive: false },
  );
  W.on(wall, "pointerover", (e) => {
    still = e.pointerType === "mouse" && !!e.target.closest("li");
  });
  W.on(wall, "pointerleave", () => {
    still = false;
  });
  W.on(window, "keydown", (e) => {
    if (S.y > S.H * 0.6 || e.target === q || e.metaKey || e.ctrlKey || e.altKey) return;
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    shift(d);
  });
  for (const c of L) {
    W.on(c.a, "focus", () => {
      if (!c.a.matches(":focus-visible")) return;
      keys = true;
      if (range) {
        const a = wrap(c.k * G.step * sizeT + thT, range);
        if (Math.abs(a) > G.seen * 0.6) thT -= a;
      }
      wall.scrollLeft = wall.scrollTop = 0;
      S.minta(1);
    });
    /* the cover comes forward, then its page opens */
    W.on(c.a, "click", (e) => {
      if (performance.now() - dragged < 60) return e.preventDefault();
      if (TENANG || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      e.preventDefault();
      c.el.classList.add("buka");
      c.a.style.viewTransitionName = "sampul";
      W.setTimeout(() => location.assign(c.a.href), 260);
    });
  }
  W.on(wall, "focusout", (e) => {
    if (!wall.contains(e.relatedTarget)) keys = false;
  });
  const again = () => {
    for (const c of L) {
      c.el.classList.remove("buka");
      c.a.style.viewTransitionName = "";
    }
    watched();
    lay();
  };
  W.on(window, "pageshow", again);
  W.on(window, "storage", again);
  W.on(q, "input", middle);
  W.on($("#cari"), "submit", (e) => {
    e.preventDefault();
    q.blur();
  });

  const asked = new URLSearchParams(location.search);
  if (ON_THE_LINE.includes(asked.get("seri"))) series = asked.get("seri");
  if (asked.get("q")) q.value = asked.get("q");
  watched();
  lay();
}
