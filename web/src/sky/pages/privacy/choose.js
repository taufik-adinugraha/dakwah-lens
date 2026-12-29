/* Used by Privasi, Ketentuan and Cara Kerja: click a thing, and its sentence from the full text appears below it.
   The sentence stands once in the page, in the scroll: `data-isi` on the button is the id of it. */
export function choices(W) {
  const { $, $$, TENANG } = W.Situs,
    { hp } = W.Bagian,
    D = document;

  /** The words before the first full stop, colon or dash are the name of the point: they stand out. */
  const parts = (id) => {
    const e = D.getElementById(id),
      name = $("dt", e);
    if (name) return [name.textContent + " ", $("dd", e).textContent];
    const text = e.textContent,
      start = (text.match(/^[^.:—]{2,60}(?=[.:—])/) || [""])[0];
    return [start, text.slice(start.length)];
  };
  const say = (p, [name, rest]) => {
    const s = D.createElement("span");
    s.className = "masuk-teks";
    if (name) {
      const b = D.createElement("b");
      b.textContent = name;
      s.append(b);
    }
    s.append(rest);
    p.replaceChildren(s);
  };
  /** Brings a sentence into view that appeared below the screen or above it (a phone), and no further than that. */
  const inView = (p) => {
    const r = p.getBoundingClientRect(),
      top = hp() ? 70 : 84,
      over = Math.min(r.bottom - (window.innerHeight - (hp() ? 78 : 16)), r.top - top),
      by = over > 0 ? over : Math.min(0, r.top - top);
    if (by) window.scrollBy({ top: by, behavior: TENANG ? "auto" : "smooth" });
  };
  /** Buttons with `data-isi` in `box`, one sentence in `p`. `more(i)` runs after a choice. */
  const group = (box, p, more) => {
    const all = $$("[data-isi]", box);
    all.forEach((b, i) =>
      W.on(b, "click", () => {
        all.forEach((x) => x.setAttribute("aria-pressed", x === b));
        say(p, parts(b.dataset.isi));
        if (more) more(i);
        inView(p);
      }),
    );
  };
  /** The same for things on one line (`.enam`): the first is chosen, and the arrow keys go on from there. */
  const line = (section) => {
    const p = $(".terang", section),
      all = $$("[data-g]", section);
    let now = 0;
    const pick = W.Bagian.garis($(".enam", section), {
      hp: all.length === 4 ? 2 : 3,
      sk: 1.22,
      skHp: 0.84,
      klik: (i) => {
        to(i);
        inView(p);
      },
    });
    const to = (i) => {
      now = i;
      pick(i);
      say(p, parts(all[i].dataset.isi));
    };
    to(0);
    W.Bagian.panah(section, (d) => to((now + d + all.length) % all.length));
  };
  return { say, inView, group, line };
}
