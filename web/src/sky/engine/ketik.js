/* A search field with an example in it: <input data-ketik="sabar|hati yang gelisah|…"> inside a <form>. The first example
   stands there, still, as the field's placeholder: words that typed themselves made people think their phone did it.
   Enter or the button on an empty field searches for that example, so it must be one that finds something on that page.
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
    letak();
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
    const tb = q.form.querySelector("button");
    if (tb)
      W.on(tb, "click", () => {
        if (!q.value.trim()) pakai();
      });
  });
}
