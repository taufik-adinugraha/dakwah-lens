/* Lapang: the sky of every page (colours from edge to edge, stars, sun or crescent, large clouds, three layers of
 * silhouetted ground) and everything of that sky that stands in the page itself. */
import { GAMBAR, RASIO_AWAN } from "./pictures";

export function lapang(W) {
  const Z = W.Langit,
    { jepit, halus, campur, kuas } = Z,
    D = document,
    akar = D.documentElement,
    hx = (s) => [0, 2, 4].map((i) => parseInt(s.substr(i, 2), 16)),
    n3 = (c) => [c[0] / 255, c[1] / 255, c[2] / 255],
    cv = (a, b, u) => a.map((x, i) => campur(x, b[i], u));

  /* w: colours from the horizon to the top on the side away from the light, v: on the side of the light; the two blend
     across the width of the screen. TT: their heights. t: the nearest ground. gl: glow round the sun or moon (reach,
     strength, colour). mt: radius in px, strength, 1 = crescent. as: clouds, direct light / edge / sky above / from below.
     d1, d2: the deep sky above. bt: stars up there, bintang: stars above the horizon. tinta: 1 = light ink.
     The rest is read by bumi.js: L direction of the light, lc its colour, lk strength, la light from the sky, kota city lights,
     lampu the lights of the places, air the colour of water */
  const TT = [0, 0.07, 0.2, 0.4, 0.62, 1.04];
  const LAP = {
    pagi: {
      w: ["ffcf92", "fcc09b", "eeaab0", "b096d2", "5563c0", "2c3c96"],
      v: ["ffe6a4", "ffd89a", "ffc2a2", "dfb0c8", "6a72cc", "4155b4"],
      t: "6a5a86",
      gl: [0.6, 0.6, "fff0c8"],
      mt: [21, 1, 0],
      as: [
        [1.04, 0.88, 0.76],
        [0.6, 0.36, 0.2],
        [0.52, 0.5, 0.72],
        [0.28, 0.19, 0.24],
      ],
      ak: 1,
      d1: "573a92",
      d2: "2c1d5e",
      bt: 0.34,
      bintang: 0,
      tinta: 0,
      L: [0.8, 0.26, 0.5],
      lc: "ffdcae",
      lk: 1.05,
      la: 0.32,
      kota: 0,
      lampu: 0.9,
      air: "24558c",
    },
    siang: {
      w: ["ffe9c4", "d9f1e4", "8edeed", "3aa9ef", "125fc6", "08348c"],
      v: ["ffe6ae", "fff0cc", "c6eee6", "66c6f4", "1a6fd4", "0d4aae"],
      t: "3f8fc4",
      gl: [0.66, 0.42, "fff3cf"],
      mt: [20, 0, 0],
      as: [
        [0.98, 0.96, 0.91],
        [0.12, 0.1, 0.06],
        [0.42, 0.57, 0.74],
        [0.32, 0.4, 0.47],
      ],
      ak: 1,
      d1: "0c47a6",
      d2: "06286c",
      bt: 0.16,
      bintang: 0,
      tinta: 0,
      L: [0.5, 0.56, 0.66],
      lc: "ffffff",
      lk: 1.08,
      la: 0.42,
      kota: 0,
      lampu: 1,
      air: "0e4d92",
    },
    sore: {
      w: ["ffb25c", "ee7449", "b03f6c", "6f3a92", "342f82", "141852"],
      v: ["ffd582", "ffa055", "d4566f", "8c4699", "443a93", "1e2468"],
      t: "2a1a44",
      gl: [0.55, 0.52, "ffce86"],
      mt: [23, 1, 0],
      as: [
        [1.0, 0.62, 0.48],
        [0.98, 0.46, 0.24],
        [0.34, 0.24, 0.48],
        [0.28, 0.12, 0.2],
      ],
      ak: 1,
      d1: "4a1a58",
      d2: "240c3a",
      bt: 0.8,
      bintang: 0.26,
      tinta: 1,
      L: [0.84, 0.2, 0.46],
      lc: "ffb877",
      lk: 1.08,
      la: 0.32,
      kota: 0.8,
      lampu: 1,
      air: "26275a",
    },
    malam: {
      w: ["3a7f97", "2c6690", "23468a", "1f2c72", "11174a", "04081c"],
      v: ["e0a47c", "96718f", "4a4f92", "2c3079", "171c55", "070b26"],
      t: "060f2a",
      gl: [0.42, 0.26, "7fa0e0"],
      mt: [17, 1, 1],
      as: [
        [0.44, 0.54, 0.8],
        [0.24, 0.22, 0.34],
        [0.075, 0.11, 0.26],
        [0.04, 0.05, 0.13],
      ],
      ak: 0.92,
      d1: "060b26",
      d2: "040716",
      bt: 1,
      bintang: 1,
      tinta: 1,
      L: [0.72, 0.52, 0.34],
      lc: "bcd4ff",
      lk: 0.88,
      la: 0.62,
      kota: 1.15,
      lampu: 1.25,
      air: "08204a",
    },
  };
  for (const k in LAP) {
    const s = LAP[k];
    s.nama = k;
    s.w = s.w.map(hx);
    s.v = s.v.map(hx);
    for (const n of ["t", "lc", "air", "d1", "d2"]) s[n] = hx(s[n]);
    s.glw = hx(s.gl[2]);
  }
  function antara(a, b, u) {
    const o = Object.assign({}, b, {
      nama: b.nama,
      _j: null,
      w: a.w.map((c, i) => cv(c, b.w[i], u)),
      v: a.v.map((c, i) => cv(c, b.v[i], u)),
      as: a.as.map((c, i) => cv(c, b.as[i], u)),
      gl: [campur(a.gl[0], b.gl[0], u), campur(a.gl[1], b.gl[1], u)],
      mt: u < 0.5 ? [a.mt[0], a.mt[1] * (1 - u * 2), a.mt[2]] : [b.mt[0], b.mt[1] * (u * 2 - 1), b.mt[2]],
    });
    for (const k of ["t", "lc", "air", "glw", "L", "d1", "d2"]) o[k] = cv(a[k], b[k], u);
    for (const k of ["bt", "bintang", "lk", "la", "kota", "lampu", "ak"]) o[k] = campur(a[k], b[k], u);
    return o;
  }
  /* 14 colours at equal steps along a smooth curve, so no band shows in the gradient. Two rows: far side and light side */
  const N = 14,
    TG = 1.04,
    deret = (q) => {
      const T = TT,
        o = [];
      for (let i = 0; i < N; i++) {
        const v = (i / (N - 1)) * TG;
        let k = 1;
        while (k < 5 && T[k] < v) k++;
        const a = k - 1,
          h = T[k] - T[a],
          u = jepit((v - T[a]) / h, 0, 1),
          m = (j) =>
            j === 0
              ? (c) => (q[1][c] - q[0][c]) / (T[1] - T[0])
              : j === 5
                ? (c) => (q[5][c] - q[4][c]) / (T[5] - T[4])
                : (c) => {
                    const p = (q[j][c] - q[j - 1][c]) / (T[j] - T[j - 1]),
                      r = (q[j + 1][c] - q[j][c]) / (T[j + 1] - T[j]);
                    return p * r <= 0 ? 0 : (2 * p * r) / (p + r);
                  },
          ma = m(a),
          mb = m(k),
          u2 = u * u,
          u3 = u2 * u;
        for (let c = 0; c < 3; c++)
          o.push(
            jepit(
              (2 * u3 - 3 * u2 + 1) * q[a][c] +
                (u3 - 2 * u2 + u) * h * ma(c) +
                (3 * u2 - 2 * u3) * q[k][c] +
                (u3 - u2) * h * mb(c),
              0,
              255,
            ) / 255,
          );
      }
      return o;
    };
  const jenjang = (s) => s._j || (s._j = [deret(s.w), deret(s.v)]);
  /* the colour of the sky at any point (0..1), the same sum as on the canvas */
  const sisi = (x, v) => halus(-0.05, 1.08, x + (0.5 - v) * 0.22),
    tinggi = (s, c, x, v) => {
      if (v <= 1) return c;
      const a = halus(1, 1.7, v),
        b = halus(1.62, 2.3, v),
        m = (0.86 + 0.3 * sisi(x, 1.04)) / 255;
      return c.map((q, i) => campur(campur(q, s.d1[i] * m, a), s.d2[i] * m, b));
    },
    warnaDi = (s, x, v) => tinggi(s, warnaBawah(s, x, Math.min(v, 1.04)), x, v),
    warnaBawah = (s, x, v) => {
      const j = jenjang(s),
        f = jepit(v / TG, 0, 1) * (N - 1),
        i = Math.min(N - 2, Math.floor(f)),
        u = f - i,
        m = sisi(x, v);
      return [0, 1, 2].map((c) =>
        campur(
          campur(j[0][i * 3 + c], j[0][i * 3 + 3 + c], u),
          campur(j[1][i * 3 + c], j[1][i * 3 + 3 + c], u),
          m,
        ),
      );
    };

  const VP =
    "attribute vec2 a;uniform vec4 uK;uniform vec2 uRes;varying vec2 p,t;void main(){t=a;p=uK.xy+a*uK.zw;gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}";
  const FL = `precision highp float;varying vec2 p;uniform vec2 uRes;uniform vec3 uS[${N}],uV[${N}],uGw;uniform vec4 uMt;uniform vec2 uGl;uniform vec3 uD1,uD2;uniform float uFs,uBin,uT,uGs,uHr,uBt,uRp,uSd,uJh;
float h1(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x);}
float vn(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 bt(vec2 q,float c,float ada,float r0,float r1,float k0,float k1){vec2 g=q/c,i=floor(g),f=fract(g);if(h1(i+c)>ada)return vec3(0.);vec2 o=.14+.72*vec2(h1(i+c+7.),h1(i+c+19.));float m=h1(i+c+31.);m*=m*m;float d=length(f-o)*c,r=mix(r0,r1,m),w=h1(i+c+47.),tw=1.+step(.70,w)*.5*sin(uT*(.35+1.1*w)+w*41.);return mix(vec3(.70,.83,1.),vec3(1.,.92,.78),h1(i+c+61.))*(exp(-d*d/(r*r))+m*.10*exp(-d/(r*2.4)))*mix(k0,k1,m)*tw;}
void main(){float v0=(uHr-p.y)/uRes.y*uRp,ts=smoothstep(1.05,2.1,v0),v=clamp(v0/${TG.toFixed(2)},0.,1.)*${(N - 1).toFixed(1)};vec3 c=uS[0],cv=uV[0];${Array.from({ length: N - 1 }, (_, i) => `{float k=clamp(v-${i}.,0.,1.);c=mix(c,uS[${i + 1}],k);cv=mix(cv,uV[${i + 1}],k);}`).join("")}
 c=mix(c,cv,smoothstep(-.05,1.08,p.x/uRes.x+(.5-min(v0,1.04))*.22));
 {float m=.86+.30*smoothstep(-.05,1.08,p.x/uRes.x-.1188);c=mix(mix(c,uD1*m,smoothstep(1.,1.70,v0)),uD2*m,smoothstep(1.62,2.30,v0));}
 float D=max(uRes.y,uRes.x*.62);vec2 e=(p-uMt.xy)/D;float g=length(e*vec2(.86,1.));
 c*=1.-.08*smoothstep(.35,1.6,g)*(.35+.65*min(v0,1.));

#ifdef SENDIRI
 vec3 c0=c+(1.-c)*uGw*uGl.y*exp(-g*g/(uGl.x*uGl.x*.42))*.62;
#endif
 c+=(1.-c)*uGw*uGl.y*(exp(-g*g/(uGl.x*uGl.x*.42))*.62+exp(-g/(uGl.x*.16))*.38*uMt.w*uSd);
#ifndef SENDIRI
 if(uBin>0.||v0>1.05){float at=max(smoothstep(.12,.62,v0)*uBin,ts*uBt);vec2 q=p+vec2(uGs,0.),r=vec2(q.x*.83+q.y*.56,q.y*.83-q.x*.56)/D;float yb=r.y+.02+.05*sin(r.x*3.1);float pt=exp(-yb*yb/.030)*(.45+.75*vn(r*vec2(3.2,5.)+4.)),ds=vn(r*vec2(7.,13.)+9.)*.6+vn(r*vec2(17.,29.))*.4;
  c+=mix(vec3(.50,.52,.98),vec3(.80,.60,.80),ds)*pt*(.18+.82*ds*ds*1.5)*.150*at;float r1=smoothstep(uMt.z*1.5,uMt.z*9.,length(p-uMt.xy));
  c+=(bt(q,17.,.24+.34*pt,.52,.74,.10,.42)+bt(q,47.,.36,.62,.95,.30,.95)+bt(q,151.,.44,.95,1.32,.85,1.25))*at*mix(1.,r1,uMt.w);}
#endif
 if(uMt.w*uSd>0.){vec2 n=(p-uMt.xy)/uMt.z;float r=length(n),a=smoothstep(1.+.75/uMt.z,1.-.75/uMt.z,r);
  if(uFs<.5){vec3 sc=mix(vec3(1.,.985,.92),uGw,smoothstep(.1,1.,r)*.7);float kb=smoothstep(-.45,1.05,n.y);a=smoothstep(1.02+.16*kb,.96-.22*kb,r)*(1.-.80*kb);float j=max(0.,r-.86);c+=(1.-c)*sc*(.62*exp(-j*1.7)+.26*exp(-j*.42))*uMt.w*(1.-.35*kb);c=mix(c,sc,a*uMt.w);}
  else{float z=sqrt(max(0.,1.-min(1.,r*r)));float s=dot(vec3(n.x,-n.y,z),normalize(vec3(.36,-.80,-.46)));float l=smoothstep(-.01,.16,s);float tk=.90+.16*vn(n*3.2+3.);c=mix(c,vec3(1.,.975,.90)*tk,a*l*uMt.w);}}

#ifdef SENDIRI
 c=clamp(c,0.,1.);vec3 k=max((c-c0)/max(vec3(.004),1.-c0),(c0-c)/max(vec3(.004),c0));float al=clamp(max(k.r,max(k.g,k.b)),0.,1.);gl_FragColor=vec4(c-(1.-al)*c0,al)*(1.-smoothstep(uJh*.6,uJh,length(p-uMt.xy)));
#else
 c+=(h1(gl_FragCoord.xy)+h1(gl_FragCoord.xy+61.7)-1.)*(1.7/255.);gl_FragColor=vec4(c,1.);
#endif
}`;
  /* VS: like VP, but its canvas is only a piece of the screen (uKv: left, top, width, height) */
  const VS =
    "attribute vec2 a;uniform vec4 uK,uKv;varying vec2 p,t;void main(){t=a;p=uK.xy+a*uK.zw;vec2 q=(p-uKv.xy)/uKv.zw;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);}";
  const FA = `precision highp float;varying vec2 p,t;uniform sampler2D uAw;uniform vec4 uUv;uniform vec2 uRes;uniform vec3 uA,uB,uC,uDk,uHz;uniform float uAl,uKb,uTn,uTg;uniform vec4 uTk;
void main(){vec4 m=texture2D(uAw,uUv.xy+t*uUv.zw);vec3 c=m.r*uA+m.g*uB+m.b*uC+(1.-m.b)*uDk;c=mix(c,.70+.30*(1.-exp(-(c-.70)/.30)),step(.70,c));float h=(uTn-p.y)/uTg,k=uKb*exp(-max(0.,h)/.10);c=mix(c,uHz,k*.85);float a=smoothstep(.015,.98,m.a)*uAl*smoothstep(0.,.06,t.y)*smoothstep(1.,.90,t.y)*smoothstep(0.,.05,t.x)*smoothstep(1.,.95,t.x)*(1.-.55*k);a*=mix(1.,smoothstep(.55,1.30,length((p-uTk.xy)/uTk.zw)),.93);gl_FragColor=vec4(c*a,a);}`;

  /* the ground: three layers of hills, far to near. Their mask is drawn once (2048 x 128 px, both edges meet), the colour
     comes from the light; the trees in the near layer sway a little */
  const FD =
    `precision highp float;varying vec2 p;uniform sampler2D uT;uniform float uOf,uSk,uDs,uAy;uniform vec3 uW1,uW2,uV1,uV2;uniform vec2 uRes;void main(){float h=(uDs-p.y)/uSk;float x=(p.x+uOf)/uSk;x+=sin(uAy+x*.013)*uKKK*smoothstep(26.,64.,h);float a=texture2D(uT,vec2(x/2048.,1.-clamp(h,1.,126.)/128.)).a*(1.-smoothstep(98.,110.,h));a=max(a,step(h,1.));float m=smoothstep(-.05,1.08,p.x/uRes.x);vec3 c=mix(mix(uW2,uV2,m),mix(uW1,uV1,m),smoothstep(0.,46.,h));gl_FragColor=vec4(c*a,a);}`.replace(
      "uKKK",
      "1.7",
    );

  /* the painter: one WebGL canvas. tembus: transparent, for a canvas that stands in the page */
  Z.buat = (kanvas, tembus) => {
    const op = { alpha: !!tembus, antialias: false, powerPreference: "low-power" },
      g2 = W.gl(kanvas, "webgl2", op),
      gl = g2 || W.gl(kanvas, "webgl", op);
    if (!gl) return null;
    const K = kuas(gl);
    let L, A, Dr, BN, Bu;
    try {
      if (!tembus) L = K.prog(VP, FL);
      A = K.prog(VP, FA);
    } catch (e) {
      console.warn("lapang", e.message);
      return null;
    }
    let w = 0,
      h = 0,
      pix = 1,
      muatan = 0;
    const AW = {};
    const muatAwan = (n) => {
      if (AW[n]) return;
      AW[n] = { siap: 0 };
      const im = new Image();
      im.onload = () => {
        if (!W.alive) return;
        K.tekstur("a_" + n, 0, im);
        if (g2) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        }
        AW[n] = { siap: performance.now(), rasio: RASIO_AWAN[n] };
        muatan++;
        W.Situs && W.Situs.minta(1);
      };
      im.src = GAMBAR.awan[n];
    };
    function lukisDarat(s, d) {
      if (!Dr) {
        try {
          Dr = K.prog(VP, FD);
        } catch (e) {
          console.warn("darat", e.message);
          Dr = { rusak: 1 };
        }
        for (let i = 0; i < 3; i++) K.tekstur("darat" + i, 0, TP[i] || (TP[i] = topeng(i)), 0, 0, true);
        if (g2)
          for (let i = 0; i < 3; i++) {
            gl.bindTexture(gl.TEXTURE_2D, K.T["darat" + i]);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          }
      }
      if (Dr.rusak) return;
      gl.useProgram(Dr.p);
      const u = Dr.u;
      gl.uniform2f(u.uRes, w, h);
      gl.uniform1i(u.uT, 0);
      gl.uniform1f(u.uDs, d.y);
      gl.uniform1f(u.uSk, d.sk);
      gl.uniform1f(u.uAy, d.ayun || 0);
      for (let i = 0; i < 3; i++) {
        const jauh = [0.62, 0.32, 0][i],
          wr = (X) => {
            const a = cv(n3(s.t), warnaDi(s, X, 0.07), jauh);
            return [a, i < 2 ? cv(a, warnaDi(s, X, 0.03), 0.4) : a];
          },
          ki = wr(0),
          ka = wr(1);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, K.T["darat" + i]);
        gl.uniform1f(u.uOf, d.of[i]);
        gl.uniform3fv(u.uW1, ki[0]);
        gl.uniform3fv(u.uW2, ki[1]);
        gl.uniform3fv(u.uV1, ka[0]);
        gl.uniform3fv(u.uV2, ka[1]);
        K.kotak(Dr, 0, d.y - 128 * d.sk, w, 128 * d.sk + (i === 2 ? Math.max(0, h - d.y) : 0));
      }
    }
    const langitU = (u, s, l, m, w, h, o) => {
      gl.uniform2f(u.uRes, w, h);
      gl.uniform3fv(u.uS, jenjang(s)[0]);
      gl.uniform3fv(u.uV, jenjang(s)[1]);
      gl.uniform3fv(u.uGw, n3(s.glw));
      gl.uniform2f(u.uGl, s.gl[0], s.gl[1]);
      const kc = w > 760 ? 1 : 0.82;
      gl.uniform4f(u.uMt, m[0], m[1], s.mt[0] * kc, s.mt[1] * (l.mtKuat == null ? 1 : l.mtKuat));
      gl.uniform1f(u.uFs, s.mt[2]);
      gl.uniform1f(u.uBin, s.bintang);
      gl.uniform1f(u.uT, o.t || 0);
      gl.uniform1f(u.uGs, l.geser || 0);
      gl.uniform1f(u.uHr, l.hor == null ? h : l.hor);
      gl.uniform3fv(u.uD1, n3(s.d1));
      gl.uniform3fv(u.uD2, n3(s.d2));
      gl.uniform1f(u.uBt, s.bt);
      gl.uniform1f(u.uRp, l.rapat || 1);
      gl.uniform1f(u.uSd, l.bulanLuar ? 0 : 1);
    };
    return {
      K,
      gl,
      kanvas,
      awanSiap() {},
      get pix() {
        return pix;
      },
      /* goes up each time a picture has been loaded */
      get muatan() {
        return muatan;
      },
      /* is the picture of cloud n there? if not, it is fetched */
      adaAwan(n) {
        if (!AW[n]) muatAwan(n);
        return !!AW[n].siap;
      },
      bendaAda: (c) => !!BN && BN.ada(c),
      ukur(a, b, c) {
        w = a;
        h = b;
        pix = c;
        const x = Math.round(a * c),
          y = Math.round(b * c);
        if (kanvas.width !== x || kanvas.height !== y) {
          kanvas.width = x;
          kanvas.height = y;
        }
      },
      /* only the sun or moon, see-through, for a canvas that stands in the page: l = { mt, hor, rapat (the sky behind it), W, H (the screen), kiri, atas (where the canvas is), jauh (how far its light reaches) } */
      bulan(s, l) {
        if (!Bu) Bu = K.prog(VS, "#define SENDIRI\n" + FL);
        const u = Bu.u;
        gl.viewport(0, 0, kanvas.width, kanvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.BLEND);
        gl.useProgram(Bu.p);
        langitU(u, s, l, l.mt, l.W, l.H, l);
        gl.uniform4f(u.uKv, l.kiri, l.atas, w, h);
        gl.uniform1f(u.uJh, l.jauh);
        K.kotak(Bu, l.kiri, l.atas, w, h);
      },
      gambar(o) {
        const s = o.langit,
          l = o.lapang || {},
          m = l.mt || [w * 0.8, h * 0.3];
        if (!s.as) return;
        gl.viewport(0, 0, kanvas.width, kanvas.height);
        gl.disable(gl.BLEND);
        let u;
        if (l.tembus) {
          gl.clearColor(0, 0, 0, 0);
          gl.clear(gl.COLOR_BUFFER_BIT);
        } else {
          if (!L) L = K.prog(VP, FL);
          gl.useProgram(L.p);
          langitU(L.u, s, l, m, w, h, o);
          K.kotak(L, 0, 0, w, h);
        }
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        let lagi = false;
        for (const a of l.awan || []) {
          const T = AW[a.n];
          if (!T) {
            muatAwan(a.n);
            continue;
          }
          if (!T.siap) continue;
          const hh = a.w * T.rasio,
            x = a.x,
            y = a.y - hh;
          if (x > w || x + a.w < 0 || y > h || y + hh < 0) continue;
          const mn =
            l.penuh || (W.Situs && W.Situs.TENANG) ? 1 : jepit((performance.now() - T.siap) / 900, 0, 1);
          if (mn < 1) lagi = true;
          gl.useProgram(A.p);
          u = A.u;
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, K.T["a_" + a.n]);
          gl.uniform1i(u.uAw, 0);
          gl.uniform2f(u.uRes, w, h);
          a.cermin ? gl.uniform4f(u.uUv, 1, 0, -1, 1) : gl.uniform4f(u.uUv, 0, 0, 1, 1);
          gl.uniform3fv(u.uA, s.as[0]);
          gl.uniform3fv(u.uB, s.as[1]);
          gl.uniform3fv(u.uC, s.as[2]);
          gl.uniform3fv(u.uDk, s.as[3]);
          gl.uniform3fv(u.uHz, warnaDi(s, a.di == null ? jepit((x + a.w / 2) / w, 0, 1) : a.di, 0.08));
          gl.uniform1f(u.uAl, (a.k == null ? 1 : a.k) * s.ak * mn);
          gl.uniform1f(u.uKb, a.kabut || 0);
          gl.uniform1f(u.uTn, l.tanah || h);
          gl.uniform1f(u.uTg, l.skala || h);
          {
            const q = l.tulisan || [-9e4, 0, 1, 1];
            gl.uniform4f(u.uTk, q[0], q[1], q[2], q[3]);
          }
          K.kotak(A, x, y, a.w, hh);
        }
        if (l.benda) {
          /* the objects of the home page's ring: engine/orbit.js, only there */
          if (!BN && W.Lapang.benda)
            BN = W.Lapang.benda({ K, gl, g2, VP, ukuran: () => [w, h, pix], termuat: () => muatan++ });
          if (BN) BN.lukis(o, s, l);
        } else if (o.bumi) o.bumi(K, w, h, pix, o);
        if (l.darat && l.darat.y < h + 130 * l.darat.sk) lukisDarat(s, l.darat);
        if (lagi && W.Situs) W.setTimeout(() => W.Situs.minta(1), 16);
      },
    };
  };

  /* the sky of one frame, called from Situs.atur. arah: 1 = sun on the right, -1 = on the left */
  const balik = {};
  function langit(S, arah) {
    const f = (k) => {
      const s = LAP[k];
      if (arah > 0) return s;
      return balik[k] || (balik[k] = Object.assign({}, s, { L: [-s.L[0], s.L[1], s.L[2]] }));
    };
    const n = LAP[akar.dataset.cahaya] ? akar.dataset.cahaya : "siang";
    return S.alih && LAP[S.alih[0]] ? antara(f(S.alih[0]), f(n), S.alih[1]) : f(n);
  }

  /* ---------- the ground: silhouettes in one colour ---------- */
  let bibit = 7;
  const acak = () => (bibit = (bibit * 16807) % 2147483647) / 2147483647;
  function kelapa(g, x, y, t, c) {
    const X = x + c * t,
      Y = y - t;
    g.lineCap = "round";
    for (let i = 0; i < 18; i++) {
      const a = i / 18,
        b = (i + 1) / 18,
        q = (u) => [x + c * t * u * u, y - t * u];
      g.lineWidth = Math.max(0.8, t * (0.052 - 0.024 * a));
      g.beginPath();
      g.moveTo(...q(a));
      g.lineTo(...q(b));
      g.stroke();
    }
    const n = 9;
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1),
        a = Math.PI * (1.13 - 1.26 * v) + (acak() - 0.5) * 0.2,
        l = t * (0.33 + 0.09 * acak()),
        jt = l * (0.26 + 0.34 * Math.abs(Math.cos(a))),
        q = (u) => [X + Math.cos(a) * l * u, Y - Math.sin(a) * l * u + jt * u * u * u],
        m = Math.max(9, Math.round(l * 1.3));
      g.lineWidth = Math.max(0.5, t * 0.012);
      g.beginPath();
      for (let k = 0; k <= 12; k++) {
        const p = q(k / 12);
        k ? g.lineTo(...p) : g.moveTo(...p);
      }
      g.stroke();
      g.lineWidth = Math.max(0.38, t * 0.0085);
      for (let k = 1; k <= m; k++) {
        const u = k / m,
          [px, py] = q(u),
          [qx, qy] = q(Math.max(0, u - 0.05)),
          al = Math.atan2(py - qy, px - qx),
          z = l * 0.19 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.12)), 0.8);
        for (const s of [-1, 1]) {
          const e = al + s * (0.92 - 0.35 * u);
          g.beginPath();
          g.moveTo(px, py);
          g.lineTo(px + Math.cos(e) * z, py + Math.sin(e) * z + z * 0.34);
          g.stroke();
        }
      }
    }
  }
  function masjid(g, x, y, b) {
    /* a small dome and one minaret, very far away */
    g.fillRect(x - 13 * b, y - 7 * b, 26 * b, 12 * b);
    g.beginPath();
    g.moveTo(x - 8 * b, y - 7 * b);
    g.bezierCurveTo(x - 9.4 * b, y - 14 * b, x - 3 * b, y - 17.2 * b, x, y - 20 * b);
    g.bezierCurveTo(x + 3 * b, y - 17.2 * b, x + 9.4 * b, y - 14 * b, x + 8 * b, y - 7 * b);
    g.fill();
    g.fillRect(x - 0.35 * b, y - 23.4 * b, 0.7 * b, 4 * b);
    const m = x + 19 * b;
    g.fillRect(m - 1.5 * b, y - 27 * b, 3 * b, 32 * b);
    g.fillRect(m - 2.6 * b, y - 27.8 * b, 5.2 * b, 1.3 * b);
    g.fillRect(m - 1.1 * b, y - 32 * b, 2.2 * b, 5 * b);
    g.beginPath();
    g.moveTo(m - 1.7 * b, y - 32 * b);
    g.lineTo(m, y - 38.5 * b);
    g.lineTo(m + 1.7 * b, y - 32 * b);
    g.fill();
  }
  const TP = []; /* drawn once, used by the canvas behind the page and by the foot */
  /* one layer of ground, 2048 x 128 px (drawn at double density). Every wave is a whole number of times its width, so left and right edges meet */
  function topeng(i) {
    const k = D.createElement("canvas"),
      g = k.getContext("2d"),
      P2 = 2048,
      H = 128,
      sn = (x, n, f) => Math.sin((x / P2) * Math.PI * 2 * n + f);
    k.width = 4096;
    k.height = 256;
    g.scale(2, 2);
    g.fillStyle = g.strokeStyle = "#000";
    bibit = 7 + i * 31;
    const t = [
      (x) => 37 + 8 * sn(x, 2, 0.6) + 6 * sn(x, 5, 2.1) + 3 * sn(x, 9, 0.4) + 0.8 * sn(x, 31, 1),
      (x) => 22 + 6.5 * sn(x, 3, 1.9) + 4 * sn(x, 7, 0.3) + 1.6 * sn(x, 17, 2) + 0.5 * sn(x, 61, 1),
      (x) => 12 + 4.5 * sn(x, 2, 3.6) + 3 * sn(x, 5, 1.2) + 0.7 * sn(x, 23, 2) + 0.35 * sn(x, 97, 0.5),
    ][i];
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= P2; x += 0.5) g.lineTo(x, H - t(x));
    g.lineTo(P2, H);
    g.closePath();
    g.fill();
    if (i === 1) {
      masjid(g, 1204, H - t(1204) + 3, 0.62);
      masjid(g, 280, H - t(280) + 3, 0.46);
    }
    if (i === 2)
      for (const [x, b, c] of [
        [84, 42, 0.1],
        [106, 31, -0.17],
        [700, 24, 0.14],
        [1010, 40, -0.1],
        [1032, 29, 0.16],
        [1340, 34, 0.13],
        [1720, 38, 0.11],
        [1742, 27, -0.15],
        [1761, 21, 0.16],
      ])
        kelapa(g, x, H - t(x) + 2, b, c);
    return k;
  }
  /* the colours of the style sheet (first block of styles/lapang.css): after a change to LAP, run W.Lapang.css() in the console and paste */
  const css = () =>
    Object.keys(LAP)
      .map((k) => {
        const s = LAP[k],
          r = (v) =>
            `rgb(${warnaDi(s, 0.5, v)
              .map((c) => Math.round(c * 255))
              .join(",")})`;
        return `[data-lapang][data-cahaya=${k}]{--diam:linear-gradient(0deg,${Array.from({ length: N }, (_, i) => `${r((i / (N - 1)) * TG)} ${((i / (N - 1)) * TG * 100).toFixed(1)}%`).join(",")});--l-atas:${r(0.97)};--l-bawah:${r(0.08)};--tanah:rgb(${s.t.join(",")})}`;
      })
      .join("\n");
  /* ---------- the landing at the foot of the page ----------
     The sky near its horizon, its clouds and its ground stand in the page itself, right above the foot, so they scroll
     together with the text. (Painted by the canvas behind the page they arrived one frame late and seemed to shake.)
     The canvas behind the page only keeps the deep sky.
     The clouds between two parts of the page (.celah) stand in the page too: each is painted once for the light, then
     CSS lets it drift (.awan-sela in lapang.css).
     cara: { rapat(hp, pendek), mt(nm, tn, w, H, hp), awan(tn, w, H, hp, sk, aw), tanah(): where the ground of the first
     part is, di(): where this ground stands if not at the foot, celah(w, H, hp): clouds between parts,
     [{ n, x, y (its base, in the page), w, k, cermin, kabut, cepat (px a second to the left) }], pudar(hp): at which
     height this sky has faded, geser(y, hp): how far above its place the ground stands before scrolling,
     kuat(nm, hp): sun or moon, tulisan(w, H, hp) }. pendek: a page whose foot follows right after its first part has
     one ground only, the one at the foot */
  const RASIO = RASIO_AWAN,
    TITIP = []; /* canvases with a cloud that belong to the page (titip) */
  /* how much of that sky shows at height u (part of the screen's height) above the foot */
  const redup = (u, d = 0.98) => 1 - halus(d * 0.43, d, u);
  function mendarat(S, kaki, cara) {
    const kosong = {
      warna: () => null,
      gerak: () => false,
      bulan: () => false,
      menutup: () => false,
      henti() {},
      pendek: false,
    };
    if (!kaki || !S.lukis) return kosong;
    const b = D.createElement("div"),
      a = D.createElement("canvas"),
      c = D.createElement("canvas"),
      t = D.createElement("i");
    b.className = "darat-kaki";
    b.setAttribute("aria-hidden", "true");
    {
      const d = D.createElement("div");
      d.append(a, t, c);
      b.append(d);
    }
    S.darat = true;
    D.getElementById("langit").after(b);
    const R_ = {
        pendek: false,
        /* a cloud at this height is already in the sky of the foot */
        menutup: (y) => !!G && P !== null && y > G.y - G.H * 0.86 && y < G.y + 2,
      },
      MULUS = !!(window.CSS && CSS.supports && CSS.supports("animation-timeline", "scroll()"));
    /* a ground that glides to its place at the start of the scroll (progress page on a phone): moved by the browser's own scrolling; older browsers frame by frame */
    let P,
      G = null,
      kunci = "",
      siap = false;
    W.setTimeout(() => {
      siap = true;
      S.minta(1);
    }, 1600);
    /* clouds between the parts: a small canvas each, standing in the page. Painted once for each light (while the light changes: only those in view); CSS makes them drift, so nothing is painted frame by frame */
    const SL = [],
      wadah = D.createElement("div");
    let tunda = true,
      kotorK = false;
    wadah.className = "sela-langit";
    wadah.setAttribute("aria-hidden", "true");
    D.getElementById("langit").after(wadah);
    W.setTimeout(() => {
      tunda = false;
      S.minta(1);
    }, 700);
    const mata =
      W.IntersectionObserver &&
      new W.IntersectionObserver(
        (v) => v.forEach((e) => e.target.classList.toggle("jauh", !e.isIntersecting)),
        { rootMargin: "25% 0px" },
      );
    S.saatUkur(() => {
      const y = cara.di ? cara.di() : S.posisi(kaki).y,
        w = S.W,
        H = S.H,
        hp = w < 760,
        sk = jepit(H / 695, 0.86, 1.35),
        pix = Math.min(1.5, devicePixelRatio || 1);
      const tg = Math.ceil(
        Math.min(H, Math.max(130 * sk, ...cara.awan(0, w, H, hp, sk, 0).map((q) => q.w * 0.4 - q.y))),
      );
      const sela = cara.tanah ? (y - cara.tanah()) / H : 9,
        pendek = (R_.pendek = !!cara.di || sela < 0.34);
      G = {
        y,
        w,
        H,
        hp,
        sk,
        pix,
        tg,
        rapat: cara.rapat(hp, pendek),
        d: cara.pudar ? cara.pudar(hp) : pendek ? 0.98 : Math.min(0.98, sela - ((130 * sk) / H) * 0.3),
      };
      const r = kaki.getBoundingClientRect(),
        ky = (G.ky = r.top + scrollY);
      G.kh = kaki.offsetHeight;
      const tp = kaki.querySelector(".tapak"),
        lk = (G.lk = tp && y - ky > 1 ? tp.offsetHeight : 0);
      /* the road on phones: its stage stays on the screen while scrolling, so its ground and sky stay with it */
      b.classList.toggle("lekat", !!lk);
      b.style.cssText = `top:${y - H}px;height:${Math.max(0, ky + G.kh - (lk ? 0 : 2) - y + H)}px;--ht:${H}px;--tg:${tg}px;--lk:${y - ky - H}px;--tl:${H + lk - y + ky}px`;
      const gs = (G.gs = cara.geser ? Math.max(0, cara.geser(y, hp)) : 0);
      if (gs) b.style.setProperty("--gs", -gs + "px");
      b.classList.toggle("meluncur", gs > 0 && MULUS);
      kunci = "";
      tataSela();
    });
    /* a foot that moved or shrank after it was measured (the road on phones comes later): let go of the height first, so the page isn't held long, then measure again */
    if (W.ResizeObserver) {
      const o = new W.ResizeObserver(() => {
        if (
          G &&
          (Math.abs(kaki.getBoundingClientRect().top + scrollY - G.ky) > 1.5 ||
            Math.abs(kaki.offsetHeight - G.kh) > 1.5)
        ) {
          b.style.height = "0";
          S.ukur();
        }
      });
      o.observe(kaki);
      o.observe(D.body);
    }
    /* clouds in the last gap stand in the sky of this foot, so they are painted in its picture; the others are left to the page (menutup) */
    const jeda = (w, H, hp) =>
      (cara.celah ? cara.celah(w, H, hp) : [])
        .filter((q) => R_.menutup(q.y))
        .map((q) => Object.assign({}, q, { y: Math.min(q.y - G.y + H, hp ? H * 0.6 : H) }));
    function tataSela() {
      const { w, H, hp } = G,
        L = (cara.celah ? cara.celah(w, H, hp) : [])
          .filter((q) => q.w > 8 && !R_.menutup(q.y))
          .map((q) => Object.assign({}, q, { w: Math.round(q.w) }));
      L.forEach((q, i) => {
        let s = SL[i];
        if (!s) {
          s = SL[i] = { e: D.createElement("div"), c: D.createElement("canvas"), kunci: "", letak: "" };
          s.e.className = "awan-sela jauh";
          s.e.append(s.c);
          wadah.append(s.e);
          if (mata) mata.observe(s.e);
          else s.e.classList.remove("jauh");
        }
        const atas = Math.floor(q.y - q.w * RASIO[q.n]),
          tg = Math.ceil(q.y) - atas,
          j = w + q.w + 80,
          x = ((((q.x + q.w + 40) % j) + j) % j) - q.w - 40,
          T = j / Math.max(0.01, q.cepat || 0),
          letak =
            [q.y, q.w, x, w, q.cepat].map((v) => Math.round((v || 0) * 10)).join() + q.n + q.cermin + q.k;
        s.atas = atas;
        s.tg = tg;
        s.e.hidden = false;
        if (s.letak === letak) return;
        s.letak = letak;
        s.kunci = "";
        s.q = q;
        s.e.style.cssText = `top:${atas}px;height:${tg}px`;
        s.c.style.cssText = `width:${q.w.toFixed(1)}px;transform:translateX(${x.toFixed(1)}px);--dari:${w + 40}px;--ke:${(-q.w - 40).toFixed(1)}px;animation-duration:${T.toFixed(1)}s;animation-delay:${((-T * (w + 40 - x)) / j).toFixed(1)}s`;
        if (!q.cepat) s.c.style.animation = "none";
      });
      for (let i = L.length; i < SL.length; i++) {
        SL[i].e.hidden = true;
        SL[i].q = null;
        SL[i].letak = "";
      }
    }
    function lukisSela(g, k) {
      const pix = Math.min(1.5, devicePixelRatio || 1),
        mau = SL.concat(TITIP).filter((s) => {
          if (!s.q || s.kunci === k) return false;
          if (s.atas == null) return true;
          const a = s.atas - S.y,
            z = a + s.tg;
          return (z > 0 && a < S.H) || (!S.alih && !tunda && (siap || (z > -S.H && a < S.H * 2)));
        });
      if (!mau.length || !kuas2()) return;
      const ada = mau.filter((s) => P.adaAwan(s.q.n));
      if (!ada.length) return;
      const tinggi = (s) => s.tg || s.q.w * RASIO[s.q.n];
      P.ukur(Math.ceil(Math.max(...ada.map((s) => s.q.w))), Math.ceil(Math.max(...ada.map(tinggi))), pix);
      for (const s of ada) {
        const q = s.q,
          x = Math.round(q.w * pix),
          y = Math.round(tinggi(s) * pix);
        P.gambar({
          langit: g,
          t: 0,
          lapang: {
            tembus: 1,
            penuh: 1,
            skala: G.H,
            tanah: q.tanah == null ? 9e4 : q.tanah,
            awan: [
              {
                n: q.n,
                x: 0,
                y: s.tg ? q.y - s.atas : q.w * RASIO[q.n],
                w: q.w,
                k: q.k,
                cermin: q.cermin,
                kabut: q.kabut || 0,
                di: q.di,
              },
            ],
          },
        });
        s.c.width = x;
        s.c.height = y;
        s.c.getContext("2d").drawImage(c, 0, 0, x, y, 0, 0, x, y);
        s.kunci = k;
        s.c.classList.add("ada");
      }
      kotorK = true;
      P.ukur(G.w, G.tg, G.pix);
    }
    const kuas2 = () => {
      if (P === undefined) {
        P = Z.buat(c, true);
        if (!P) {
          b.remove();
          wadah.remove();
        }
      }
      return P;
    };
    function langitnya(g, nm) {
      const { w, H, hp, pix } = G;
      G.rapat = cara.rapat(hp, R_.pendek, nm);
      P.ukur(w, H, pix);
      P.gambar({
        langit: g,
        t: 0,
        lapang: {
          mt: cara.mt(nm, H, w, H, hp),
          mtKuat: cara.kuat ? cara.kuat(nm, hp) : nm === "malam" ? 0 : 1,
          tulisan: cara.tulisan ? cara.tulisan(w, H, hp) : undefined,
          hor: H,
          rapat: G.rapat,
          tanah: H,
          penuh: 1,
          awan: jeda(w, H, hp),
        },
      });
      a.width = c.width;
      a.height = c.height;
      const q = a.getContext("2d");
      q.drawImage(c, 0, 0);
      q.globalCompositeOperation = "destination-in";
      const m = q.createLinearGradient(0, a.height, 0, 0);
      for (let i = 0; i <= 24; i++) m.addColorStop(i / 24, `rgb(0 0 0/${redup(i / 24, G.d).toFixed(4)})`);
      q.fillStyle = m;
      q.fillRect(0, 0, a.width, a.height);
      t.style.background = `rgb(${g.t.map(Math.round)})`;
      P.ukur(w, G.tg, pix);
    }
    let BN = null;
    return Object.assign(R_, {
      /* a sun or moon with its place in the page (not on the screen): q = { x, y (in the page), hor, rapat (its sky when the page is at the top), k: its strength }, or null. true = it stands in the page now, so the sky does not paint it (o.lapang.bulanLuar) */
      bulan(g, q) {
        if (!q || !G) {
          if (BN) BN.hidden = true;
          return false;
        }
        if (!kuas2()) return false;
        if (!BN) {
          BN = D.createElement("canvas");
          BN.className = "bulan-sela";
          wadah.prepend(BN);
        }
        BN.hidden = false;
        const { w, H } = G,
          pix = Math.min(2, devicePixelRatio || 1),
          R = Math.ceil(Math.max(g.mt[0] * 9, g.gl[0] * 0.16 * Math.max(H, w * 0.62) * 4)),
          x0 = Math.max(0, Math.floor(q.x - R)),
          x1 = Math.min(w, Math.ceil(q.x + R)),
          y0 = Math.max(0, Math.floor(q.y - R)),
          y1 = Math.ceil(q.y + R);
        const k = [
            S.alih ? S.alih[0] + ((S.alih[1] * 40) | 0) : "",
            g.nama,
            q.x.toFixed(1),
            q.y.toFixed(1),
            Math.round(q.hor),
            q.rapat,
            w,
            H,
          ].join(),
          o = Math.max(0, Math.min(1, q.k)).toFixed(3);
        if (BN._o !== o) {
          BN._o = o;
          BN.style.opacity = o;
        }
        if (BN._k === k || x1 <= x0 || y1 <= y0) return true;
        BN._k = k;
        P.ukur(x1 - x0, y1 - y0, pix);
        P.bulan(g, { mt: [q.x, q.y], hor: q.hor, rapat: q.rapat, W: w, H, kiri: x0, atas: y0, jauh: R });
        BN.width = c.width;
        BN.height = c.height;
        BN.getContext("2d").drawImage(c, 0, 0);
        BN.style.left = x0 + "px";
        BN.style.top = y0 + "px";
        BN.style.width = x1 - x0 + "px";
        BN.style.height = y1 - y0 + "px";
        kotorK = true;
        P.ukur(G.w, G.tg, G.pix);
        return true;
      },
      /* the canvas of the ground was just used to paint something else: call gerak once more */
      get kotor() {
        return kotorK;
      },
      /* the clouds between the parts stop drifting (pause button) */
      henti(v) {
        wadah.classList.toggle("henti", !!v);
      },
      /* the colour of the sky behind a text that stands here: [rgb, how much it shows] */
      warna(g, y) {
        if (!G) return null;
        const u = (G.y + (G.lk ? jepit(S.y - G.ky, 0, G.kh - G.lk) : 0) - y) / G.H;
        return u > 0 && u < 1 ? [warnaDi(g, 0.5, u * G.rapat), redup(u, G.d)] : null;
      },
      /* called every frame; true = in view */
      gerak(g, nm, jam, aw, of) {
        if (!G) return false;
        if (!MULUS && cara.geser)
          b.style.transform = G.gs ? `translateY(${(-G.gs * (1 - halus(0, 340, S.y))).toFixed(1)}px)` : "";
        const jarak = G.y - G.H - S.y - S.H,
          tampak = jarak < 0,
          kc = nm + (S.alih ? (S.alih[1] * 40) | 0 : "");
        lukisSela(g, kc);
        if (!(siap || jarak < S.H) || !kuas2()) return false;
        const k = kc + "|" + P.muatan;
        if (k !== kunci) {
          kunci = k;
          langitnya(g, nm);
        } else if (!tampak && !kotorK) return false;
        kotorK = false;
        const { w, H, hp, sk, tg } = G;
        P.gambar({
          langit: g,
          t: jam,
          lapang: {
            tembus: 1,
            hor: tg,
            rapat: G.rapat,
            tanah: tg - 14,
            skala: H,
            awan: cara.awan(tg, w, H, hp, sk, aw),
            darat: { y: tg, sk, of, ayun: jam * 0.8 },
          },
        });
        return tampak;
      },
    });
  }
  /* Lapang.titip(canvas, { n, w, k, cermin, kabut, tanah, di }): one cloud on a canvas that belongs to the page, painted
     again when the light changes. n: gumul, hampar, panjang; w: its width (px); the canvas gets the class "ada" once it is
     painted. Gives back { q }: change q and call Situs.minta(1) for another size */
  const titip = (kanvas, q) => {
    const s = { c: kanvas, q, kunci: "" };
    TITIP.push(s);
    if (W.Situs) W.Situs.minta(1);
    return s;
  };

  /* ---------- lapis: a transparent canvas that stands in the page ----------
     Objects, an Earth, or a line that belong beside their names are painted here and not on the canvas behind the page:
     the browser scrolls them with the text, so they are never one frame late. Everything is placed from the canvas's own
     top left corner.
     const l = Lapang.lapis(S); l.letak(top, height): its place in the page, px, as wide as the screen; l.gambar(o): as the
     canvas behind the page, with o.lapang.tembus = 1; l.salin(canvas, side, o): paint once onto another canvas of the page
     (side x side px, from the top left), without loading its pictures twice */
  function lapis(S) {
    const b = D.createElement("div"),
      c = D.createElement("canvas"),
      P = S.lukis && Z.buat(c, true);
    if (!P) return null;
    b.className = "lapis";
    b.setAttribute("aria-hidden", "true");
    b.append(c);
    (D.querySelector(".sela-langit") || D.getElementById("langit")).after(b);
    W.on(c, "webglcontextlost", S.padam);
    let w = 0,
      h = 0,
      o_ = null,
      letakK = "";
    const l = {
      P,
      kanvas: c,
      get pix() {
        return P.pix;
      },
      atas: 0,
      tinggi: 0,
      letak(y, t) {
        l.atas = y;
        l.tinggi = h = Math.ceil(t);
        w = S.W;
        const k = y + "|" + h;
        if (k !== letakK) {
          letakK = k;
          b.style.cssText = `top:${y}px;height:${h}px`;
        }
        P.ukur(w, h, S.lukis ? S.lukis.pix : P.pix);
      },
      gambar(o) {
        if (S.lukis && P.pix !== S.lukis.pix) P.ukur(w, h, S.lukis.pix);
        o_ = o;
        P.gambar(o);
      },
      lagi() {
        if (o_) P.gambar(o_);
      },
      salin(k, sisi, o) {
        const n = Math.round(sisi * P.pix);
        P.gambar(o);
        if (k.width !== n) k.width = k.height = n;
        const g = k.getContext("2d");
        g.clearRect(0, 0, n, n);
        g.drawImage(c, 0, 0, n, n, 0, 0, n, n);
        l.lagi();
      },
    };
    return l;
  }
  /* without WebGL: the hills and palms as one picture on a flat canvas (class "darat"), in the colour of the light */
  function darat(k) {
    const w = k.clientWidth,
      h = k.clientHeight;
    if (!w || !h) return;
    const p = Math.min(2, devicePixelRatio || 1),
      g = k.getContext("2d"),
      T = topeng(2);
    k.width = w * p;
    k.height = h * p;
    for (let x = 0; x < w; x += 2048)
      g.drawImage(T, 0, 0, 4096, 256, x * p, (h - 128) * p, 2048 * p, 128 * p);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = getComputedStyle(akar).getPropertyValue("--tanah").trim() || "#3f8fc4";
    g.fillRect(0, 0, k.width, k.height);
  }
  W.Lapang = { mendarat, lapis, titip, RASIO, LAP, langit, darat, css, jenjang, warnaDi };
}
