/* Kontak: a letter that has reached us folds itself into a paper plane and flies out of the page. The form (Letter.tsx)
   asks for it with the event "surat-terkirim" and is told when the plane is gone. */
export function start(W) {
  const { $, $$, TENANG } = W.Situs,
    tb = $(".terbang"),
    sv = $("svg", tb),
    pg = $$("polygon", sv),
    gp = $(".pesawat", sv),
    ek = $(".ekor-t", sv);
  W.Ruang.pasang({ rapat: [2.4, 2.6], awan: 1, bulanRendah: true, tinggi: 1 });
  W.Ruang.tinta([$(".sambut")]);

  /* the shape of each stage; unit: half the width of the paper. Four planes: left wing, right wing, left fold, right fold */
  const T = (t) => [
    /* 0 the sheet, 1 two corners folded to the middle, 2 folded twice into a point, 3 the plane seen from the side */
    [
      [
        [0, -t],
        [-1, -t],
        [-1, 1 - t],
        [-1, t],
        [0, t],
      ],
      [
        [0, -t],
        [1, -t],
        [1, 1 - t],
        [1, t],
        [0, t],
      ],
      [
        [0, -t],
        [-1, -t],
        [-1, 1 - t],
      ],
      [
        [0, -t],
        [1, -t],
        [1, 1 - t],
      ],
    ],
    [
      [
        [0, -t],
        [-0.5, 0.5 - t],
        [-1, 1 - t],
        [-1, t],
        [0, t],
      ],
      [
        [0, -t],
        [0.5, 0.5 - t],
        [1, 1 - t],
        [1, t],
        [0, t],
      ],
      [
        [0, -t],
        [0, 1 - t],
        [-1, 1 - t],
      ],
      [
        [0, -t],
        [0, 1 - t],
        [1, 1 - t],
      ],
    ],
    [
      [
        [0, -t],
        [-0.3, 0],
        [-0.56, t * 0.8],
        [-0.5, t],
        [0, t],
      ],
      [
        [0, -t],
        [0.3, 0],
        [0.56, t * 0.8],
        [0.5, t],
        [0, t],
      ],
      [
        [0, -t],
        [0, t],
        [-0.16, t],
      ],
      [
        [0, -t],
        [0, t],
        [0.16, t],
      ],
    ],
    [
      [
        [1.25, -0.62],
        [0.2, -0.42],
        [-1.1, -0.12],
        [-0.5, 0.1],
        [-0.32, 0.16],
      ],
      [
        [1.25, -0.62],
        [0.6, 0.1],
        [0.12, 0.72],
        [-0.02, 0.5],
        [-0.1, 0.28],
      ],
      [
        [1.25, -0.62],
        [-0.32, 0.16],
        [-0.36, 0.74],
      ],
      [
        [1.25, -0.62],
        [-0.36, 0.74],
        [-0.1, 0.28],
      ],
    ],
  ];
  const WR = [
    ["#fbf1d6", "#fbf1d6", "#fbf1d6", "#fbf1d6"],
    ["#fbf1d6", "#f4e6c2", "#e9d5a4", "#dfc890"],
    ["#fff7e0", "#efdcae", "#dcc48a", "#cfb274"],
    ["#fffaf0", "#f3e4bd", "#d9c08a", "#b99a5c"],
  ];
  const cam = (a, b, u) => {
      const p = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)),
        x = p(a),
        y = p(b);
      return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * u))})`;
    },
    hal = (u) => u * u * (3 - 2 * u);
  const terbang = (sr, tiba) => {
    const r = sr.getBoundingClientRect(),
      k = tb.getBoundingClientRect(),
      s = r.width / 2,
      cx = innerWidth / 2 + (r.left + s - innerWidth / 2),
      cy = r.top - k.top + r.height / 2,
      bt = T(r.height / r.width),
      mulai = performance.now(),
      lipat = 1500,
      lari = 2300,
      x1 = innerWidth + 90,
      y1 = -r.top - k.height * 0.1 - 60;
    const jl = (u) => {
      const a = [
          [cx, cy],
          [cx - s * 0.9, cy + r.height * 0.16],
          [cx + s * 0.5, cy - r.height * 0.1],
          [x1, y1],
        ],
        v = 1 - u;
      return [0, 1].map(
        (i) => v ** 3 * a[0][i] + 3 * v * v * u * a[1][i] + 3 * v * u * u * a[2][i] + u ** 3 * a[3][i],
      );
    };
    tb.hidden = false;
    let jejak = "";
    const f = (n) => {
      const t = n - mulai,
        q = Math.min(2.999, (t / lipat) * 3),
        i = q | 0,
        u = hal(Math.min(1, (q - i) * 1.12)),
        e = Math.max(0, Math.min(1, (t - lipat) / lari)),
        kc = 1 - 0.1 * hal(Math.min(1, t / lipat)),
        sk = s * (kc - 0.1 - (i === 2 ? 0.52 * u : 0)) * (1 - 0.62 * e);
      pg.forEach((p, j) => {
        p.setAttribute(
          "points",
          bt[i][j]
            .map((a, m) =>
              a
                .map((v, d) =>
                  (
                    (v + (bt[i + 1][j][m][d] - v) * u) *
                    (t < lipat ? s * (1 - (0.1 * q) / 3 - (i === 2 ? 0.52 * u : 0)) : sk)
                  ).toFixed(1),
                )
                .join(),
            )
            .join(" "),
        );
        p.setAttribute("fill", cam(WR[i][j], WR[i + 1][j], u));
      });
      const uj = e * e * (1.7 - 0.7 * e),
        p = jl(uj),
        z = jl(Math.min(1, uj + 0.012)),
        sd = e > 0 ? Math.atan2(z[1] - p[1], z[0] - p[0]) * 57.3 + 24 : 0;
      gp.setAttribute(
        "transform",
        `translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(sd * Math.min(1, e * 6)).toFixed(1)})`,
      );
      if (e > 0.02) {
        jejak += (jejak ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1);
        ek.setAttribute("d", jejak);
      }
      if (e < 1) W.requestAnimationFrame(f);
      else {
        tiba();
        hilang();
      }
    };
    /* the trail fades after the plane */
    const hilang = () => {
      const pudar = ek.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1400, fill: "forwards" });
      pudar.onfinish = () => {
        ek.setAttribute("d", "");
        pudar.cancel();
        tb.hidden = true;
      };
    };
    W.requestAnimationFrame(f);
  };
  W.on(document, "surat-terkirim", (e) => {
    if (TENANG || !e.detail.sheet) return;
    e.preventDefault();
    terbang(e.detail.sheet, e.detail.arrived);
  });
}
