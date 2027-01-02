/* A search field that types its own examples: <input data-ketik="sabar|hati yang gelisah|…"> inside a <form>. They run as
   the field's placeholder, letter by letter, while the field is empty (owner, 28 Dec 2026 and 2 Jan 2027). They stop and
   make room as soon as one goes into the field: nobody should think the phone is typing. Where the page itself puts the
   cursor there (/cari on a laptop) they go on: the class `contoh-jalan` keeps them in sight. They also rest out of sight,
   in a hidden tab, and with "reduce motion". Enter or the button on an empty field searches for the example seen last, so
   every example must be one that finds something on that page.
   As soon as something is written, a round × at the end of the field empties it with one tap (owner, 1 Jan 2027).
   The class `mengetik` draws the hollow of glass behind the field (styles/dasar.css), from the measures set here. */
export function ketik(W) {
  document.querySelectorAll("input[data-ketik]").forEach((q) => {
    const C = q.dataset.ketik.split("|"),
      papan = q.closest(".papan") || q.parentElement,
      tenang = matchMedia("(prefers-reduced-motion: reduce)");
    let k = 0,
      n = C[0].length,
      maju = false,
      contoh = C[0],
      jam = 0,
      lihat = false,
      masuk = false;
    q.placeholder = contoh;
    const diam = () =>
      tenang.matches ||
      C.length < 2 ||
      !lihat ||
      document.hidden ||
      masuk ||
      !!q.value;
    const langkah = () => {
      jam = 0;
      if (diam()) {
        /* never half a word left standing */
        q.placeholder = contoh;
        n = C[(k = C.indexOf(contoh))].length;
        maju = false;
        return;
      }
      n += maju ? 1 : -1;
      q.placeholder = C[k].slice(0, n);
      let t = maju ? 85 : 32;
      if (maju && n >= C[k].length) {
        contoh = C[k];
        maju = false;
        t = 2100;
      } else if (!maju && n <= 0) {
        maju = true;
        k = (k + 1) % C.length;
        t = 350;
      }
      jam = W.setTimeout(langkah, t);
    };
    const jalan = (t = 1600) => {
      clearTimeout(jam);
      jam = W.setTimeout(langkah, t);
    };
    /* who goes into the field: a finger, the mouse, a key; not the page itself */
    const ganti = (v, t) => {
      masuk = v;
      papan.classList.toggle("contoh-jalan", !v);
      jalan(t);
    };
    papan.classList.add("contoh-jalan");
    for (const e of ["pointerdown", "keydown", "input"])
      W.on(q, e, () => ganti(true, 0));
    W.on(q, "keyup", (e) => e.key === "Tab" && ganti(true, 0));
    W.on(q, "blur", () => ganti(false));
    W.on(document, "visibilitychange", () => jalan());
    new W.IntersectionObserver((x) => {
      lihat = x[x.length - 1].isIntersecting;
      jalan();
    }).observe(q);
    papan.classList.add("mengetik");
    const letak = () => {
      const p = papan.style;
      p.setProperty("--kx", q.offsetLeft + "px");
      p.setProperty("--ky", q.offsetTop + "px");
      p.setProperty("--kw", q.offsetWidth + "px");
      p.setProperty("--kh", q.offsetHeight + "px");
    };
    const tb = q.form.querySelector("button"),
      x = document.createElement("button");
    x.type = "button";
    x.className = "kosongkan";
    x.hidden = true;
    x.setAttribute(
      "aria-label",
      document.documentElement.lang === "en" ? "Clear" : "Hapus tulisan",
    );
    x.innerHTML =
      '<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12"/><path d="m8.700 8.700 8.600 8.600M17.300 8.700l-8.600 8.600"/></svg>';
    q.after(x);
    /* the button that searches may lie over the end of the field: the × stands before it */
    const isi = () => {
      const ujung = q.offsetLeft + q.offsetWidth,
        r =
          tb && tb.offsetParent === q.offsetParent && tb.offsetLeft < ujung
            ? ujung - tb.offsetLeft
            : 0;
      x.hidden = !q.value;
      papan.style.setProperty("--kr", r + "px");
      q.style.paddingRight = q.value ? r + 46 + "px" : "";
    };
    letak();
    isi();
    W.on(q, "input", isi);
    W.on(window, "pageshow", isi);
    W.on(x, "click", () => {
      q.value = "";
      q.dispatchEvent(new Event("input", { bubbles: true }));
      q.focus();
    });
    W.on(window, "resize", letak);
    document.fonts && document.fonts.ready.then(letak);
    if (window.ResizeObserver) new W.ResizeObserver(letak).observe(q);
    const pakai = () => {
      q.value = contoh;
      q.dispatchEvent(new Event("input", { bubbles: true }));
    };
    W.on(
      q,
      "keydown",
      (e) => {
        if (e.key !== "Enter" || e.isComposing || q.value.trim()) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        pakai();
        q.form.requestSubmit ? q.form.requestSubmit() : q.form.submit();
      },
      true,
    );
    if (tb)
      W.on(tb, "click", () => {
        if (!q.value.trim()) pakai();
      });
  });
}
