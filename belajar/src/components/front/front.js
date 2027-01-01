/* The front page of Belajar, once the sky runs (src/sky/engine/start.js calls `start`): the three things that
 * come to the middle, the line of the seven ayat, the ten words that sound and light up, the jar and its
 * graph, and the tree. What this browser knows is read from the lessons' own notes (known.ts). */
import { grafik } from "@/sky/engine/grafik";
import { backStaysHere } from "@/sky/lib/step-back";

import { ayahStates, ayahToOffer, hear, heardWords, knownWords, passedBatches } from "./known";
import { nextBatch, batchOrder, parseBatchId } from "@/lib/kosakata-path-core";
import { SIZE_KEY, stepOf } from "@/lib/textSize";
import { pieces } from "./pieces";

const CHOSEN_KEY = "belajar:v1:depan-benda";
const OPENED_KEY = "belajar:v1:depan-konsep";
const FADE = 190;

export function start(W) {
  grafik(W);
  const S = W.Situs,
    GF = W.Grafik,
    { $, $$, TENANG } = S,
    D = document,
    { t, words, levels, total, batches, ayat, path, scale } = W.data;
  const store = storage();
  const read = (key) => {
    try {
      return store?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      store?.setItem(key, value);
    } catch {
      // Blocked storage: it holds until the page is left.
    }
  };
  /* a text goes out, changes, and comes back */
  const swap = (el, change, atOnce) => {
    if (atOnce || TENANG) return change();
    el.classList.add("ganti");
    W.setTimeout(() => {
      change();
      el.classList.remove("ganti");
    }, FADE);
  };
  /* a text, its hyphenated words never cut at the end of a line (Whole.tsx) */
  const whole = (words_) =>
    pieces(words_).map((piece, i) => {
      if (i % 2 === 0) return piece;
      const word = D.createElement("span");
      word.className = "u";
      word.textContent = piece;
      return word;
    });
  const say = (el, words_) => el.replaceChildren(...whole(words_));
  /* a link that only shows something here: a button, as long as this script runs */
  const asButton = (a, press) => {
    a.setAttribute("role", "button");
    W.atEnd(() => ["role", "aria-pressed"].forEach((name) => a.removeAttribute(name)));
    W.on(a, "click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      press();
    });
    W.on(a, "keydown", (e) => {
      if (e.key !== " ") return;
      e.preventDefault();
      press();
    });
  };

  W.Ruang.pasang({ rapat: [2.2, 2.6], awan: 1, bulanRendah: true });
  W.on($(".balik"), "click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || !backStaysHere(window)) return;
    e.preventDefault();
    history.back();
  });

  /* ---------- where this reader is ---------- */
  const states = ayahStates(store, ayat),
    offer = ayahToOffer(states),
    ayahButton = (i) => (states[i] === "begun" ? t.continueAyah : t.startAyah).replace("#", String(ayat[i].n));
  const stars = $$(".gugus a"),
    firstAyah = stars.length - ayat.length; /* the star before the first ayah is the introduction */
  states.forEach((s, i) => {
    stars[i + firstAyah].dataset.b = ayahButton(i);
    if (s === "done") stars[i + firstAyah].classList.add("selesai");
  });

  /* ---------- the three things ---------- */
  const things = $$(".benda-b"),
    board = $(".papar"),
    line = $("#nama"),
    open = $("#buka"),
    keys = things.map((b) => b.dataset.k);
  const q0 = things[keys.indexOf("quran")];
  q0.dataset.u = stars[offer + firstAyah].getAttribute("href");
  q0.dataset.cta = ayahButton(offer);
  let now = 0,
    swiped = false;
  const choose = (i, atOnce) => {
    const n = things.length;
    now = (i + n) % n;
    things.forEach((b, k) => {
      const d = (k - now + n) % n;
      b.dataset.p = d === 2 ? -1 : d;
      b.setAttribute("aria-pressed", String(!d));
    });
    const { line: words_, cta, u } = things[now].dataset;
    swap(
      board,
      () => {
        say(line, words_);
        open.textContent = cta;
        open.href = u;
      },
      atOnce,
    );
    if (!atOnce) write(CHOSEN_KEY, keys[now]);
  };
  things.forEach((b, k) =>
    asButton(b, () => {
      if (swiped) return;
      if (k === now) location.href = b.dataset.u;
      else choose(k);
    }),
  );
  {
    const sky = $(".tiga-benda");
    let from = null;
    sky.style.touchAction = "pan-y";
    W.on(sky, "pointerdown", (e) => {
      from = e.pointerType === "mouse" ? null : [e.clientX, e.clientY];
    });
    W.on(window, "pointercancel", () => {
      from = null;
    });
    W.on(window, "pointerup", (e) => {
      if (!from) return;
      const [dx, dy] = [e.clientX - from[0], e.clientY - from[1]];
      from = null;
      if (Math.abs(dx) < 44 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      swiped = true;
      W.setTimeout(() => {
        swiped = false;
      }, 80);
      choose(now + (dx < 0 ? 1 : -1));
    });
  }
  W.on(window, "keydown", (e) => {
    if (S.y > S.H * 0.5 || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    choose(now + step);
  });
  choose(Math.max(0, keys.indexOf(read(CHOSEN_KEY))), true);

  /* ---------- the seven ayat, and the introduction before them ---------- */
  const row = $("#gugus"),
    spots = $$("li", row),
    drawing = $(".garis-bintang"),
    [thread, light] = $$("path", drawing),
    verse = $("#ayat-besar"),
    ar = $("#ay-ar"),
    text = $("#ay-t"),
    go = $("#ay-b");
  /* the ayah as large as fits, three lines at most */
  const fit = () => {
    const phone = S.W < 760,
      most = phone ? 215 : Math.min(262, S.H * 0.34);
    let size = phone ? 40 : 66;
    ar.style.fontSize = `${size}px`;
    for (let i = 0; i < 14 && ar.offsetHeight > most; i++) {
      size *= 0.93;
      ar.style.fontSize = `${size.toFixed(1)}px`;
    }
  };
  S.saatUkur(() => {
    const w = S.W,
      phone = w < 760,
      n = stars.length,
      reach = Math.min(w * 0.86, 1180),
      half = Math.ceil(n / 2);
    /* a computer: one waving line. A phone: two rows, the thread turns round behind the edge */
    const at = stars.map((_, i) => {
      if (phone) {
        const row2 = i >= half,
          k = row2 ? i - half : i,
          gap = 0.72 / (half - 1);
        return [w * (row2 ? 0.14 + gap * k : 0.86 - gap * k), (row2 ? 138 : 44) + (k % 2) * 14];
      }
      const u = i / (n - 1);
      return [w / 2 + reach / 2 - u * reach, 92 + Math.sin(u * 7.4 + 0.6) * 34 - Math.sin(u * Math.PI) * 14];
    });
    row.style.setProperty("--gh", phone ? 206 : 180);
    at.forEach(([x, y], i) => {
      spots[i].style.setProperty("--x", x.toFixed(1));
      spots[i].style.setProperty("--y", y.toFixed(1));
    });
    const f = (v) => v.toFixed(1),
      r = phone ? 23 : 26;
    let pieces = `M${f(w + 10)} ${f(at[0][1] - 8)}L${f(at[0][0] + r)} ${f(at[0][1])}`,
      whole = `M${f(at[0][0])} ${f(at[0][1])}`;
    for (let i = 1; i < n; i++) {
      const [ax, ay] = at[i - 1],
        [bx, by] = at[i];
      if (phone && i === half) {
        pieces += `M${f(ax - r)} ${f(ay)}C-14 ${f(ay + 6)} -14 ${f(by - 6)} ${f(bx - r)} ${f(by)}`;
        whole += `C-24 ${f(ay + 6)} -24 ${f(by - 6)} ${f(bx)} ${f(by)}`;
        continue;
      }
      const long = Math.hypot(bx - ax, by - ay) || 1,
        [ux, uy] = [((bx - ax) / long) * r, ((by - ay) / long) * r];
      pieces += `M${f(ax + ux)} ${f(ay + uy)}L${f(bx - ux)} ${f(by - uy)}`;
      whole += `L${f(bx)} ${f(by)}`;
    }
    thread.setAttribute("d", pieces);
    light.setAttribute("d", whole);
    fit();
  });
  let shown = -1;
  const show = (i, atOnce) => {
    if (i === shown) return;
    shown = i;
    const a = stars[i];
    stars.forEach((s, k) => s.setAttribute("aria-pressed", String(k === i)));
    swap(
      verse,
      () => {
        ar.textContent = a.dataset.ar;
        say(text, a.dataset.t);
        go.textContent = a.dataset.b;
        go.href = a.getAttribute("href");
        fit();
      },
      atOnce,
    );
  };
  stars.forEach((a, i) => asButton(a, () => show(i)));
  show(offer + firstAyah, true);
  /* now and then a light runs along the thread */
  if (!TENANG)
    W.setInterval(() => {
      const p = drawing.getBoundingClientRect();
      if (D.hidden || p.bottom < 0 || p.top > S.H) return;
      light.animate(
        [
          { strokeDashoffset: 40, opacity: 0 },
          { opacity: 0.95, offset: 0.06 },
          { opacity: 0.95, offset: 0.92 },
          { strokeDashoffset: -1900, opacity: 0 },
        ],
        { duration: 3000, easing: "linear" },
      );
    }, 7000);

  if ($("#kosakata")) vocabulary();
  tree();
  doors();

  /* ---------- ten words: heard, their meaning shows, and they light up in Ayat Kursi too ---------- */
  function vocabulary() {
    const ten = $$(".sepuluh button"),
      inVerse = $$(".tk[data-k]"),
      sum = $("#kenal-n"),
      heard = new Set(heardWords(store)),
      passed = passedBatches(store),
      play = player(W);
    const place = (el) => ({ rank: +el.dataset.k, batch: el.dataset.g ?? null });
    const lightUp = (fresh) => {
      const known = knownWords(passed, [...heard], { words, levels, total });
      ten.forEach((b, i) => {
        const yes = known.has(words[i]);
        b.classList.toggle("kenal", yes);
        b.setAttribute("aria-expanded", String(yes));
      });
      inVerse.forEach((b) => {
        const yes = known.has(place(b));
        if (yes && fresh && !b.classList.contains("kenal")) {
          b.classList.add("baru");
          W.setTimeout(() => b.classList.remove("baru"), 600);
        }
        b.classList.toggle("kenal", yes);
        if (b.matches("button")) b.setAttribute("aria-expanded", String(yes));
      });
      // Nothing is said to be known before it is.
      const title = $("#h-kursi");
      title.dataset.start ??= title.textContent;
      const wanted = inVerse.some((b) => b.classList.contains("kenal")) ? title.dataset.known : title.dataset.start;
      if (title.textContent !== wanted) say(title, wanted);
      if (known.percent > 0) {
        const b = D.createElement("b");
        b.textContent = `${known.percent.toLocaleString(D.documentElement.lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
        sum.replaceChildren(b, " ", ...whole(t.known));
      } else sum.textContent = t.clickWord;
    };
    const learn = (rank, el) => {
      hear(store, rank);
      heard.add(rank);
      lightUp(true);
      ten.forEach((b) => b.classList.remove("main"));
      const word = words.find((w) => w.rank === rank);
      if (word) play(word.voice, (on) => el.classList.toggle("main", on));
    };
    ten.forEach((b) => W.on(b, "click", () => learn(+b.dataset.r, b)));
    inVerse.forEach((b) => b.matches("button") && W.on(b, "click", () => learn(+b.dataset.k, b)));
    lightUp();

    /* one jar: the words drop into it while the bead on the line is pulled */
    const el = $("#g-kata"),
      button = $("#kata-b"),
      next = Object.keys(passed).length > 0 && path ? nextBatch({ passed, missed: {} }, batchOrder(batches)) : null,
      inJar = $$(".t-besar .kata-t text").map((x) => [x, +x.dataset.y]);
    /* somebody on the way goes on where they are; else the button names what the bead stands at */
    if (next) {
      const { level, batch } = parseBatchId(next);
      button.textContent = t.continueWords.replace("#", String(level)).replace("#", String(batch));
      button.href = `${path}/${level}/${batch}`;
      const k = things[keys.indexOf("kata")];
      k.dataset.cta = button.textContent;
      k.dataset.u = button.href;
      if (now === keys.indexOf("kata")) choose(now, true);
    }
    let level = 0,
      quiet = false;
    const curve = GF.naik(el, {
      titik: W.data.curve,
      ujung: levels.at(-1).words,
      kini: levels[0].words,
      skala: scale,
      satuanX: t.unit,
      dari: t.of,
      tinggi: [320, 230],
      onGeser: (_, p) => inJar.forEach(([x, y]) => x.classList.toggle("di-luar", y > p - 4)),
      onTarik: (x) => {
        const i = Math.max(
          0,
          levels.findIndex((l) => l.words >= x),
        );
        if (i === level) return;
        quiet = true;
        sizes.ke(String(i));
        quiet = false;
      },
    });
    const sizes = GF.saklar(
      $("#s-kata"),
      levels.map((l, i) => [String(i), GF.angka(l.words)]),
      (k) => {
        level = +k;
        if (!next) button.textContent = t.startWords.replace("#", GF.angka(levels[level].words));
        if (!quiet) curve.ke(levels[level].words, 900);
      },
      { nama: t.howMany },
    );
  }

  /* ---------- the tree: pointing at a leaf shows its name; on a phone the first touch does that and the second opens it ---------- */
  function tree() {
    const leaves = $$(".daun a"),
      name = $("#h-tata"),
      note = $("#sub-tata"),
      button = $("#tata-b"),
      opened = new Set((read(OPENED_KEY) ?? "").split(",").filter(Boolean));
    let at = $(".daun [aria-current]") ?? leaves[0];
    const point = (a) => {
      if (a === at) return;
      at.removeAttribute("aria-current");
      at = a;
      a.setAttribute("aria-current", "true");
      say(name, a.dataset.title);
      say(note, a.dataset.note);
      button.textContent = a.dataset.b;
      button.href = a.getAttribute("href");
    };
    const remember = (a) => {
      opened.add(a.dataset.id);
      write(OPENED_KEY, [...opened].join(","));
    };
    leaves.forEach((a) => {
      if (opened.has(a.dataset.id)) a.classList.add("sudah");
      let second = false;
      W.on(a, "pointerdown", () => {
        second = a === at;
      });
      W.on(a, "pointerenter", (e) => {
        if (e.pointerType === "mouse") point(a);
      });
      W.on(a, "focus", () => {
        if (a.matches(":focus-visible")) point(a);
      });
      W.on(a, "click", (e) => {
        if (!second && e.detail && matchMedia("(hover: none)").matches) {
          e.preventDefault();
          point(a);
        } else remember(a);
      });
    });
    W.on(button, "click", () => remember(at));
  }

  /* ---------- the doors at the end: share, and the size of the letters ---------- */
  function doors() {
    const box = $(".bagi"),
      { text: title, url } = box.dataset,
      said = $("[data-share-status]", box);
    W.on($("summary", box), "click", (e) => {
      const what = { title, url };
      if (typeof navigator.share !== "function" || (navigator.canShare && !navigator.canShare(what))) return;
      e.preventDefault();
      navigator.share(what).catch((error) => {
        // Closing the sheet is a choice, not a failure.
        if (error?.name !== "AbortError") box.open = true;
      });
    });
    W.on($("[data-share-copy]", box), "click", () => {
      navigator.clipboard.writeText(url).then(
        () => {
          said.textContent = said.dataset.done;
        },
        () => {
          said.textContent = `${said.dataset.manual} ${url}`;
        },
      );
    });
    const sizes = $$(".huruf button"),
      html = D.documentElement;
    const mark = () => sizes.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.size === (html.dataset.textSize ?? "normal"))));
    sizes.forEach((b) =>
      W.on(b, "click", () => {
        const { size } = b.dataset;
        if (size === "normal") delete html.dataset.textSize;
        else html.dataset.textSize = size;
        write(SIZE_KEY, stepOf(size));
        mark();
        S.ukur();
      }),
    );
    mark();
  }
}

function storage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Plays one recorded word at a time, from its start to its end (ms) in the file. `tell(true)` while it sounds. */
function player(W) {
  let audio = null,
    turn = 0;
  W.atEnd(() => {
    turn++;
    audio?.pause();
  });
  return ([url, from, to], tell) => {
    const mine = ++turn;
    audio ??= new Audio();
    let sounding = false,
      over = false;
    const finish = () => {
      if (over || mine !== turn) return;
      over = true;
      audio.pause();
      tell(false);
    };
    audio.pause();
    audio.onerror = audio.onended = finish;
    audio.onloadedmetadata = () => {
      audio.currentTime = from / 1000;
    };
    const watch = () => {
      if (over || mine !== turn) return;
      const at = audio.currentTime * 1000;
      if (!sounding && !audio.paused && at >= from - 60) {
        sounding = true;
        tell(true);
      }
      if (sounding && at >= to - 12) finish();
      else W.requestAnimationFrame(watch);
    };
    audio.src = url;
    audio.play()?.catch(finish);
    W.requestAnimationFrame(watch);
  };
}
