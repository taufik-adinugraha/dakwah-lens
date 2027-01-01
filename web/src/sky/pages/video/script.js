/* One video: the cover alone in the sky, with four pictures on one line. Pressed, the lights go out and it becomes the
 * screen; at the end the next one stands in its place. The player tells where it is (lib/player-messages.ts) and that is
 * kept in this browser only. Below, all that is said in it on the sheet of the reading pages (reading/baca.js), and the
 * Earth, which turns to the place of the story while a light travels there. */
import { backCloses } from "@/lib/back-closes";
import { halfWatched, nextVideos } from "@/lib/next-video";
import {
  CAPTIONS_OFF,
  ENDED,
  LISTENING,
  PAUSED,
  PLAYER_ORIGIN,
  PLAYING,
  playerNews,
  playerUrl,
} from "@/lib/player-messages";
import { PROGRESS_KEYS } from "@/lib/progress";
import { track } from "@/lib/track";
import { changeVideoRecord } from "@/lib/use-stored";
import { coverUrl } from "@/lib/video";
import { clock, marked, resumeAt, unmarked, videoRecord, watchedTo } from "@/lib/video-record";
import { bumi } from "@/sky/engine/bumi";
import { ikon } from "@/sky/engine/ikon";
import { showWatched } from "@/sky/films";
import { baca } from "@/sky/reading/baca";

/** How far apart two saves are while the video plays, in seconds of the video. */
const SAVE_EVERY = 5;
const NEXT = 3;

/** Numbers for the css: { sx: 12 } → --sx: 12.0 */
const set = (el, o) => {
  for (const k in o) el.style.setProperty("--" + k, o[k].toFixed(1));
};

export function start(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    D = document,
    html = D.documentElement,
    { id, films, paths, way, words: K } = W.data,
    film = films.find((f) => f.youtubeId === id),
    wide = film.shape === "wide",
    ratio = wide ? 16 / 9 : 5 / 9, // width by height of the cover, and of the screen
    screen_ = wide ? 16 / 9 : 9 / 16;
  if (W.data.reading) baca(W);
  ikon(W);
  W.Ruang.tinta($$(".alat-film span"));
  W.Ruang.pasang({
    rapat: [2.4, 4.8],
    awan: innerWidth < 760 ? 0 : 1,
    bulanRendah: true,
    bulanDi: (nm, tn, w, H) => (nm === "malam" && w < 760 ? [w * 0.84, tn - H * 0.11] : null),
  });
  const record = () => {
    try {
      return videoRecord(localStorage.getItem(PROGRESS_KEYS.videos));
    } catch {
      return {}; // blocked storage
    }
  };
  const cover = $("#sampul"),
    front = $("#muka"),
    back = $("#belakang"),
    main = $("#putar"),
    layer = $("#layar"),
    end = $("#akhir"),
    status = $("#kabar"),
    seenB = $("#nonton"),
    aboutB = $("#isinya"),
    shareB = $("#bagi"),
    first = $("#awal"),
    li = $$(".alat-film li");
  let playing = false,
    turned = false,
    atEnd = false, // it is being closed because it is over
    step = null; // the phone's Back closes the screen and not the page
  back.inert = true;

  /* ---------- places: the cover, the button, and the line with its four pictures ---------- */
  const group = $(".ikon"),
    icons = li.map(() => group.appendChild(D.createElementNS("http://www.w3.org/2000/svg", "path")));
  function place() {
    const w = S.W,
      H = Math.max(560, first.offsetTop + first.offsetHeight),
      hp = w < 760,
      X = w / 2;
    if (playing) {
      const h = Math.min(hp ? S.H - 72 : S.H - (wide ? 110 : 56), (wide && !hp ? w - 80 : w) / screen_),
        l = h * screen_,
        t = hp ? Math.max(8, (S.H - 72 - h) / 2) : 28;
      set(cover, { sx: X - l / 2, sy: t, sw: l, sh: h });
      set(main.parentNode, hp || wide ? { bx: X, by: t + h + 12 } : { bx: X + l / 2 + 110, by: S.H / 2 - 24 });
      return;
    }
    const h = hp ? Math.min(H * 0.54, (w - 90) / ratio) : Math.min(H * 0.66, 640, (w - (wide ? 660 : 500)) / ratio),
      l = h * ratio,
      t = hp ? 72 : 88;
    set(cover, { sx: X - l / 2, sy: t, sw: l, sh: h });
    set(main.parentNode, { bx: X, by: t + h + (hp ? (H < 720 ? 11 : 16) : 22) });
    const sk = hp ? 0.66 : 0.9,
      y = hp ? t + h + (H < 720 ? 110 : 126) : t + h * 0.62,
      side = X - l / 2,
      d = Math.min(168, (side - 24) / 2),
      x1 = l / 2 + d * 0.5 + 30,
      xs = hp ? [0.145, 0.385, 0.615, 0.855].map((k) => k * w) : [X - x1 - d, X - x1, X + x1, X + x1 + d],
      v = (n) => n.toFixed(1);
    let g = `M-10 ${v(y)}`;
    first.style.setProperty("--lk", (hp ? w / 4 : Math.min(150, d)).toFixed(0));
    li.forEach((q, k) => {
      const n = q.dataset.g,
        x = xs[k];
      set(q, { x, y });
      icons[k].setAttribute("d", "M" + W.Ikon.d(n, x, y, sk));
      g += `H${v(x - W.Ikon.w(n, sk))}M${v(x + W.Ikon.w(n, sk))} ${v(y)}`;
    });
    $(".lintas .garis").setAttribute("d", g + `H${w + 10}`);
  }
  S.saatUkur(place);
  W.requestAnimationFrame(() => W.requestAnimationFrame(() => html.classList.add("siap-letak")));
  li.forEach((q, k) => {
    const b = q.firstElementChild,
      point = (y) => icons[k].classList.toggle("tunjuk", y);
    W.on(b, "pointerenter", (e) => e.pointerType === "mouse" && point(true));
    W.on(b, "pointerleave", () => point(false));
    W.on(b, "focus", () => b.matches(":focus-visible") && point(true));
    W.on(b, "blur", () => point(false));
  });

  /* ---------- the screen: the lights go out, the cover becomes the screen, and only now YouTube's player is loaded ---------- */
  const behind = $$(".atas, .kaki-lapang, .alat-film, .bacaan, .tempat-film, .berikut, .badan");
  let later = 0,
    quiet = () => {}; // stops listening to the player, and saves
  function play(from) {
    if (turned) turn(false);
    step ??= backCloses(window, shut);
    playing = true;
    if (scrollY > 2) scrollTo(0, 0);
    html.classList.add("putar-video");
    behind.forEach((e) => (e.inert = true));
    end.hidden = true;
    main.textContent = K.close;
    main.classList.add("putih");
    place();
    clearTimeout(later);
    later = W.setTimeout(() => playing && load(from), TENANG || layer.firstChild ? 0 : 720);
  }
  function load(from) {
    quiet();
    const frame = D.createElement("iframe");
    frame.src = playerUrl(id, from, location.origin);
    frame.title = film.title;
    frame.allow = "autoplay; accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.allowFullscreen = true;
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    layer.replaceChildren(frame);
    layer.classList.add("nyala");
    frame.focus({ preventScroll: true });
    quiet = listen(frame, from);
  }
  /** Keeps the record while the player tells; gives back how to stop. */
  function listen(frame, from) {
    let second = from,
      length = 0,
      saved = from,
      counted = false,
      captions = !wide, // only the upright videos always carry their words in the picture
      hello = 0,
      on = true;
    const save = (ended = false) => {
      if (second === saved && !ended) return;
      saved = second;
      changeVideoRecord((rec) => watchedTo(rec, id, { second, length, ended }, Date.now()));
    };
    const say = (message) => frame.contentWindow?.postMessage(message, PLAYER_ORIGIN);
    frame.addEventListener("load", () => {
      clearInterval(hello);
      let left = 40; // ten seconds; a player that never answers still plays
      hello = W.setInterval(() => (left-- === 0 ? clearInterval(hello) : say(LISTENING)), 250);
    });
    const hear = (e) => {
      const news = on && playerNews(e, frame.contentWindow);
      if (!news) return;
      clearInterval(hello);
      if (news.length) length = news.length;
      if (news.second !== undefined) second = news.second;
      if (!counted && news.state === PLAYING) {
        counted = true;
        track("video_play", id);
      }
      if (captions && news.state === PLAYING) {
        captions = false;
        say(CAPTIONS_OFF);
      }
      if (news.state === ENDED) {
        save(true);
        track("video_end", id);
        over();
      } else if (news.state === PAUSED || Math.abs(second - saved) >= SAVE_EVERY) save();
    };
    const leave = () => on && save();
    addEventListener("message", hear);
    addEventListener("pagehide", leave);
    D.addEventListener("visibilitychange", leave);
    return () => {
      if (!on) return;
      save();
      on = false;
      clearInterval(hello);
      removeEventListener("message", hear);
      removeEventListener("pagehide", leave);
      D.removeEventListener("visibilitychange", leave);
    };
  }
  W.atEnd(() => quiet());
  /** The video is over: the lights come on again, so the page can be walked as before, and the next video stands in the
   *  place of the cover. Nothing starts by itself. */
  function over() {
    atEnd = true;
    if (step) step.close();
    else shut();
  }
  function shut() {
    step?.stop();
    step = null;
    playing = false;
    clearTimeout(later);
    quiet();
    layer.classList.remove("nyala");
    layer.replaceChildren();
    html.classList.remove("putar-video");
    main.classList.remove("putih");
    behind.forEach((e) => (e.inert = false));
    place();
    known();
    end.hidden = !atEnd;
    front.inert = atEnd;
    if (atEnd) end.focus({ preventScroll: true });
    atEnd = false;
  }
  const from = () => resumeAt(record()[id]);
  W.on(front, "click", () => play(from()));
  W.on(main, "click", () => (playing ? step?.close() : play(from())));
  W.on($(".gelap"), "click", () => playing && matchMedia("(hover: hover)").matches && step?.close());
  W.atEnd(() => step?.stop());
  W.on(window, "keydown", (e) => {
    if (e.key !== "Escape") return;
    if (playing) {
      step?.close();
      main.focus();
    } else if (turned) {
      turn(false);
      aboutB.focus();
    }
  });

  /* ---------- what it is about stands on the back of the cover ---------- */
  function turn(y) {
    turned = y;
    end.hidden = true;
    cover.classList.toggle("terbalik", y);
    back.inert = !y;
    front.inert = y;
    aboutB.setAttribute("aria-expanded", String(y));
    icons[1].classList.toggle("pilih", y);
  }
  W.on(aboutB, "click", () => turn(!turned));
  W.on(back, "click", (e) => {
    if (!e.target.closest("a") && !String(getSelection())) turn(false);
  });

  /* ---------- share ---------- */
  let shared = 0;
  W.on(shareB, "click", async () => {
    const url = location.origin + location.pathname,
      word = $("span", shareB);
    if (navigator.share && matchMedia("(hover: none)").matches) {
      try {
        await navigator.share({ title: film.title, url });
        track("share", "device");
        return;
      } catch (e) {
        if (e.name === "AbortError") return;
      }
    }
    let ok = true;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const t = D.createElement("textarea");
      t.value = url;
      t.style.cssText = "position:fixed;opacity:0";
      D.body.append(t);
      t.select();
      ok = D.execCommand("copy");
      t.remove();
      shareB.focus();
    }
    if (!W.alive) return;
    word.textContent = status.textContent = ok ? K.copied : K.copy_failed;
    icons[2].classList.add("pilih");
    clearTimeout(shared);
    shared = W.setTimeout(() => {
      word.textContent = K.share;
      status.textContent = "";
      icons[2].classList.remove("pilih");
    }, 2400);
  });

  /* ---------- what this browser knows: watched or half, and the next three by the rule of lib/next-video.ts ---------- */
  const list = $("#daftar"),
    sample = list.firstElementChild,
    title = $("#h-berikut"),
    none = $("#habis");
  function known() {
    const rec = record(),
      done = !!rec[id]?.done,
      second = resumeAt(rec[id]);
    seenB.setAttribute("aria-pressed", String(done));
    icons[3].classList.toggle("pilih", done);
    if (!playing) main.textContent = second ? K.resume.replace("{time}", clock(second)) : K.play;
    const fresh = nextVideos(films, rec, { current: id }),
      // nothing new left: what is half watched, to go on with
      half = fresh.length ? [] : halfWatched(films, rec).filter((f) => f.youtubeId !== id),
      next = (fresh.length ? fresh : half).slice(0, NEXT);
    title.textContent = half.length ? K.go_on : K.next;
    none.hidden = next.length > 0;
    list.hidden = !next.length;
    if (sample)
      list.replaceChildren(
        ...next.map((f) => {
          const item = sample.cloneNode(true);
          fill(item, f);
          $("a", item).href = paths + f.youtubeId;
          $(".nama-f", item).textContent = f.title;
          showWatched(item, rec[f.youtubeId], K);
          return item;
        }),
      );
    const [one] = next,
      link = $(".akhir-film", end);
    link.hidden = $(".akhir-kata", end).hidden = !one;
    $(".akhir-habis", end).hidden = !!one;
    if (one) {
      link.href = paths + one.youtubeId;
      $("span", link).textContent = one.title;
      $(".akhir-kata", end).textContent = half.length ? K.go_on : K.next;
      fill(link, one);
    }
  }
  function fill(el, f) {
    const im = $("img", el);
    if (!im) return;
    const flat = f.shape === "wide";
    im.classList.toggle("lebar", flat);
    if (flat) im.removeAttribute("srcset");
    else im.srcset = `${coverUrl(f, "small")} 270w, ${coverUrl(f, "large")} 405w`;
    im.src = coverUrl(f, "small");
  }
  W.on(seenB, "click", () => {
    changeVideoRecord((r) => (r[id]?.done ? unmarked(r, id) : marked(r, id, Date.now())));
    known();
  });
  /* the next video takes the place of the one that is over, so Back leads to this page and not to its closed screen */
  W.on($(".akhir-film", end), "click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    location.replace(e.currentTarget.href);
  });
  /* the chosen cover travels to its page */
  W.on(list, "click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    cover.style.viewTransitionName = "none";
    a.style.viewTransitionName = "sampul";
  });
  W.on(window, "pageshow", () => {
    cover.style.viewTransitionName = "";
    $$("a", list).forEach((a) => (a.style.viewTransitionName = ""));
    known();
  });
  W.on(window, "storage", known);
  known();
  if (!TENANG && window.IntersectionObserver) {
    list.classList.add("belum");
    new W.IntersectionObserver(
      (e, o) => {
        if (!e.some((x) => x.isIntersecting)) return;
        list.classList.remove("belum");
        o.disconnect();
      },
      { rootMargin: "0px 0px -18% 0px" },
    ).observe(list);
  }
  if (way) globe(W, way);
}

/* ---------- the Earth: it turns to the place of the story; a light travels there from the other city, and the kilometres
   count along with it ---------- */
function globe(W, way) {
  bumi(W);
  const S = W.Situs,
    { $, TENANG } = S,
    { jepit, halus, campur } = W.Langit,
    Bumi = W.Bumi,
    D = document,
    db = $("#di-bumi"),
    el = $("#bumi"),
    kv = $(".jalur", db),
    g = kv.getContext("2d"),
    jr = $("#jarak"),
    family = getComputedStyle(jr).fontFamily,
    nf = new Intl.NumberFormat(D.documentElement.lang || "id"),
    from = way.from,
    a3 = Bumi.vek(...from.at),
    b3 = Bumi.vek(...way.at),
    sudut = Math.acos(jepit(a3[0] * b3[0] + a3[1] * b3[1] + a3[2] * b3[2], -1, 1)),
    antara = (u) => {
      const p = Math.sin((1 - u) * sudut) / Math.sin(sudut),
        q = Math.sin(u * sudut) / Math.sin(sudut);
      return a3.map((x, i) => x * p + b3[i] * q);
    };
  el.tabIndex = 0;
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", way.says);
  /* the middle between the two cities, in longitude and latitude: the Earth turns there */
  const tengah = (() => {
    let d = ((way.at[0] - from.at[0] + 540) % 360) - 180,
      best = null,
      m = antara(0.54);
    for (let i = 0; i <= 200; i++) {
      const lo = from.at[0] + (d * i) / 200;
      for (const la of [-1, 0, 1]) {
        const y = campur(from.at[1], way.at[1], i / 200) + la * 6,
          e = Bumi.vek(lo, y),
          k = e[0] * m[0] + e[1] * m[1] + e[2] * m[2];
        if (!best || k > best[0]) best = [k, lo, y];
      }
    }
    return [best[1], jepit(best[2], -34, 40)];
  })();
  let B = null,
    LB = null,
    mulaiT = 0,
    Q = null,
    uT = 0,
    nL = -1;
  const b_ = $("b", jr);
  jr.classList.add("menunggu"); // the number waits for the light; the name of the place stands there from the start
  S.saatUkur(() => {
    const w = S.W,
      H = S.H,
      hp = w < 760,
      p = S.posisi(db),
      R = hp ? Math.min(w * 0.4, H * 0.25) : Math.min(H * 0.39, w * 0.27),
      k = Math.min(2, devicePixelRatio || 1);
    Q = { p, hp, R, x: hp ? w / 2 : w * 0.645, y: hp ? 92 + R : p.h * 0.47, k };
    set(db, { bxx: Q.x, byy: Q.y, br: R });
    if (kv.width !== Math.round(w * k) || kv.height !== Math.round(p.h * k)) {
      kv.width = Math.round(w * k);
      kv.height = Math.round(p.h * k);
    }
    if (LB) LB.ukur(w, p.h);
  });
  const pasang = () => {
    if (B) return;
    B = S.pasangBumi(el, {
      sendiri: true,
      titik: 0,
      putarSendiri: 0,
      lon: from.at[0] + 24,
      lat: from.at[1] * 0.5,
    });
    el.style.viewTransitionName = "none";
    {
      const c = D.createElement("canvas");
      c.className = "kanvas-bumi";
      c.setAttribute("aria-hidden", "true");
      db.prepend(c);
      LB = S.lapisBumi(B, c);
      if (LB) LB.ukur(S.W, Q.p.h);
      else c.remove();
    }
    if (!S.lukis) {
      B.lon = 79.6;
      B.lat = 2.4;
      const im = new Image(840, 840);
      im.alt = "";
      im.src = "/langit/bumi-diam.webp"; // the same view
      el.append(im);
    }
  };
  function gambar() {
    const { k } = Q;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, kv.width, kv.height);
    const u = uT,
      m = Bumi.arah(B.lon, B.lat),
      ox = 0,
      oy = 0,
      r = B.r,
      pr = (e, h) => [
        B.x + (e[0] * m[0] + e[1] * m[1] + e[2] * m[2]) * r * h - ox,
        B.y - (e[0] * m[3] + e[1] * m[4] + e[2] * m[5]) * r * h - oy,
        e[0] * m[6] + e[1] * m[7] + e[2] * m[8],
      ];
    if (u > 0) {
      const n = 60,
        naik = Math.min(0.16, sudut * 0.13);
      g.lineCap = g.lineJoin = "round";
      const jalur = () => {
        g.beginPath();
        let ada = 0;
        for (let i = 0; i <= n; i++) {
          const x = (i / n) * u,
            q = pr(antara(x), 1 + naik * Math.sin(Math.PI * x));
          if (q[2] < 0.02) {
            ada = 0;
            continue;
          }
          ada ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
          ada = 1;
        }
      };
      jalur();
      g.strokeStyle = "rgba(255,196,70,.30)";
      g.lineWidth = Q.hp ? 9 : 12;
      g.stroke();
      g.strokeStyle = "#ffd257";
      g.lineWidth = Q.hp ? 2.6 : 3.2;
      g.stroke();
      if (u < 1) {
        const q = pr(antara(u), 1 + naik * Math.sin(Math.PI * u));
        if (q[2] > 0.02) {
          g.fillStyle = "rgba(255,240,190,.5)";
          g.beginPath();
          g.arc(q[0], q[1], 11, 0, 7);
          g.fill();
          g.fillStyle = "#fff";
          g.beginPath();
          g.arc(q[0], q[1], 4.5, 0, 7);
          g.fill();
        }
      }
    }
    const jarakLayar = (() => {
      const p = pr(a3, 1),
        q = pr(b3, 1);
      return [Math.hypot(p[0] - q[0], p[1] - q[1]), p[1] - q[1]];
    })(); /* two cities close together: the name of the northern one stands above its dot */
    /* `besar`: the place of the story; `tiba`: how far the light has arrived there, 0 to 1 */
    const nama = (c, n, al, besar, tiba = 0) => {
      const q = pr(Bumi.vek(...c), 1);
      if (q[2] < 0.12 || al <= 0) return;
      g.globalAlpha = al * halus(0.12, 0.3, q[2]);
      const jauh = 15 + 11 * tiba,
        nyala = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], jauh);
      nyala.addColorStop(0, "rgba(255,226,140,.95)");
      nyala.addColorStop(0.35, "rgba(255,200,80,.45)");
      nyala.addColorStop(1, "rgba(255,190,60,0)");
      g.fillStyle = nyala;
      g.beginPath();
      g.arc(q[0], q[1], jauh, 0, 7);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(q[0], q[1], 4 + tiba, 0, 7);
      g.fill();
      g.font = `560 ${Q.hp ? 16 : 19}px ${family}`;
      const l = g.measureText(n).width;
      let x = q[0] - l / 2,
        y =
          q[1] +
          (jarakLayar[0] < 110 && (besar ? jarakLayar[1] > 0 : jarakLayar[1] < 0)
            ? Q.hp
              ? -13
              : -17
            : Q.hp
              ? 27
              : 33);
      x = jepit(x, 10, S.W - l - 10);
      g.lineJoin = "round";
      g.strokeStyle = "rgba(2,12,34,.9)";
      g.lineWidth = 5;
      g.strokeText(n, x, y);
      g.fillStyle = "#fff";
      g.fillText(n, x, y);
      g.globalAlpha = 1;
    };
    nama(from.at, from.name, Q.al, 0);
    nama(way.at, way.name, Q.al, 1, halus(0.94, 1, u));
  }
  S.atur((o, _, dt) => {
    if (!Q) return;
    const y = Q.p.y - S.y;
    if (y < S.H * 1.7) pasang();
    if (!B) return;
    const masuk = jepit((S.H - y) / S.H, 0, 1),
      kel = TENANG ? 1 : campur(0.42, 1, halus(0.05, 0.85, masuk));
    B.ada = y < S.H && y + Q.p.h > -60 ? 1 : 0;
    B.r = Q.R * kel;
    B.x = Q.hp ? Q.x : campur(S.W * 0.8, Q.x, halus(0.1, 0.9, masuk));
    B.y = Q.y;
    B.oy = y;
    if (!S.lukis) {
      B.r = Q.R;
      B.x = Q.x;
      B.tuju = null;
      B.lon = 79.6;
      B.lat = 2.4;
    }
    if (!B.ada) return;
    Q.al = TENANG ? 1 : halus(0.2, 0.5, masuk); // a globe without a name says nothing
    if (!mulaiT && masuk > (TENANG ? 0 : 0.62)) {
      mulaiT = performance.now() + (TENANG ? -9e3 : 700);
      if (S.lukis) {
        if (TENANG) {
          B.lon = tengah[0];
          B.lat = tengah[1];
        } else B.ke(...tengah);
      }
    }
    if (mulaiT) {
      const x = jepit((performance.now() - mulaiT) / 2800, 0, 1);
      uT = x * x * (3 - 2 * x);
      if (x < 1) o.lagi = true;
    }
    const n = Math.round((way.km * uT) / 10) * 10;
    if (n !== nL) {
      nL = n;
      /* the number appears when the light sets out: it never stands at 0 */
      jr.classList.toggle("berangkat", n > 0);
      jr.classList.toggle("sampai", uT >= 1);
      b_.textContent = nf.format(n || way.km) + " km";
    }
    if (LB) LB.gambar(o);
    gambar();
  });
}
