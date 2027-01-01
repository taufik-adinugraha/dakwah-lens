/* What the reading pages share (`W.B`): copy, share, keep the screen on, full screen, remember a choice on this device,
   and jump at once to a far part of the page. The answer to a copy stands on the button itself; its words can come from
   the page: `data-tersalin`, `data-gagal`. Texts to copy come from the data, not from what `openTanwin` drew. */
export function b_bersama(W) {
  const S = W.Situs,
    D = document,
    akar = D.documentElement,
    B = {};
  const simpan = (k, v) => {
      try {
        localStorage.setItem(k, v);
      } catch (e) {}
    },
    ambil = (k) => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    };
  B.simpan = simpan;
  B.ambil = ambil;
  B.gulir = (y, langsung) =>
    scrollTo({ top: Math.max(0, y), behavior: S.TENANG || langsung ? "auto" : "smooth" });

  /* ---------- copy and share: the button itself says how it went ---------- */
  const kabar = (b, kata) => {
    if (!b) return;
    b._asli = b._asli || b.textContent;
    b.textContent = kata;
    clearTimeout(b._w);
    b._w = W.setTimeout(() => {
      b.textContent = b._asli;
    }, 5000);
    let l = D.getElementById("b-kabar");
    if (!l) {
      l = D.createElement("p");
      l.id = "b-kabar";
      l.className = "sr";
      l.setAttribute("role", "status");
      D.body.append(l);
    }
    l.textContent = kata;
  };
  B.salin = async (teks, b) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(teks);
      ok = true;
    } catch (e) {
      const t = D.createElement("textarea");
      t.value = teks;
      t.style.cssText = "position:fixed;left:0;top:0;opacity:0";
      D.body.append(t);
      t.select();
      try {
        ok = D.execCommand("copy");
      } catch (x) {}
      t.remove();
    }
    kabar(b, ok ? b?.dataset.tersalin || "Sudah di-copy" : b?.dataset.gagal || "Belum bisa di-copy");
  };
  B.bagi = async (o, b) => {
    if (navigator.share) {
      try {
        await navigator.share(o);
        return;
      } catch (e) {
        if (e && e.name === "AbortError") return;
      }
    }
    window.open(
      "https://wa.me/?text=" + encodeURIComponent([o.text, o.url].filter(Boolean).join("\n\n")),
      "_blank",
      "noopener",
    );
  };

  /* ---------- the screen stays on while one reads ---------- */
  let kunci = null,
    mau = false,
    lapor = null;
  B.bisaNyala = "wakeLock" in navigator;
  const minta = async () => {
    if (!mau || kunci || D.visibilityState !== "visible") return;
    if (!B.bisaNyala) {
      lapor && lapor(false);
      return;
    }
    try {
      kunci = await navigator.wakeLock.request("screen");
      W.on(kunci, "release", () => {
        kunci = null;
      });
      lapor && lapor(true);
    } catch (e) {
      lapor && lapor(false);
    }
  };
  B.nyala = (f, l) => {
    mau = f;
    if (l) lapor = l;
    if (f) minta();
    else if (kunci) {
      kunci.release().catch(() => {});
      kunci = null;
    }
  };
  W.on(document, "visibilitychange", minta);
  W.atEnd(() => B.nyala(false));

  B.penuh = (f) => {
    try {
      const r = f
        ? akar.requestFullscreen && akar.requestFullscreen({ navigationUI: "hide" })
        : D.fullscreenElement && D.exitFullscreen();
      if (r && r.catch) r.catch(() => {});
    } catch (e) {}
  };

  /* a link to a far part of the page arrives at once: scrolling past dozens of screens makes one dizzy */
  W.on(document, "click", (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'),
      t =
        a &&
        !e.defaultPrevented &&
        a.getAttribute("href").length > 1 &&
        D.getElementById(a.getAttribute("href").slice(1));
    if (!t || e.metaKey || e.ctrlKey) return;
    const y = t.getBoundingClientRect().top;
    if (Math.abs(y) < innerHeight * 2.5) return;
    e.preventDefault();
    history.pushState(null, "", a.getAttribute("href"));
    t.scrollIntoView({ behavior: "instant", block: "start" });
    if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1");
    t.focus({ preventScroll: true });
  });
  W.B = B;
}
