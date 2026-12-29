/* The running year above the Earth, 570 to 1900: city lights come on and go out, lands glow on the ground, events are named
   one after the other. Same rules as the globe the home page had before (lights, choice of events, path of the camera); the
   data is /atlas-globe/dunia.json, made by the atlas. engine/bumi.js paints it. Call after bumi(W):
   const M = W.Masa.pasang(B, {…}); M.tahun, M.ke(y), M.jalan, M.kabar, M.saatTahun(f) */
export function years(W) {
  const { jepit } = W.Langit,
    { vek } = W.Bumi,
    MIN = 570,
    MAX = 1900,
    AWAL = 1240;
  /* the Hijri year always stands beside the other one (from the atlas) */
  const jd = (y, m, d) => {
    const a = ((14 - m) / 12) | 0,
      Y = y + 4800 - a,
      M = m + 12 * a - 3,
      b = d + (((153 * M + 2) / 5) | 0) + 365 * Y + Math.floor(Y / 4);
    return y < 1583 ? b - 32083 : b - Math.floor(Y / 100) + Math.floor(Y / 400) - 32045;
  };
  const th = (J) => Math.floor((30 * (J - 1948440) + 10646) / 10631);
  const hijri = (y) => {
    if (y < 622) return W.data.before_hijra;
    const a = Math.max(1, th(jd(y, 1, 1))),
      b = Math.max(1, th(jd(y, 12, 31)));
    return a === b ? a + " H" : b - a > 1 ? a + 1 + " H" : a + "–" + b + " H";
  };

  /* the light of one place in the year y */
  function keadaan(p, y) {
    if (p.e != null) {
      const d = Math.abs(y - p.e),
        w = p.v || 30;
      return d <= w ? { tanda: 1 - (d / w) * 0.75 } : null;
    }
    if (p.a == null) return null;
    const sela = p.q || [],
      s = sela.find((q) => y >= q[0] && y < q[1]);
    if (s) return y - s[0] < 60 ? { padam: 1, umur: y - s[0] } : null;
    if (y >= p.a && (p.b == null || y < p.b))
      return { nyala: 1, umur: y - Math.max(p.a, ...sela.filter((q) => y >= q[1]).map((q) => q[1])) };
    return p.b != null && y >= p.b && y - p.b < 60 ? { padam: 1, umur: y - p.b } : null;
  }
  /* events need time to be seen: great cities first, then what still fits at that distance in years */
  function pilih(ev, tempat, jarak) {
    const besar = new Set(tempat.filter((p) => p.g).map((p) => p.i)),
      k = [];
    for (const e of ev.slice().sort((x, y) => besar.has(y[3]) - besar.has(x[3]) || x[0] - y[0]))
      if (k.every((o) => Math.abs(o[0] - e[0]) >= jarak)) k.push(e);
    return k.sort((x, y) => x[0] - y[0]);
  }
  /* the side of the Earth that faces us over the years: [year, longitude, latitude] */
  const JALUR = [
    [570, 46, 22],
    [680, 40, 24],
    [790, 30, 25],
    [900, 42, 24],
    [1040, 40, 24],
    [1160, 38, 22],
    [1240, 50, 21],
    [1300, 66, 17],
    [1400, 74, 16],
    [1470, 58, 20],
    [1530, 74, 15],
    [1620, 92, 10],
    [1730, 84, 12],
    [1810, 60, 16],
    [1900, 58, 18],
  ];
  function jalur(y) {
    let i = 1;
    while (i < JALUR.length - 1 && JALUR[i][0] < y) i++;
    const a = JALUR[i - 1],
      b = JALUR[i],
      w = b[0] - a[0],
      u = jepit((y - a[0]) / w, 0, 1),
      u2 = u * u,
      u3 = u2 * u,
      m = (k, j) => {
        const p = JALUR[Math.max(0, j - 1)],
          n = JALUR[Math.min(JALUR.length - 1, j + 1)];
        return (n[k] - p[k]) / (n[0] - p[0]);
      },
      di = (k) =>
        (2 * u3 - 3 * u2 + 1) * a[k] +
        (u3 - 2 * u2 + u) * w * m(k, i - 1) +
        (3 * u2 - 2 * u3) * b[k] +
        (u3 - u2) * w * m(k, i);
    return [di(1), di(2)];
  }

  /* lands are painted flat (longitude x latitude) on a small canvas; engine/bumi.js spreads it under its clear layer */
  const KOTAK = [-20, -17, 144, 60] /* west, south, east, north */,
    WARNA = ["#e6aa3c", "#6fc266", "#e2703f", "#34b8ae", "#bb7bd0", "#dcc163", "#5f9bea"];

  function pasang(B, op) {
    const o = Object.assign(
      {
        tahun: AWAL,
        laju: 11,
        lajuPeristiwa: 1.3,
        lama: 2.9,
        jarak: 34,
        lebar: 1024,
        tenang: false,
        ikutJalur: true,
        padu: 0.9,
      },
      op,
    );
    let tunggu = o.tunggu || 0; /* seconds a year brought along stands before it runs */
    const M = {
      tahun: jepit(o.tahun, MIN, MAX),
      jalan: !o.tenang,
      ikut: o.ikutJalur,
      siap: false,
      kabar: null,
      wilayah: 1,
      lampu: 1,
      titik: null,
      n: 0,
      unggah: false,
      kotak: [KOTAK[0] / 360 + 0.5, 0.5 - KOTAK[3] / 180, (KOTAK[2] - KOTAK[0]) / 360, (KOTAK[3] - KOTAK[1]) / 180],
      hijri,
      hidup: 0,
      D: null,
    };
    const pendengar = [];
    let D,
      tanah,
      spot,
      kabar2,
      g,
      k,
      kini = NaN,
      laju = 0,
      tahan = 0,
      mundur = null,
      luncur = null,
      tLukis = 0,
      lagi = false,
      geser = false;
    M.saatTahun = (f) => {
      pendengar.push(f);
      f(Math.round(M.tahun));
      return M;
    };
    const lapor = () => {
      const y = Math.round(M.tahun);
      if (y === kini) return;
      kini = y;
      pendengar.forEach((f) => f(y));
    };
    M.ke = (y, cepat) => {
      M.tahun = jepit(y, MIN, MAX);
      mundur = luncur = null;
      tahan = 0;
      geser = !!cepat;
      M.kabar = null;
      lapor();
      W.Situs && W.Situs.minta(1);
    };
    /* glide to a year */
    M.luncur = (y) => {
      y = jepit(y, MIN, MAX);
      if (o.tenang) return M.ke(y);
      mundur = null;
      geser = false;
      M.kabar = null;
      luncur = { a: M.tahun, b: y, t: 0, T: jepit(0.5 + Math.abs(y - M.tahun) / 500, 0.6, 1.8) };
      W.Situs && W.Situs.minta(1);
    };
    /* the event nearest to the year y, at most n years away */
    M.dekat = (y, n) => {
      let k = null,
        d = n + 0.01;
      if (D)
        for (const e of D.ev) {
          const q = e[0] > y ? (e[0] - y) * 4 : y - e[0];
          if (q < d) {
            d = q;
            k = e;
          }
        }
      return k;
    };
    /* how many lights are on at each step of years, smoothed */
    M.profil = (lk) => {
      const v = [];
      for (let y = MIN; y <= MAX; y += lk)
        v.push(
          D.places.reduce((n, p) => {
            const s = keadaan(p, y);
            return n + (s && s.nyala ? 1 : 0);
          }, 0),
        );
      return v.map((_, i) => {
        let a = 0,
          b = 0;
        for (let j = -5; j <= 5; j++) {
          const w = Math.exp((-j * j) / 9),
            q = v[i + j];
          if (q != null) {
            a += q * w;
            b += w;
          }
        }
        return a / b;
      });
    };
    M.mulai = (v) => {
      tunggu = 0;
      luncur = null;
      if (v && M.tahun >= MAX) {
        M.tahun = MIN;
        lapor();
      }
      geser = false;
      M.jalan = v;
      laju = 0;
      W.Situs && W.Situs.minta(1);
    };
    M.sebut = (e) => {
      M.kabar = e ? { teks: e[2], id: e[3], tahun: e[0], t: 0 } : null;
    };
    M.di = (id) => D && D.places.find((p) => p.i === id);
    M.keadaan = (p, y) => keadaan(p, y == null ? Math.round(M.tahun) : y);
    M.siapkan = (data) => {
      D = M.D = data;
      const s = D.s,
        L = o.lebar,
        T = Math.round((L * (KOTAK[3] - KOTAK[1])) / (KOTAK[2] - KOTAK[0]));
      k = document.createElement("canvas");
      k.width = L;
      k.height = T;
      M.kanvas = k;
      g = k.getContext("2d");
      const sx = L / (KOTAK[2] - KOTAK[0]),
        sy = T / (KOTAK[3] - KOTAK[1]);
      tanah = D.lands.map(([n, a, b, p, ar, rg]) => ({
        n,
        a,
        b,
        p,
        ar,
        rg,
        v: 0,
        w: WARNA[D.names[n][1]] || WARNA[0],
        jalan: null,
      }));
      M.jalanTanah = (f) => {
        if (f.jalan) return f.jalan;
        const q = new Path2D();
        for (const r of f.rg) {
          let x = 0,
            y = 0;
          for (let i = 0; i < r.length; i += 2) {
            x += r[i];
            y += r[i + 1];
            const X = (x / s - KOTAK[0]) * sx,
              Y = (KOTAK[3] - y / s) * sy;
            i ? q.lineTo(X, Y) : q.moveTo(X, Y);
          }
          q.closePath();
        }
        return (f.jalan = q);
      };
      spot = D.places.map((p) => ({ p, v: vek(p.c[0], p.c[1]), on: 0, off: 0, tanda: 0, baru: 9 }));
      M.spot = spot;
      M.tanah = tanah;
      M.titik = new Float32Array(spot.length * 8);
      kabar2 = pilih(D.ev, D.places, o.jarak);
      M.pilihan = kabar2;
      M.siap = true;
      tLukis = -1e9;
      W.Situs && W.Situs.minta(1);
      (o.saatSiap || (() => {}))(M);
    };
    M.muat = () => {
      if (M._m) return;
      M._m = 1;
      fetch("/atlas-globe/dunia.json")
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((data) => W.alive && M.siapkan(data))
        .catch(() => {});
    };
    const ke = (v, t, dt, s) => (o.tenang ? t : v < t ? Math.min(t, v + dt / s) : Math.max(t, v - dt / s));
    /* one step of time; bolehJalan = the Earth is in front and not paused */
    M.langkah = (dt, bolehJalan) => {
      if (!M.siap) return false;
      dt = Math.min(0.1, dt);
      lagi = false;
      let jln = M.jalan && bolehJalan;
      if (jln && tunggu > 0) {
        tunggu -= dt;
        jln = false;
        lagi = true;
      }
      M.hidup = Math.min(1, M.hidup + (o.tenang ? 1 : dt / 1.6));
      if (luncur) {
        luncur.t += dt / luncur.T;
        const u = Math.min(1, luncur.t),
          e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        M.tahun = luncur.a + (luncur.b - luncur.a) * e;
        if (u >= 1) luncur = null;
        lapor();
        lagi = true;
      } else if (jln) {
        if (mundur) {
          mundur.t += dt / 3.2;
          const u = Math.min(1, mundur.t),
            e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
          mundur.e = e;
          M.tahun = MAX + (MIN - MAX) * e;
          if (u >= 1) mundur = null;
        } else if (M.tahun >= MAX) {
          tahan += dt;
          if (tahan > 3) {
            tahan = 0;
            M.kabar = null;
            if (o.saatAkhir && o.saatAkhir(M) === false) return true;
            mundur = { t: 0, e: 0 };
          }
        } else {
          const y0 = M.tahun;
          laju += ((M.kabar ? o.lajuPeristiwa : o.laju) - laju) * (1 - Math.exp(-dt * (M.kabar ? 9 : 3)));
          M.tahun = Math.min(MAX, M.tahun + dt * laju);
          const e = kabar2.find((q) => q[0] > y0 && q[0] <= M.tahun);
          if (e) {
            M.tahun = e[0];
            M.sebut(e);
            if (o.saatPeristiwa) o.saatPeristiwa(e, M);
          }
        }
        lapor();
      }
      if (M.kabar) {
        if (jln) M.kabar.t += dt;
        if (M.kabar.t > o.lama) M.kabar = null;
      }
      /* the Earth turns along the path of the story */
      if (M.ikut && !B.seret && !B.tuju) {
        const a = jalur(MAX),
          b = jalur(MIN),
          q = mundur ? [a[0] + (b[0] - a[0]) * mundur.e, a[1] + (b[1] - a[1]) * mundur.e] : jalur(M.tahun),
          k_ = o.tenang ? 1 : 1 - Math.exp(-dt * 2.4),
          dl = ((q[0] - B.lon + 540) % 360) - 180;
        if (Math.abs(dl) > 0.02) lagi = true;
        if (M.awalJalur == null) {
          M.awalJalur = 1;
          B.lon = q[0];
          B.lat = q[1];
        } else {
          B.lon += dl * k_;
          B.lat += (q[1] - B.lat) * k_;
        }
      }
      const y = Math.round(mundur ? MIN : M.tahun),
        cepat = geser ? 0.22 : 1;
      let ubah = false;
      for (const f of tanah) {
        const t = f.a <= y && f.b >= y ? 1 : 0;
        if (f.v === t) continue;
        f.v = ke(f.v, t, dt, o.padu * cepat);
        ubah = lagi = true;
      }
      spot.forEach((q, i) => {
        const s = keadaan(q.p, y),
          on = s && s.nyala ? 1 : 0,
          off = s && s.padam ? 1 - s.umur / 60 : 0,
          td = (s && s.tanda) || 0;
        if (on && s.umur < 3 && !q._on) q.baru = 0;
        if (!on) q._on = 0;
        else q._on = 1;
        const l = [q.on, q.off, q.tanda];
        q.on = ke(q.on, on, dt, 0.9 * cepat);
        q.off = ke(q.off, off, dt, 0.7 * cepat);
        q.tanda = ke(q.tanda, td, dt, 0.7 * cepat);
        if (q.baru < 9) {
          q.baru += dt;
          lagi = true;
        }
        if (l[0] !== q.on || l[1] !== q.off || l[2] !== q.tanda) lagi = true;
        const j = i * 8;
        M.titik[j] = q.v[0];
        M.titik[j + 1] = q.v[1];
        M.titik[j + 2] = q.v[2];
        M.titik[j + 3] = q.on;
        M.titik[j + 4] = q.off;
        M.titik[j + 5] = q.tanda;
        M.titik[j + 6] = o.tenang ? 9 : q.baru;
        M.titik[j + 7] = (q.p.g ? 1 : 0) + (M.sorot === q.p.i || (M.kabar && M.kabar.id === q.p.i) ? 2 : 0);
      });
      M.n = spot.length;
      const t = performance.now();
      if (ubah || tLukis === -1e9) M._perlu = true;
      if (M._perlu && t - tLukis > (geser ? 50 : 90)) {
        M._perlu = false;
        tLukis = t;
        g.globalAlpha = 1;
        g.fillStyle = "#000";
        g.fillRect(0, 0, k.width, k.height);
        g.lineJoin = "round";
        const tb = k.width / 1024;
        for (const f of tanah) {
          if (f.v < 0.01) continue;
          const v = f.v * f.v * (3 - 2 * f.v),
            q = M.jalanTanah(f);
          g.globalAlpha = 0.56 * v;
          g.fillStyle = f.w;
          g.fill(q, "evenodd");
          g.globalAlpha = 0.95 * v;
          g.strokeStyle = f.w;
          g.lineWidth = 1.5 * tb;
          g.stroke(q);
        }
        g.globalAlpha = 1;
        M.unggah = true;
      }
      return jln || lagi || !!luncur || !!M._perlu || M.hidup < 1;
    };
    /* the digits keep one width, so the year doesn't shake */
    B.masa = M;
    lapor();
    return M;
  }
  const sel = (s) => String(s).replace(/\d/g, (d) => (d === "0" ? '<i class="o">0</i>' : `<i>${d}</i>`)),
    tulis = (el, y) => {
      el.innerHTML = `<b>${sel(y, 1)}&nbsp;M</b><s>·</s><span>${sel(hijri(y))}</span>`;
    };
  W.Masa = { pasang, hijri, keadaan, pilih, jalur, tulis, MIN, MAX, AWAL };
}
