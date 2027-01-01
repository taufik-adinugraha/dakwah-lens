/**
 * The themes of the week as objects, and nine drawings made of one line of light: a click on an object brings it to
 * the middle, a click on a drawing opens that material. What is said comes from the plain lists in the page
 * (`.isi-tema`). The places are computed here; the rest is css.
 */
export function stage(W, { onTheme }) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    D = document,
    NS = "http://www.w3.org/2000/svg",
    front = $("#awal"),
    tata = $(".tata");
  if (!tata) {
    onTheme(null);
    return;
  }

  const objects = $$(".tema .benda"),
    kinds = $$(".jenis a"),
    items = $$(".jenis li"),
    shown = $(".papar"),
    title = $("#nama"),
    button = $("#buka"),
    scroll = $("#lembar"),
    quote = $("#kutip"),
    KINDS = kinds.map((a) => a.dataset.u);
  const themes = objects.map((a) => ({
    slug: a.dataset.s,
    name: a.dataset.nama,
    href: a.getAttribute("href"),
    posts: +a.dataset.n || 0,
    tone: a.dataset.nada ? a.dataset.nada.split(",").map(Number) : null,
    threads: a.dataset.benang || "",
    whole: a.dataset.lengkap,
    pieces: Object.fromEntries(
      $$(".isi-tema a", a.parentElement).map((p) => [
        p.dataset.u,
        { href: p.getAttribute("href"), title: $("span", p), opening: p.dataset.buka || "" },
      ]),
    ),
  }));
  const N = themes.length;

  const kept = () => {
      try {
        return localStorage.getItem("bahan-untuk");
      } catch {
        return null;
      }
    },
    keep = (kind) => {
      try {
        localStorage.setItem("bahan-untuk", kind);
      } catch {
        /* private window */
      }
    };
  const asked = new URLSearchParams(location.search),
    known = (kind) => (KINDS.includes(kind) ? kind : null),
    /* the theme of the week's khutbah, kultum or story, when the reader comes back for that */
    begin = Object.fromEntries(tata.dataset.mulai.split(",").map((s) => s.split(":")));
  let kind = known(asked.get("untuk")) || known(kept()) || KINDS[0],
    now = themes.findIndex((t) => t.slug === asked.get("tema")),
    G = null;
  if (now < 0) now = +(begin[kind] ?? 0) || 0;

  /** The material to show: the kind chosen, or the first this theme has. */
  const piece = () => {
    const has = themes[now].pieces;
    const k = has[kind] ? kind : KINDS.find((u) => has[u]);
    return k ? { kind: k, ...has[k] } : null;
  };

  /* The others sit left and right, far away and small, always in the same order, so the eye finds the last one again. */
  function place() {
    if (!G) return;
    const rest = themes.map((_, k) => k).filter((k) => k !== now);
    if (S.W < 760 && rest.length) {
      // On a phone: the same space between their names, and none touches the edge.
      const wide = rest.map((k) => Math.max(62, $("b", objects[k]).offsetWidth)),
        used = wide.reduce((a, b) => a + b, 0),
        gap = rest.length > 1 ? Math.min(40, (S.W - 26 - used) / (rest.length - 1)) : 0,
        tight = rest.length > 1 && gap < 9; // large letters: every second name stands one line lower
      let x = (S.W - used - gap * (rest.length - 1)) / 2;
      wide.forEach((l, n) => {
        G[n][0] = x + l / 2 - S.W / 2;
        x += l + gap;
      });
      if (tight) {
        const a = 13 + wide[0] / 2,
          z = S.W - 13 - wide.at(-1) / 2;
        wide.forEach((_, n) => (G[n][0] = a + ((z - a) * n) / (wide.length - 1) - S.W / 2));
      }
      rest.forEach((k, n) => objects[k].style.setProperty("--tn", tight && n % 2 ? 1 : 0));
    }
    objects.forEach((b, k) => {
      const p = k === now ? [0, 0, 1] : G[rest.indexOf(k)];
      b.style.setProperty("--x", p[0].toFixed(1));
      b.style.setProperty("--y", p[1].toFixed(1));
      b.style.setProperty("--k", p[2].toFixed(3));
      if (k === now) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    });
  }

  const drawings = kinds.map(() => {
    const p = D.createElementNS(NS, "path");
    $(".tata .ikon").append(p);
    return p;
  });

  /* The line enters the first drawing and goes from one to the next without a break. Wide screen: it hangs in front of
     the object, then turns behind it. Phone: two rows, down on the right. */
  S.saatUkur(() => {
    const w = S.W,
      H = front.offsetTop + front.offsetHeight,
      hp = w < 760,
      low = hp && H < 720,
      s = objects[0].offsetWidth,
      X = w / 2,
      sk = hp ? 0.68 : Math.min(0.94, Math.max(0.8, w / 1500));
    const cy = hp ? (low ? 150 : 172 + Math.max(0, (H - 760) * 0.1)) + s / 2 : 66 + s / 2 + H * 0.03,
      y1 = hp ? cy + s / 2 + (low ? 46 : 54) : cy + s / 2 + 58 + H * 0.035,
      down = low ? 72 : 82,
      dx = hp ? w * 0.2 : Math.min(Math.max(w * 0.083, 74), 128),
      bow = Math.min(84, H * 0.09);
    const M = N - 1;
    G = hp
      ? Array.from({ length: M }, (_, n) => [
          (M > 1 ? -0.372 + (0.744 * n) / (M - 1) : 0) * w,
          (low ? 100 : 114) - cy,
          62 / s,
        ])
      : ({ 1: [2], 2: [1, 2], 3: [0, 1, 2] }[M] ?? [0, 1, 2, 3])
          .map(
            (n) =>
              [
                [-0.442, 0.0],
                [-0.262, -0.2],
                [0.262, -0.2],
                [0.442, 0.0],
              ][n],
          )
          .map(([x, y]) => [
            Math.sign(x) * Math.min(Math.abs(x) * w, X - 66 - (Math.abs(x) < 0.4 ? w * 0.16 : 0)),
            y * s,
            Math.min(0.42, Math.min(112, w * 0.115) / s),
          ]);
    tata.style.setProperty("--cy", cy.toFixed(1));
    if (!kinds.length) {
      front.style.setProperty("--bawah-lintas", (cy + s / 2 + 58).toFixed(0));
      place();
      return;
    }

    const T = KINDS.map((_, k) =>
      hp
        ? k < 5
          ? [w * (0.1 + 0.2 * k), y1, 0]
          : [w * (0.2 + 0.2 * (k - 5)), y1 + down, 1]
        : [X + (k - 4) * dx, y1 - bow * Math.pow((k - 4) / 4, 2), 0],
    );
    tata.style.setProperty("--lk", Math.round(hp ? w * 0.2 : dx));
    tata.style.setProperty("--ti", Math.round(62 * sk + 6));
    T.forEach(([x, y], k) => {
      items[k].style.setProperty("--x", (x - X).toFixed(1));
      items[k].style.setProperty("--y", y.toFixed(1));
    });
    const half = (k) => W.Ikon.w(KINDS[k], sk),
      f = (v) => v.toFixed(1),
      order = hp ? [0, 1, 2, 3, 4, 8, 7, 6, 5] : KINDS.map((_, k) => k);
    let line = "",
      whole = "",
      a;
    const add = (c, x, y) => {
        line += `M${f(a[0])} ${f(a[1])}` + c;
        whole += c;
        a = [x, y];
      },
      to = (x, y) => {
        const u = (x - a[0]) * 0.5;
        add(`C${f(a[0] + u)} ${f(a[1])} ${f(x - u)} ${f(y)} ${f(x)} ${f(y)}`, x, y);
      };
    const rx = 4 * dx + half(8) + dx * 0.52,
      ym = T[0][1] - 46;
    a = hp ? [-12, y1] : [X - rx, ym];
    whole = `M${f(a[0])} ${f(a[1])}`;
    order.forEach((k, n) => {
      const [x, y, back] = T[k],
        dir = back ? -1 : 1,
        x0 = x - dir * half(k);
      if (!hp && !n) add(`C${f(a[0])} ${f(y - 6)} ${f(x0 - 34)} ${f(y)} ${f(x0)} ${f(y)}`, x0, y);
      else if (hp && n === 5)
        add(`C${f(a[0] + 30)} ${f(a[1])} ${f(a[0] + 30)} ${f(y)} ${f(a[0] - 6)} ${f(y)}L${f(x0)} ${f(y)}`, x0, y);
      else to(x0, y);
      const d = W.Ikon.d(KINDS[k], x, y, sk, !!back);
      drawings[k].setAttribute("d", "M" + d);
      whole += "L" + d;
      a = [x + dir * half(k), y];
    });
    if (hp) to(-12, a[1]);
    else add(`C${f(a[0] + 34)} ${f(a[1])} ${f(X + rx)} ${f(a[1] - 6)} ${f(X + rx)} ${f(ym)}`, X + rx, ym);
    $(".tata .depan .garis").setAttribute("d", line);
    $(".tata .lari").setAttribute("d", whole);
    $(".tata .belakang .garis").setAttribute(
      "d",
      hp ? "" : `M${f(X - rx)} ${f(ym)}A${f(rx)} ${f(ym - (cy - s * 0.34))} 0 0 1 ${f(X + rx)} ${f(ym)}`,
    );
    front.style.setProperty("--bawah-lintas", (y1 + (hp ? down + (low ? 36 : 44) : 58)).toFixed(0));
    place();
  });

  kinds.forEach((b, k) => {
    const lit = (v) => () => drawings[k].classList.toggle("tunjuk", v && !b.hasAttribute("aria-current"));
    W.on(b, "pointerenter", (e) => {
      if (e.pointerType === "mouse") lit(true)();
    });
    W.on(b, "pointerleave", lit(false));
    W.on(b, "focus", () => {
      if (b.matches(":focus-visible")) lit(true)();
    });
    W.on(b, "blur", lit(false));
  });

  /* a bright dot runs along the whole line after a choice, and now and then */
  const run = () => {
    const path = $(".tata .lari");
    if (TENANG || D.hidden || S.y > S.H * 0.7 || !path.animate) return;
    path.animate(
      [
        { strokeDashoffset: 26, opacity: 0 },
        { opacity: 0.95, offset: 0.05 },
        { opacity: 0.95, offset: 0.95 },
        { strokeDashoffset: -1000, opacity: 0 },
      ],
      { duration: 2600, easing: "linear" },
    );
  };
  W.setInterval(run, 9000);
  W.setTimeout(run, 1500);

  /** The choice stands in the address, so it can be shared, and comes back after "Back". */
  const remember = (k) => {
    keep(k);
    const p = new URL(location.href);
    p.searchParams.set("tema", themes[now].slug);
    p.searchParams.set("untuk", k);
    history.replaceState(history.state, "", p);
  };

  /** Puts the chosen theme and material on the page. `how`: undefined at the start, "look" while hovering. */
  function set(how) {
    const t = themes[now],
      p = piece();
    const write = () => {
      if (p) {
        // The title as the server broke it into lines (Title.tsx).
        if (p.title.textContent) title.replaceChildren(...[...p.title.childNodes].map((n) => n.cloneNode(true)));
        else title.textContent = t.whole;
        button.href = p.href;
        button.textContent = kinds[KINDS.indexOf(p.kind)].dataset.tombol;
      } else {
        title.textContent = t.whole;
        button.href = t.href;
        button.textContent = shown.dataset.tombol;
      }
      if (scroll) {
        // A material that has no first words keeps the scroll as it was, and what it leads to.
        if (p?.opening) {
          quote.textContent = p.opening;
          scroll.href = p.href;
          scroll.setAttribute("aria-label", `${button.textContent}: ${title.textContent}`);
        }
      }
      shown.classList.remove("ganti");
    };
    kinds.forEach((b, k) => {
      const mine = t.pieces[KINDS[k]],
        on = p?.kind === KINDS[k];
      if (on) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
      if (mine) b.href = mine.href;
      else b.removeAttribute("href");
      b.parentElement.classList.toggle("tiada", !mine);
      drawings[k].classList.toggle("tiada", !mine);
      drawings[k].classList.toggle("pilih", on);
      if (on) drawings[k].classList.remove("tunjuk");
    });
    place();
    // The light behind it grows with how much is said about it.
    if (t.posts)
      objects[now].style.setProperty(
        "--ramai",
        Math.min(1.24, Math.max(0.8, 0.86 + (0.3 * Math.log10(t.posts / 40)) / 1.8)).toFixed(2),
      );
    onTheme(t);
    if (!how || TENANG) write();
    else {
      shown.classList.add("ganti");
      W.setTimeout(write, 190);
    }
    if (!how || how === "look") return;
    run();
    remember(kind);
  }

  const turn = (by) => {
    if (N < 2) return;
    now = (now + by + N) % N;
    set("turn");
  };
  let swiping = false;
  objects.forEach((b, k) =>
    W.on(b, "click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (swiping) return;
      if (k === now) {
        remember(kind);
        location.href = button.href;
        return;
      }
      now = k;
      set("turn");
    }),
  );
  /* One click opens the material. With a mouse over it, or the keyboard on it, its title stands in the middle first. The
     choice is remembered, so coming back lands on the same drawing. */
  kinds.forEach((b) => {
    let soon;
    const look = () => {
      if (b.dataset.u !== kind && b.hasAttribute("href")) {
        kind = b.dataset.u;
        set("look");
      }
    };
    W.on(b, "pointerenter", (e) => {
      if (e.pointerType === "mouse") soon = W.setTimeout(look, 90);
    });
    W.on(b, "pointerleave", () => clearTimeout(soon));
    W.on(b, "focus", () => {
      if (b.matches(":focus-visible")) look();
    });
    W.on(b, "click", (e) => {
      if (swiping) e.preventDefault();
      else if (b.hasAttribute("href")) remember(b.dataset.u);
    });
  });
  /* Back from a material: the browser shows the page as it was left, so the one just read is lit now. */
  W.on(window, "pageshow", (e) => {
    const read = e.persisted && known(new URLSearchParams(location.search).get("untuk"));
    if (!read || read === kind) return;
    kind = read;
    set("look");
  });

  /* a finger to the side: the next theme */
  let x0 = null,
    y0 = 0;
  W.on(tata, "pointerdown", (e) => {
    x0 = e.pointerType === "mouse" ? null : e.clientX;
    y0 = e.clientY;
    swiping = false;
  });
  W.on(window, "pointerup", (e) => {
    if (x0 === null) return;
    const d = e.clientX - x0;
    if (Math.abs(d) > 44 && Math.abs(d) > 1.5 * Math.abs(e.clientY - y0)) {
      swiping = true;
      W.setTimeout(() => {
        swiping = false;
      }, 80);
      turn(d < 0 ? 1 : -1);
    }
    x0 = null;
  });
  tata.style.touchAction = "pan-y";
  W.on(window, "keydown", (e) => {
    if (S.y > S.H * 0.5 || e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input,textarea,select")) return;
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || N < 2) return;
    e.preventDefault();
    turn(d);
  });
  set();
}
