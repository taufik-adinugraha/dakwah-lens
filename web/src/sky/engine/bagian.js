/* Parts used by several pages: the scroll with a full text, finger swipes, the line that carries drawings, the winding
   line that lights up with the scroll, and the book of evidences. Texts come from the page: `data-tutup` on a scroll's
   button, `data-berikut` and `data-sebelum` on the book. */
export function bagian(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    { jepit } = W.Langit,
    D = document,
    NS = "http://www.w3.org/2000/svg";
  const hp = () => S.W < 760,
    el = (n, a, p) => {
      const e = D.createElementNS(NS, n);
      for (const k in a) e.setAttribute(k, a[k]);
      p && p.append(e);
      return e;
    };
  const usap = (e, f) => {
    let x0 = null,
      y0 = 0;
    e.style.touchAction = "pan-y";
    W.on(e, "pointerdown", (v) => {
      x0 = v.pointerType === "mouse" ? null : v.clientX;
      y0 = v.clientY;
    });
    W.on(e, "pointercancel", () => {
      x0 = null;
    });
    W.on(e, "pointerup", (v) => {
      if (x0 === null) return;
      const d = v.clientX - x0;
      if (Math.abs(d) > 46 && Math.abs(d) > 1.5 * Math.abs(v.clientY - y0)) f(d < 0 ? 1 : -1);
      x0 = null;
    });
  };
  /* the left and right arrow keys belong to the part in the middle of the screen */
  const T = [];
  W.on(window, "keydown", (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    for (const [q, f] of T) {
      const r = q.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.6 && r.bottom > window.innerHeight * 0.4) {
        e.preventDefault();
        f(d);
        return;
      }
    }
  });

  /* a paper scroll (.gulung) opens and closes by its button or by its own rods. Closed, its text is still found by the
     browser's page search and by a link to a place inside it (hidden="until-found"): the scroll then opens by itself */
  const CARI = "onbeforematch" in D.documentElement;
  $$(".buka-gulung").forEach((b) => {
    const g = $("#" + b.getAttribute("aria-controls")),
      l = $(".lembar", g),
      isi = l.firstElementChild,
      asal = b.textContent;
    let terbuka = false;
    const simpan = () => {
        if (terbuka || !CARI) return;
        isi.setAttribute("hidden", "until-found");
        l.inert = false;
      },
      atur = (y, langsung) => {
        terbuka = y;
        if (langsung) l.style.transition = "none";
        isi.removeAttribute("hidden");
        g.classList.toggle("tutup", !y);
        l.inert = !y;
        b.setAttribute("aria-expanded", y);
        b.textContent = y ? b.dataset.tutup : asal;
        if (langsung) {
          l.offsetHeight;
          l.style.transition = "";
          simpan();
        } else if (!y) W.setTimeout(simpan, 1200);
      },
      dituju = () => {
        const e = D.getElementById(location.hash.slice(1));
        if (!e || e === g || !g.contains(e)) return;
        atur(true, true);
        e.scrollIntoView({ block: "center" });
      };
    atur(false, true);
    W.on(isi, "beforematch", () => atur(true, true));
    W.on(window, "hashchange", dituju);
    if (location.hash) W.setTimeout(dituju, 60);
    const f = () => atur(!terbuka);
    W.on(b, "click", f);
    $$(".rol", g).forEach((r) => {
      r.style.pointerEvents = "auto";
      r.style.cursor = "pointer";
      W.on(r, "click", f);
    });
  });

  /* one line with its drawings: .enam > svg.lintas(.garis + .ikon) + ul > li > (button|span)[data-g]. Returns the function choose(i) */
  function garis(en, o) {
    o = Object.assign({ hp: 3, sk: 0.98, skHp: 0.74, lebar: 1220 }, o);
    const gI = $(".ikon", en),
      pb = $$("[data-g]", en),
      ik = pb.map(() => el("path", {}, gI));
    S.saatUkur(() => {
      const m = hp(),
        n = pb.length,
        bar = m ? o.hp : n,
        lb = m ? S.W : Math.min(S.W, o.lebar),
        x0 = (S.W - lb) / 2,
        lk = lb / bar,
        sk = m ? o.skHp : o.sk,
        y0 = 26 + 64 * sk,
        jb = 72 * sk + 84,
        br = Math.ceil(n / bar);
      en.style.setProperty("--te", y0 + jb * (br - 1) + 62);
      let g = "";
      for (let i = 0; i < n; i++) {
        const r = (i / bar) | 0,
          x = x0 + ((i % bar) + 0.5) * lk,
          y = y0 + r * jb,
          nm = pb[i].dataset.g,
          l = W.Ikon.w(nm, sk),
          li = pb[i].closest("li");
        if (i % bar === 0) g += `M-10 ${y}`;
        li.style.setProperty("--x", x.toFixed(1));
        li.style.setProperty("--y", y.toFixed(1));
        li.style.setProperty("--lk", Math.min(o.lkMax || 176, lk).toFixed(0));
        ik[i].setAttribute("d", "M" + W.Ikon.d(nm, x, y, sk));
        g += `H${(x - l).toFixed(1)}M${(x + l).toFixed(1)} ${y}`;
        if (i % bar === bar - 1 || i === n - 1) g += `H${S.W + 10}`;
      }
      $(".garis", en).setAttribute("d", g);
    });
    pb.forEach((b, k) => {
      W.on(b, "pointerenter", (e) => {
        if (e.pointerType === "mouse") ik[k].classList.add("tunjuk");
      });
      W.on(b, "pointerleave", () => ik[k].classList.remove("tunjuk"));
      if (o.klik) W.on(b, "click", () => o.klik(k));
    });
    return (i) =>
      pb.forEach((b, k) => {
        if (b.tagName === "BUTTON") b.setAttribute("aria-pressed", k === i);
        ik[k].classList.toggle("pilih", k === i);
      });
  }

  /* the winding line: every step stands on it, left and right in turn; its light reaches as far as the reader has come. .kelok > svg > (.dasar, .nyala, .kepala) + li[data-g] */
  function kelok(kl) {
    const sv = $("svg", kl),
      ds = $(".dasar", sv),
      ny = $(".nyala", sv),
      kp = $(".kepala", sv),
      li = $$("li", kl);
    let L = 0,
      Y = [],
      pj = null,
      kini = -1,
      tara = null;
    S.saatUkur(() => {
      const m = hp(),
        p = S.posisi(kl),
        w = p.w,
        sk = m ? 1.24 : Math.min(2.5, w / 480),
        r = m ? 26 : 46;
      pj = p;
      let d = "";
      Y = [];
      li.forEach((q, i) => {
        const kiri = i % 2 === 0,
          s = S.posisi(q),
          y = s.y - p.y + s.h,
          l = W.Ikon.w(q.dataset.g, sk),
          x = kiri ? (m ? l + 16 : w * 0.19) : w - (m ? l + 16 : w * 0.19),
          t = m ? 14 : 0,
          k = i % 2 === 0;
        if (!i) d += `M${-S.posisi(kl).x - 10} ${y}`;
        q.classList.toggle("kanan", !kiri);
        q.style.setProperty("--li", (l * 2 + (m ? 34 : w * 0.19 - l + 44)).toFixed(0));
        const jl = W.Ikon.d(q.dataset.g, x, y, sk, !kiri);
        d += "L" + jl;
        Y.push(y);
        if (i < li.length - 1) {
          const s2 = S.posisi(li[i + 1]),
            y2 = s2.y - p.y + s2.h,
            X = k ? w - t : t,
            a = k ? 1 : -1;
          d += `L${X - a * r} ${y}C${X + a * r * 0.1} ${y} ${X} ${y + r * 0.4} ${X} ${y + r}L${X} ${y2 - r}C${X} ${y2 - r * 0.4} ${X + a * r * 0.1} ${y2} ${X - a * r} ${y2}`;
        } else d += `L${k ? w + 2000 : -2000} ${y}`;
      });
      ds.setAttribute("d", d);
      ny.setAttribute("d", d);
      L = ny.getTotalLength();
      ny.style.strokeDasharray = `${L} ${L}`;
      tara = null;
      kini = -1;
    });
    /* a table from height to length, so the light stands at eye level */
    const cari = (y) => {
      if (!tara) {
        tara = [];
        let mx = 0;
        for (let i = 0; i <= 260; i++) {
          const p = ny.getPointAtLength((L * i) / 260);
          mx = Math.max(mx, p.y + p.x * 0.0006);
          tara.push(mx);
        }
      }
      let i = 0;
      while (i < 259 && tara[i + 1] < y) i++;
      return Math.min(
        L,
        (L * (i + jepit((y - tara[i]) / Math.max(0.01, tara[i + 1] - tara[i]), 0, 1))) / 260,
      );
    };
    let u = -1;
    return (dj) => {
      if (!pj || !L) return;
      const y = S.y + S.H * 0.66 - pj.y,
        t = TENANG ? L : y < 0 ? 0 : cari(y);
      if (u < 0) u = t;
      u += (t - u) * (TENANG || !dj ? 1 : 1 - Math.exp(-dj * 4));
      if (Math.abs(u - kini) < 0.5) return;
      kini = u;
      ny.style.strokeDashoffset = L - u;
      const p = ny.getPointAtLength(u);
      kp.setAttribute("transform", `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
      kp.style.opacity = u > 4 && u < L - 4 ? 1 : 0;
    };
  }

  /* the book: its content is .sumber-dalil li (h3 reference, blockquote translation, p note and, when there is one, .ar the Arabic). With Arabic the pages turn as in a kitab: the next one is on the left */
  function buku(dk) {
    const E = (t, k, i) => {
        const e = D.createElement(t);
        if (k) e.className = k;
        if (i) e.textContent = i;
        return e;
      },
      DL = $$(".sumber-dalil li", dk).map((l) => [
        $("h3", l).textContent,
        $("blockquote", l).textContent,
        ($("p:not(.ar)", l) || {}).textContent,
        ($(".ar", l) || {}).textContent,
      ]),
      bu = $(".buku", dk),
      ki = $(".hal.kiri", dk),
      ka = $(".hal.kanan", dk),
      lm = $(".lembar", bu),
      bk = $(".arah.kiri", bu),
      bn = $(".arah.kanan", bu),
      rtl = !!DL[0][3];
    let kd = 0,
      animasi = null;
    const hal = (i) => {
      const [r, a, n, ar] = DL[i],
        x = E("div", "isi artinya"),
        y = E("div", "isi" + (ar ? " arab" : "")),
        t = E("div", "arti");
      t.append(E("p", "", a));
      x.append(E("h3", "ruj", r.replace(" · ", "\n")), t);
      if (ar) {
        const p = E("p", "ar", ar);
        p.lang = "ar";
        p.dir = "rtl";
        y.append(p);
        if (n) t.append(E("p", "sanad catat", n));
      } else y.append(E("p", "", n));
      const no = E("span", "no", `${i + 1}/${DL.length}`);
      return ar ? [[x, no], [y]] : [[x], [y, no]];
    };
    function ukur() {
      const x = $(".isi", ki),
        t = $(".arti", ki),
        y = $(".isi.arab", ka);
      if (!x) return;
      dk.style.removeProperty("--perlu");
      if (hp()) {
        x.style.setProperty("--f", 18);
        if (y) y.style.setProperty("--f", 28);
        return;
      }
      let f = 25,
        k = 0;
      x.style.setProperty("--f", f);
      while (f > 17 && t.scrollHeight > t.clientHeight + 1) x.style.setProperty("--f", --f);
      k = t.scrollHeight - t.clientHeight;
      if (y) {
        f = 44;
        y.style.setProperty("--f", f);
        while (f > 25 && y.scrollHeight > y.clientHeight + 1) y.style.setProperty("--f", --f);
        k = Math.max(k, y.scrollHeight - y.clientHeight);
      }
      if (k > 1) dk.style.setProperty("--perlu", bu.offsetHeight + k + 6 + "px");
    }
    const taruh = (i) => {
      const [a, b] = hal(i);
      ki.replaceChildren(...a);
      ka.replaceChildren(...b);
      ukur();
      const aw = i <= 0,
        ak = i >= DL.length - 1;
      bk.disabled = rtl ? ak : aw;
      bn.disabled = rtl ? aw : ak;
    };
    function ke(i, langsung) {
      i = jepit(i, 0, DL.length - 1);
      if (i === kd && !langsung) return;
      if (animasi) animasi();
      const m = i > kd !== rtl,
        lama = [ki, ka].map((e) => e.cloneNode(true));
      kd = i;
      taruh(i);
      if (langsung || TENANG || D.hidden) return;
      const [mu, pg] = lm.children,
        salin = (e, dari, k) => {
          e.className = k;
          e.replaceChildren(...[...dari.childNodes].map((n) => n.cloneNode(true)));
        };
      let A,
        tahan = null;
      lm.hidden = false;
      if (hp()) {
        const s = m ? -1 : 1;
        lm.className = "lembar dari-kiri";
        mu.className = "muka satu";
        mu.replaceChildren(
          ...lama.map((e, n) => {
            const q = e.cloneNode(true);
            q.removeAttribute("id");
            q.className = "hal " + (n ? "kanan" : "kiri");
            return q;
          }),
        );
        A = lm.animate(
          [
            { transform: "none", opacity: 1 },
            { transform: `translateX(${70 * s}%) rotate(${7 * s}deg)`, opacity: 0 },
          ],
          { duration: 420, easing: "cubic-bezier(.45,.05,.35,1)" },
        );
      } else {
        lm.className = "lembar " + (m ? "dari-kanan" : "dari-kiri");
        salin(mu, m ? lama[1] : lama[0], m ? "muka sisi-kanan" : "muka sisi-kiri");
        salin(pg, m ? ki : ka, m ? "punggungnya sisi-kiri" : "punggungnya sisi-kanan");
        tahan = lama[m ? 0 : 1];
        tahan.removeAttribute("id");
        tahan.setAttribute("aria-hidden", "true");
        tahan.style.zIndex = 1;
        (m ? ki : ka).after(tahan);
        A = lm.animate([{ transform: "rotateY(0)" }, { transform: `rotateY(${m ? -180 : 180}deg)` }], {
          duration: 760,
          easing: "cubic-bezier(.45,.05,.3,1)",
        });
        mu.animate([{ "--gelap": 0 }, { "--gelap": 0.3 }], 380);
      }
      const habis = () => {
        animasi = null;
        A.onfinish = null;
        A.cancel();
        lm.hidden = true;
        tahan && tahan.remove();
      };
      A.onfinish = habis;
      animasi = habis;
    }
    const geser = (d) => ke(kd + (rtl ? -d : d));
    bk.setAttribute("aria-label", rtl ? bu.dataset.berikut : bu.dataset.sebelum);
    bn.setAttribute("aria-label", rtl ? bu.dataset.sebelum : bu.dataset.berikut);
    taruh(0);
    S.saatUkur(ukur);
    W.on(bk, "click", () => geser(-1));
    W.on(bn, "click", () => geser(1));
    usap(bu, geser);
    T.push([dk, geser]);
    return { ke, tombol: rtl ? bk : bn };
  }
  W.Bagian = { hp, el, usap, panah: (q, f) => T.push([q, f]), garis, kelok, buku };
}
