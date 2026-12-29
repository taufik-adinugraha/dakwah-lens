/** The two graphs of lit glass: the tone of the theme in the middle as a ring, and the week's largest topics as blocks. */
export function numbers(W) {
  const S = W.Situs,
    { $, $$, TENANG } = S,
    D = document;
  const colours = (names) => {
    const s = getComputedStyle(D.documentElement);
    return names.map((n) => W.Batang.rgb(s.getPropertyValue(n).trim()));
  };
  /** Runs now and each time the light changes. */
  const inEveryLight = (fn) => {
    fn();
    W.on(D, "cahaya", () => W.setTimeout(fn, 30));
  };
  const draw = [];

  /* the largest topics of the week, rising when they come into view */
  const link = $(".batang-r");
  if (link) {
    const values = link.dataset.v.split(",").map(Number),
      stage = W.Batang.panggung($("canvas", link), { mata: [0.5, 1.1], jauh: 900, lantai: 196, pantul: 40 });
    let risen = 0,
      drawn = 0,
      last = 0,
      c = [];
    inEveryLight(() => {
      c = colours(["--b1", "--b2", "--e1", "--e2"]);
    });
    S.saatUkur(() => {
      stage.ukur();
      drawn = 0;
    });
    draw.push((t, dt) => {
      const r = link.getBoundingClientRect();
      if (r.bottom < -60 || r.top > innerHeight - 90 || !stage.w) return;
      risen = TENANG ? 1 : Math.min(1, risen + dt / 1.7);
      if (risen === 1 && drawn === 1 && t - last < 0.062) return;
      last = t;
      drawn = risen;
      const step = (stage.w - 68) / values.length,
        wide = Math.min(44, step * 0.62);
      stage.gambar(
        values.map((v, i) => {
          const u = 1 - Math.pow(1 - Math.min(1, Math.max(0, risen * 1.7 - i * 0.09)), 3),
            h = Math.max(5, ((158 * v) / values[0]) * u),
            x = 34 + step * (i + 0.5);
          return {
            x0: x - wide / 2,
            x1: x + wide / 2,
            y0: 196 - h,
            y1: 196,
            z: wide * 0.9,
            r: 4,
            sb: "y",
            w: i ? [c[0], c[1]] : [c[2], c[3]],
            f: i * 0.137,
            pt: 1,
          };
        }),
        t,
      );
    });
  }

  /* positive, neutral, negative: the largest is written in the middle, the names of the others beside their part */
  const ring = $(".nada-r");
  let show = () => {};
  if (ring) {
    const names = $$("em", ring),
      stage = W.Batang.panggung($("canvas", ring), { mata: [0.5, 0.62], jauh: 900 }),
      share = new Intl.NumberFormat(D.documentElement.lang === "en" ? "en-GB" : "id-ID");
    let now = [0, 0, 0],
      from = now,
      to = now,
      done = 0,
      last = 0,
      c = [];
    inEveryLight(() => {
      c = colours(["--n1", "--n2", "--n3", "--n4", "--n5", "--n6"]);
    });
    S.saatUkur(() => stage.ukur());
    show = (tone) => {
      ring.hidden = !tone;
      if (!tone || String(tone) === String(to)) return;
      from = now;
      to = tone;
      done = 0;
      const most = tone.indexOf(Math.max(...tone));
      $(".tengah b", ring).textContent = share.format(tone[most]) + "%";
      $(".tengah i", ring).textContent = names[most].textContent;
      names.forEach((e, k) => e.classList.toggle("kini", k === most));
    };
    draw.push((t, dt) => {
      if (ring.hidden) return;
      const r = ring.getBoundingClientRect();
      if (r.bottom < -40 || r.top > innerHeight - 70 || !r.width) return;
      if (!stage.w) stage.ukur();
      if (!stage.w || (done >= 1 && t - last < 0.062)) return;
      done = TENANG ? 1 : Math.min(1, done + dt / 1.2);
      last = t;
      const u = 1 - Math.pow(1 - done, 3),
        R = 88,
        q = 10,
        cx = stage.w / 2,
        gap = (q + 4) / R,
        parts = [];
      let a = -0.62;
      now = to.map((v, i) => from[i] + (v - from[i]) * u);
      now.forEach((v, i) => {
        const l = (v / 100) * 6.2831853,
          m = a + l / 2,
          sx = Math.sin(m),
          sy = -Math.cos(m),
          e = names[i];
        if (v > 0.3)
          parts.push({
            cx,
            cy: 125,
            R,
            r: q,
            a0: a + gap,
            a1: Math.max(a + gap + 0.001, a + l - gap),
            w: [c[i * 2], c[i * 2 + 1]],
            ny: 0,
            f: i * 0.31,
            k: 1,
          });
        const x = cx + sx * (R + q + 12) + ((sx - 1) * e.offsetWidth) / 2,
          y = 125 + sy * (R + q + 10) + ((sy - 1) * e.offsetHeight) / 2;
        e.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
        a += l;
      });
      stage.gambar(parts, t);
    });
  }

  return { show, draw: (t, dt) => draw.forEach((fn) => fn(t, dt)) };
}
