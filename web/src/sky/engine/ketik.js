/* A search field with an example in it: <input data-ketik="sabar|hati yang gelisah|…"> inside a <form>. The first example
   stands there, still, as the field's placeholder: words that typed themselves made people think their phone did it.
   Enter or the button on an empty field searches for that example, so it must be one that finds something on that page.
   As soon as something is written, a round × at the end of the field empties it with one tap (owner, 1 Jan 2027).
   The class `mengetik` draws the hollow of glass behind the field (styles/dasar.css), from the measures set here. */
export function ketik(W) {
  document.querySelectorAll("input[data-ketik]").forEach((q) => {
    const contoh = q.dataset.ketik.split("|")[0],
      papan = q.closest(".papan") || q.parentElement;
    q.placeholder = contoh;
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
    x.setAttribute("aria-label", document.documentElement.lang === "en" ? "Clear" : "Hapus tulisan");
    x.innerHTML =
      '<svg viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12"/><path d="m8.700 8.700 8.600 8.600M17.300 8.700l-8.600 8.600"/></svg>';
    q.after(x);
    /* the button that searches may lie over the end of the field: the × stands before it */
    const isi = () => {
      const ujung = q.offsetLeft + q.offsetWidth,
        r = tb && tb.offsetParent === q.offsetParent && tb.offsetLeft < ujung ? ujung - tb.offsetLeft : 0;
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
