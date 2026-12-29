/* The small Earth beside the name of the part one is in: lit from any side, no WebGL. */
import { GAMBAR } from "./pictures";

const R = Math.PI / 180;
export const vek = (lon, lat) => {
  const c = Math.cos(lat * R);
  return [c * Math.sin(lon * R), Math.sin(lat * R), c * Math.cos(lon * R)];
};
export const arah = (lon, lat) => {
  const l = lon * R,
    f = lat * R,
    sl = Math.sin(l),
    cl = Math.cos(l),
    sf = Math.sin(f),
    cf = Math.cos(f);
  return [cl, 0, -sl, -sf * sl, cf, -sf * cl, cf * sl, sf, cf * cl];
}; // columns: east, north, towards us

export function bumi_kecil(W) {
  const { jepit, halus } = W.Langit;

  /* worked out point by point on an ordinary canvas; terang = 0 (dark) to 1 (full day) */
  let peta = null;
  const tunggu = [];
  function bacaPeta(f) {
    if (peta) return f(peta);
    tunggu.push(f);
    if (tunggu.length > 1) return;
    const im = new Image();
    im.onload = () => {
      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 128;
      const g = c.getContext("2d", { willReadFrequently: true });
      g.drawImage(im, 0, 0, 256, 128);
      peta = g.getImageData(0, 0, 256, 128).data;
      tunggu.splice(0).forEach((k) => k(peta));
    };
    im.src = GAMBAR.bumiKecil;
  }
  function kecil(kanvas, op) {
    const o = Object.assign({ terang: 1, lon: 78, lat: 12, sisi: 0.35 }, op),
      g = kanvas.getContext("2d");
    let dasar = null,
      s = 0,
      lama = -1,
      nx,
      ny,
      nz,
      id;
    const siap = () => {
      const cw = kanvas.clientWidth || 28;
      const n = Math.round(Math.min(160, cw * Math.min(3, devicePixelRatio || 1) * (o.kali || 1.6)));
      if (n === s && dasar) return;
      s = kanvas.width = kanvas.height = n;
      id = g.createImageData(s, s);
      dasar = new Float32Array(s * s * 4);
      nx = new Float32Array(s * s);
      ny = nx.slice();
      nz = nx.slice();
      const m = arah(o.lon, o.lat),
        r = s / 2 - 0.75;
      for (let y = 0; y < s; y++)
        for (let x = 0; x < s; x++) {
          const i = y * s + x,
            a = (x + 0.5 - s / 2) / r,
            b = -(y + 0.5 - s / 2) / r,
            d = Math.sqrt(a * a + b * b);
          dasar[i * 4 + 3] = jepit((1 - d) * r + 0.5, 0, 1);
          const q = Math.min(1, d),
            u = d > 0 ? q / d : 0,
            X = a * u,
            Y = b * u,
            Z = Math.sqrt(1 - q * q);
          nx[i] = X;
          ny[i] = Y;
          nz[i] = Z;
          const ex = m[0] * X + m[3] * Y + m[6] * Z,
            ey = m[1] * X + m[4] * Y + m[7] * Z,
            ez = m[2] * X + m[5] * Y + m[8] * Z;
          const fu = (Math.atan2(ex, ez) / 6.2831853 + 0.5) * 256 - 0.5,
            fv = jepit((0.5 - Math.asin(jepit(ey, -1, 1)) / Math.PI) * 128 - 0.5, 0, 126.9),
            iu = Math.floor(fu),
            iv = Math.floor(fv),
            du = fu - iu,
            dv = fv - iv;
          for (let c = 0; c < 3; c++) {
            const t = (p, w) => peta[(w * 256 + ((p + 256) % 256)) * 4 + c];
            dasar[i * 4 + c] =
              (t(iu, iv) * (1 - du) + t(iu + 1, iv) * du) * (1 - dv) +
              (t(iu, iv + 1) * (1 - du) + t(iu + 1, iv + 1) * du) * dv;
          }
        }
      lama = -1;
    };
    const lukis = (p) => {
      if (!dasar || Math.abs(p - lama) < 0.003) return;
      lama = p;
      const th = Math.PI * (1 - jepit(p, 0, 1)) * 0.94,
        lx = -Math.sin(th) * Math.cos(o.sisi),
        ly = Math.sin(th) * Math.sin(o.sisi) + 0.22 * Math.cos(th),
        lz = Math.cos(th),
        ll = Math.hypot(lx, ly, lz),
        D = id.data;
      for (let i = 0, n = s * s; i < n; i++) {
        const j = i * 4,
          a = dasar[j + 3];
        if (!a) {
          D[j + 3] = 0;
          continue;
        }
        const sd = (nx[i] * lx + ny[i] * ly + nz[i] * lz) / ll,
          k = halus(-0.1, 0.22, sd),
          t = 0.55 + 0.62 * halus(-0.1, 0.8, sd),
          h = (1 - Math.exp(-0.09 / (nz[i] + 0.08))) * k;
        for (let c = 0; c < 3; c++) {
          const terang = Math.min(255, (dasar[j + c] * 1.22 + 10) * t),
            gelap = dasar[j + c] * [0.1, 0.15, 0.24][c] + [8, 20, 46][c];
          let v = gelap + (terang - gelap) * k;
          v += ([150, 200, 250][c] - v) * h * 0.85;
          D[j + c] = v;
        }
        D[j + 3] = 255 * a;
      }
      g.putImageData(id, 0, 0);
    };
    const B = {
      kanvas,
      get terang() {
        return o.terang;
      },
      atur(p) {
        o.terang = p;
        lukis(p);
      },
      ulang() {
        if (peta) {
          siap();
          lama = -1;
          lukis(o.terang);
        }
      },
    };
    bacaPeta(() => {
      siap();
      lukis(o.terang);
      kanvas.classList.add("hidup");
    });
    return B;
  }
  W.Bumi = { kecil, arah, vek };
}
