/* A search field that types its own examples: <input data-ketik="sabar|hati yang gelisah|…"> inside a <form>. They go on
   while the field is empty, also with the cursor in it; they leave as soon as something is written and come back when it
   is emptied. Enter or the button on an empty field searches for the example that stands there, so every example must
   be one that finds something on that page. */
export function ketik(W) {
  var diam = matchMedia("(prefers-reduced-motion:reduce)");
  document.querySelectorAll("input[data-ketik]").forEach(function (q) {
    var C = q.dataset.ketik.split("|"),
      papan = q.closest(".papan") || q.parentElement,
      t = document.createElement("span"),
      kata = document.createElement("b"),
      tanda = document.createElement("i"),
      k = 0,
      n = C[0].length,
      arah = -1,
      jam = 0,
      lihat = false;
    t.className = "ketikan";
    t.setAttribute("aria-hidden", "true");
    t.append(kata, tanda);
    q.after(t);
    q.placeholder = "";
    papan.classList.add("mengetik");
    kata.textContent = C[0];
    function letak() {
      var g = getComputedStyle(q),
        kiri = parseFloat(g.paddingLeft) + parseFloat(g.borderLeftWidth),
        s = t.style,
        p = papan.style;
      s.left = q.offsetLeft + kiri + "px";
      s.width = Math.max(0, q.offsetWidth - kiri - parseFloat(g.paddingRight) - 2) + "px";
      s.top = q.offsetTop + "px";
      s.height = q.offsetHeight + "px";
      s.font = g.font;
      s.letterSpacing = g.letterSpacing;
      s.color = g.color;
      s.textShadow = g.textShadow;
      p.setProperty("--kx", q.offsetLeft + "px");
      p.setProperty("--ky", q.offsetTop + "px");
      p.setProperty("--kw", q.offsetWidth + "px");
      p.setProperty("--kh", q.offsetHeight + "px");
    }
    letak();
    W.on(window, "resize", letak);
    W.on(document, "cahaya", function () {
      W.setTimeout(letak, 60);
    });
    document.fonts && document.fonts.ready.then(letak);
    if (window.ResizeObserver) new W.ResizeObserver(letak).observe(q);
    new W.MutationObserver(letak).observe(q, { attributes: true, attributeFilter: ["class"] });
    function isi() {
      var ada = !!nilai();
      papan.classList.toggle("terisi", ada);
      if (ada) {
        clearTimeout(jam);
        jam = 0;
      } else if (!jam) jam = W.setTimeout(langkah, 900);
    }
    function langkah() {
      jam = 0;
      if (!lihat || document.hidden || nilai() || diam.matches) return;
      n += arah;
      var s = C[k];
      kata.textContent = s.slice(0, Math.max(0, n));
      var tunda = arah > 0 ? 58 + Math.random() * 48 : 22;
      if (arah > 0 && n >= s.length) {
        arah = -1;
        tunda = 2400;
        t.classList.add("tetap");
      } else t.classList.remove("tetap");
      if (arah < 0 && n <= 0) {
        arah = 1;
        n = 0;
        k = (k + 1) % C.length;
        tunda = 320;
      }
      jam = W.setTimeout(langkah, tunda);
    }
    /* page scripts change the value too (a result opened, the way back): the example has to know */
    var P = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    function nilai() {
      return P.get.call(q);
    }
    Object.defineProperty(q, "value", {
      configurable: true,
      get: nilai,
      set: function (v) {
        P.set.call(q, v);
        isi();
      },
    });
    function pakai() {
      if (arah > 0 && n < 3) k = (k + C.length - 1) % C.length;
      /* the last one seen */
      q.value = C[k];
      q.dispatchEvent(new Event("input", { bubbles: true }));
    }
    W.on(q, "input", isi);
    W.on(
      q,
      "keydown",
      function (e) {
        if (e.key !== "Enter" || e.isComposing || nilai().trim()) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        pakai();
        q.form.requestSubmit ? q.form.requestSubmit() : q.form.submit();
      },
      true,
    );
    var tb = q.form.querySelector("button");
    tb &&
      W.on(tb, "click", function () {
        if (!nilai().trim()) pakai();
      });
    W.on(document, "visibilitychange", isi);
    W.on(window, "pageshow", isi);
    new W.IntersectionObserver(function (x) {
      lihat = x[0].isIntersecting;
      if (lihat && !jam) jam = W.setTimeout(langkah, 1600);
    }).observe(papan);
    isi();
    if (!W.Ketik)
      W.Ketik = {
        get kini() {
          return kata.textContent;
        },
        get utuh() {
          return C[k];
        },
      };
  });
}
