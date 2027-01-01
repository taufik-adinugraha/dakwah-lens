/* The du'a library: sixteen lanterns. Point at one and it glows; a tap brings it forward and shows its name; a second tap,
   or the button, opens it. On a phone four strings of four, all in sight. Below them the search, on this device only. */
import { bagian } from "@/sky/engine/bagian";
import { ketik } from "@/sky/engine/ketik";

export function start(W) {
  bagian(W);
  ketik(W);
  const S = W.Situs,
    R = W.Ruang,
    { $, $$, TENANG } = S,
    D = document,
    { topics: T, words } = W.data,
    NS = "http://www.w3.org/2000/svg";
  const li = $$(".lentera li"),
    papar = $(".papar-doa"),
    nama = $("#nama-doa"),
    buka = $("#buka-doa"),
    svg = $(".gantungan > svg path"),
    q0 = new URLSearchParams(location.search);
  let i = T.findIndex((t) => t.slug === q0.get("topic"));
  if (i < 0) i = T.findIndex((t) => buka.getAttribute("href").endsWith(`/${t.slug}`));
  /* small flames in the glass: one for every du'a */
  const acak = (v) => {
    const g = Math.sin(v) * 43758.5453;
    return g - Math.floor(g);
  };
  function api(lt, n) {
    if ($("svg", lt)) return;
    const s = D.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 100 163");
    s.setAttribute("aria-hidden", "true");
    for (let k = 0; k < n; k++) {
      const a = k * 2.39996,
        r = Math.sqrt((k + 0.6) / n),
        c = D.createElementNS(NS, "circle");
      c.setAttribute("cx", (50 + Math.cos(a) * r * 40).toFixed(1));
      c.setAttribute("cy", (88 + Math.sin(a) * r * 37).toFixed(1));
      c.setAttribute("r", (n > 40 ? 1.15 : 1.6) + acak(k + 3) * 0.7);
      c.style.setProperty("--n", k % 11);
      s.append(c);
    }
    lt.append(s);
  }
  function pilih(k, baru) {
    i = k;
    const t = T[k];
    li.forEach((e, z) => {
      const f = z === k;
      e.classList.toggle("pilih", f);
      $(".lt", e).classList.toggle("nyala", f);
      if (f) {
        $("a", e).setAttribute("aria-current", "true");
        api($(".lt", e), t.count);
      } else $("a", e).removeAttribute("aria-current");
    });
    const isi = () => {
      const [a, b] = t.parts;
      nama.replaceChildren(a, Object.assign(D.createElement("b"), { textContent: b }));
      nama.style.setProperty("--ct", t.ink);
      buka.setAttribute("href", $("a", li[k]).getAttribute("href"));
      buka.textContent = t.open;
      papar.classList.remove("ganti");
    };
    if (!baru || TENANG) isi();
    else {
      papar.classList.add("ganti");
      W.setTimeout(isi, 170);
    }
    if (baru) {
      const p = new URL(location.href);
      p.searchParams.set("topic", t.slug);
      history.replaceState(history.state, "", p);
    }
  }
  li.forEach((e, k) =>
    W.on($("a", e), "click", (ev) => {
      if (k === i || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      pilih(k, 1);
    }),
  );
  W.Bagian.panah($("#awal"), (d) => {
    pilih((i + d + T.length) % T.length, 1);
    if ($(".lentera").contains(D.activeElement)) $("a", li[i]).focus({ preventScroll: true });
  });
  S.saatUkur(() => {
    const V = S.W,
      H = S.H,
      tegak = V > 759 && V < 1100 && H > V * 1.1,
      hp = V < 760 || tegak,
      g = [];
    let tl;
    if (hp) {
      /* Names beside each other that would touch (large letters): the wider one takes two lines, and the next row gives way. */
      const b = li.map((e) => $("b", e)),
        half = (k) => b[k].offsetWidth / 2,
        mid = (k) => {
          const x = (V * ((k % 4) + 0.5)) / 4;
          return Math.min(V - 10 - half(k), Math.max(10 + half(k), x));
        },
        room = [0, 0, 0, 0];
      b.forEach((e, k) => {
        e.classList.remove("dua");
        li[k].style.setProperty("--ls", (V / 4 - 2).toFixed(0));
      });
      for (let k = 1; k < b.length; k++) {
        if (k % 4 === 0 || mid(k) - half(k) - mid(k - 1) - half(k - 1) > 4) continue;
        const wide = [k, k - 1].filter((z) => b[z].textContent.includes(" ")).sort((p, q) => half(q) - half(p))[0];
        if (wide === undefined) continue;
        b[wide].classList.add("dua");
        room[(k / 4) | 0] = 15;
      }
      const y0 = 76,
        bw = Math.min(tegak ? 176 : 118, Math.max(82, (H - 76 - 236) / 4)),
        lh = bw - (tegak ? 32 : 26),
        lb = Math.min(tegak ? 88 : 52, lh / 1.628);
      li.forEach((e, k) => {
        const x = (V * ((k % 4) + 0.5)) / 4,
          r = (k / 4) | 0,
          lower = r ? room[r - 1] : 0,
          y = y0 + r * bw + room.slice(0, r).reduce((p, q) => p + q, 0) + (k % 2 ? 7 : 0);
        g.push(`M${x} ${r ? y - bw - lower + lb * 1.628 + 22 + (b[k - 4].classList.contains("dua") ? 16 : 0) : -300}V${y + 1}`);
        e.style.setProperty("--x", x.toFixed(1));
        e.style.setProperty("--y", y.toFixed(1));
        e.style.setProperty("--lb", lb.toFixed(1));
        e.style.setProperty("--sb", 1.16);
      });
      tl = y0 + bw * 4 + room.reduce((p, q) => p + q, 0) + 14;
    } else {
      const m = Math.max(24, (V - 1420) / 2),
        lbr = V - 2 * m,
        sela = lbr / 16,
        ruang = Math.min(H - 270, 560),
        y0 = 92,
        ha = Math.min(sela * 1.75 * 1.0, ruang * 0.345),
        hb = ha * 0.8,
        naik = [0, 14, -4, 9, -8, 12, 3, -6];
      li.forEach((e, k) => {
        const depan = k % 2 === 1,
          z = k >> 1,
          lh = depan ? ha : hb,
          lb = lh / 1.628,
          x = m + (k + 0.5) * sela,
          y = (depan ? y0 + hb + 58 : y0) + naik[(z * (depan ? 3 : 5) + (depan ? 1 : 0)) % 8];
        g.push(`M${x.toFixed(1)} -60V${(y + 2).toFixed(1)}`);
        e.style.setProperty("--x", x.toFixed(1));
        e.style.setProperty("--y", y.toFixed(1));
        e.style.setProperty("--ls", Math.min(158, sela * 2 - 6).toFixed(0));
        e.style.setProperty("--lb", lb.toFixed(1));
        e.style.setProperty("--sb", depan ? 1.24 : 1.3);
      });
      tl = y0 + hb + 58 + ha * 1.24 + 26;
    }
    li.forEach((e) => {
      const b = $("b", e),
        w = b.offsetWidth / 2,
        x = parseFloat(e.style.getPropertyValue("--x"));
      b.style.setProperty(
        "--gs",
        hp ? (Math.max(0, w + 10 - x) - Math.max(0, x + w + 10 - V)).toFixed(1) + "px" : "0px",
      );
    });
    svg.setAttribute("d", g.join(""));
    $(".lentera").style.setProperty("--tl", tl.toFixed(0));
  });
  R.pasang({ rapat: [2.5, 3.6], tinggi: 1.3, bulanRendah: true });
  pilih(i);
  S.ukur();
  R.tinta([papar, D.getElementById("ke-cari")]);

  /* ---------- the search through every du'a: it comes when somebody wants to search ---------- */
  const f = $(".cari-doa form"),
    inp = $("#cari-doa"),
    hs = $(".hasil"),
    hn = $(".hasil-n"),
    lagi = $(".hasil-lagi button"),
    asalN = hn.textContent;
  let H = [],
    kata = [],
    tampil = 0,
    jeda = 0,
    ke = 0,
    isiC = null;
  const buku = () => (isiC ??= import("./search"));
  const E = (t, k, i) => {
    const e = D.createElement(t);
    if (k) e.className = k;
    if (i != null) e.textContent = i;
    return e;
  };
  async function tambah() {
    const { excerpt } = await buku();
    hs.append(
      ...H.slice(tampil, tampil + 8).map((d) => {
        const asal = li[T.findIndex((t) => t.slug === d.topic)],
          a = E("a"),
          lt = $(".lt", asal).cloneNode(true),
          s = E("span"),
          t = E("span", "t"),
          l = E("li");
        lt.classList.remove("nyala");
        $("svg", lt)?.remove();
        a.style.setProperty("--c", asal.style.getPropertyValue("--c"));
        a.setAttribute("href", `${$("a", asal).getAttribute("href")}#${d.anchor}`);
        t.append(...excerpt(d.text, kata).map(([x, hit]) => (hit ? E("mark", "", x) : x)));
        s.append(t, E("span", "r", `${d.name}, ${d.source}`));
        a.append(lt, s);
        l.append(a);
        return l;
      }),
    );
    tampil += 8;
    lagi.parentElement.hidden = tampil >= H.length;
    S.ukur();
  }
  async function cari() {
    const ini = ++ke,
      tulis = inp.value.trim(),
      p = new URL(location.href);
    if (tulis) p.searchParams.set("q", tulis);
    else p.searchParams.delete("q");
    history.replaceState(history.state, "", p);
    const { find, wordsOf } = await buku();
    if (ini !== ke || !W.alive) return;
    kata = wordsOf(tulis);
    H = find(kata);
    tampil = 0;
    hs.replaceChildren();
    hn.textContent = !kata.length ? asalN : H.length ? words.found.replace("{n}", H.length) : words.nothing;
    await tambah();
  }
  W.on(inp, "focus", () => void buku());
  W.on(inp, "input", () => {
    clearTimeout(jeda);
    jeda = W.setTimeout(cari, 180);
  });
  W.on(f, "submit", (e) => {
    e.preventDefault();
    clearTimeout(jeda);
    void cari();
    inp.blur();
  });
  W.on(lagi, "click", () => void tambah());
  W.on($("#ke-cari"), "click", (e) => {
    e.preventDefault();
    $("#cari").scrollIntoView({ behavior: TENANG ? "auto" : "smooth" });
    W.setTimeout(() => inp.focus({ preventScroll: true }), TENANG ? 0 : 650);
  });
  if (q0.get("q")) {
    inp.value = q0.get("q");
    void cari();
  }
}
