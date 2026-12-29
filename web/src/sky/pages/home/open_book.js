/* The kitab that opens by itself on the ring. When "Kitab & Doa" sits in front, the green book rises, tilts towards us, opens
   to the right (an Arabic book), three leaves turn, and the glass walks along its lines from right to left until it finds
   "patience is a light", and that word glows.
   The moving part is a small film (/langit/kitab-buka-<light>.mp4: colour above, transparency below; 0..2.45 s opens,
   2.45..3.08 s closes). What stands still, and what is under the glass, are sharp pictures. Only the pictures of the light
   in use are fetched, and only when the ring is one step away. script.js calls langkah(), engine/orbit.js calls lukis().
   The text of the page is Sahih Muslim 223, word for word from our kitab data. */
export function openBook(W) {
  const D = document,
    TENANG = !!(W.Situs && W.Situs.TENANG),
    jepit = (v, a, b) => Math.max(a, Math.min(b, v)),
    campur = (a, b, u) => a + (b - a) * u,
    halus = (a, b, v) => {
      const u = jepit((v - a) / (b - a), 0, 1);
      return u * u * (3 - 2 * u);
    },
    mulus = (u) => {
      u = jepit(u, 0, 1);
      return u * u * u * (u * (u * 6 - 15) + 10);
    };
  /* places inside the frame of the pictures (0..1), taken with the same camera. SAT: units in the frame of an object on the ring; BK: this frame in units; PX, PY: its middle; DS: the foot of the pile */
  const KOTAK = {
      film: [0.099, 0.0616, 0.8698, 0.9783],
      diam: [0.098, 0.3, 0.852, 0.96],
      dekat: [0.095, 0.305, 0.5, 0.735],
      nyala: [0.278, 0.5, 0.4834, 0.634],
    },
    SAT = 2.54,
    BK = 2.54 * 1.62,
    PX = -0.03,
    PY = 0.952,
    DS = 0.909,
    TINGGI = 1.706 + DS;
  const BUKA = 2.45,
    TUTUP = 38 / 60,
    KETEMU = 5.2,
    R_LUP = (0.59 / (2 * 1.27 * 1.35)) * 1.02;
  /* the way of the glass: second, x, y. Aside while the book opens, then line 3, line 5, and it stops at the word in line 6 */
  const JALAN = [
    [0, 0, 0],
    [0.95, 0.7, 0.775],
    [1.55, 0.7, 0.775],
    [2.4, 0.408, 0.442],
    [3.25, 0.254, 0.4448],
    [3.62, 0.398, 0.5238],
    [4.45, 0.24, 0.5252],
    [KETEMU, 0.3883, 0.5665],
  ];

  const FS = `precision highp float;varying vec2 p;uniform sampler2D uF,uD,uL,uN;uniform vec3 uFr,uHz,uLc,uLb;uniform vec4 uKf,uKd,uKl,uKn;uniform float uCam,uAl,uKb,uTr,uNy,uBs,uPb,uKi,uAda;uniform vec2 uKt,uTj;uniform sampler2D uS;uniform vec3 uFs;uniform vec4 uKs;uniform vec2 uSi;
vec4 film(vec2 g){vec2 q=(g-uKf.xy)/(uKf.zw-uKf.xy);if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||uAda<.5)return vec4(0.);q=clamp(q,vec2(.002),vec2(.998));vec3 c=texture2D(uF,vec2(q.x,q.y*.5)).rgb;float a=clamp((texture2D(uF,vec2(q.x,.5+q.y*.5)).g-.05)/.90,0.,1.);return vec4(c*a,a);}
vec4 petak(sampler2D s,vec4 k,vec2 g){vec2 q=(g-k.xy)/(k.zw-k.xy);vec2 d=step(vec2(0.),q)*step(q,vec2(1.));return texture2D(s,clamp(q,0.,1.))*d.x*d.y;}
vec4 kitab(vec2 g){return uCam<=0.?film(g):uCam>=1.?petak(uD,uKd,g):mix(film(g),petak(uD,uKd,g),uCam);}
float cahaya(vec2 g){vec2 d=(g-uKt)*vec2(1.,1.25);return exp(-dot(d,d)*34.);}
`;
  /* the book, with the shadow of the glass on it and a soft glow on its page */
  const FB =
    FS +
    `void main(){vec2 g=(p-uFr.xy)/uFr.z;vec4 c=kitab(g);if(uLb.z>0.){vec2 q=(p-uLb.xy-uLb.z*vec2(.05,.17))/uLb.z;float r=length(q);float b=exp(-pow((r-1.07)/.17,2.))*.30+.10*(1.-smoothstep(.8,1.25,r));vec2 e=vec2(q.x-q.y,q.x+q.y)*.7071;b=max(b,.26*exp(-pow(e.x/.13,2.))*smoothstep(1.05,1.3,e.y)*(1.-smoothstep(2.2,2.5,e.y)));c.rgb*=1.-b*uBs;}
 vec3 w=c.rgb*uTr;if(uSi.y>.002){vec2 f=(p-uFs.xy)/uFs.z,t=(f-uKs.xy)/(uKs.zw-uKs.xy);vec3 q=petak(uS,vec4(0.,0.,1.,1.),t).rgb;vec2 e=vec2(f.x-.5,.5-f.y);float d=dot(q.xy*2.-1.+e*.62,vec2(.80,.60))-uSi.x;w+=uLc*(exp(-d*d*150.)*.62+exp(-d*d*14.)*.20)*q.z*uSi.y*c.a;}w+=vec3(1.,.72,.30)*c.a*cahaya(g)*uNy*.13;w=min(w,vec3(c.a));w=mix(w,uHz*c.a,uKb);gl_FragColor=vec4(w,c.a)*uAl;}`;
  /* under the glass: the sharp page, the glowing word, and a glint that passes */
  const FL =
    FS +
    `void main(){vec2 q=(p-uLb.xy)/uLb.z;float r=length(q),a=smoothstep(1.,1.-1.2/uLb.z,r);if(a<=0.)discard;float r4=r*r*r*r;vec2 m=uTj+(p-uLb.xy)*(1.+.267*r4)/uPb,g=(m-uFr.xy)/uFr.z;vec4 c=kitab(g);
 if(uCam>0.){vec2 e=min(g-uKl.xy,uKl.zw-g);float k=smoothstep(0.,.012,min(e.x,e.y))*uCam;if(k>0.){vec2 t=(g-uKl.xy)/(uKl.zw-uKl.xy);vec4 d=texture2D(uL,t);c=mix(c,d,k);
  if(uNy>0.){vec4 kr=texture2D(uL,t,4.5);c.rgb=mix(c.rgb,kr.rgb*1.06,.34*uNy*k);vec4 n=petak(uN,uKn,g);n.rgb=mix(n.rgb,n.rgb*n.rgb/max(n.a,.01)*vec3(1.02,1.03,1.05),.62);c.rgb=c.rgb*(1.-n.a*uNy)+n.rgb*uNy;c.rgb+=vec3(1.,.70,.26)*cahaya(g)*uNy*.05;}}}
 vec3 w=c.rgb*uTr*mix(1.10,1.03,uCam);float tp=smoothstep(.62,1.,r),kl=exp(-pow((q.x*.62+q.y*.78+mix(.46,.80,uCam))/mix(.13,.085,uCam),2.))*smoothstep(1.,.80,r)*.30+exp(-pow((r-.90)/.05,2.))*smoothstep(-.1,1.,dot(q,vec2(.55,.70)))*.55;
 float s=q.x*.80+q.y*.60-uKi;kl+=(exp(-s*s*70.)*.50+exp(-pow(s+.30,2.)*260.)*.26)*step(-1.8,uKi)*smoothstep(1.,.86,r);float b=max(c.a,.12+.20*tp);w+=uLc*(.05+.12*tp)*(1.-c.a*.6);w*=1.-.10*tp*uCam;w+=(1.-min(w,1.))*uLc*min(kl,1.);b=max(b,min(kl,1.));w=mix(w,uHz*b,uKb);gl_FragColor=vec4(min(w,vec3(b)),b)*a;}`;

  let samping = 9e3,
    T = -1,
    nanti = 0,
    keadaan = "tutup",
    cam = 0,
    ny = 0,
    atap = 0,
    depanLalu = 0,
    gagal = false,
    ctx = null,
    lup0 = [0, 0, 1],
    dariTutup = 0,
    dariLup = null,
    sejakKetemu = 0,
    bersuara = 0;
  const MED = {};
  let kini = null; /* pictures by light */
  const minta = () => W.Situs && W.Situs.minta(1),
    cahayaKini = () => D.documentElement.dataset.cahaya || "siang";
  const VK = {
      "kitab-buka-pagi.mp4": "cb65e8",
      "kitab-buka-siang.mp4": "cea111",
      "kitab-buka-sore.mp4": "f5c285",
      "kitab-buka-malam.mp4": "ec0afa",
      "kitab-diam-pagi.webp": "11e9fc",
      "kitab-diam-siang.webp": "dfaf54",
      "kitab-diam-sore.webp": "16e299",
      "kitab-diam-malam.webp": "300f70",
      "kitab-dekat-pagi.webp": "e4b178",
      "kitab-dekat-siang.webp": "08f5ef",
      "kitab-dekat-sore.webp": "b21106",
      "kitab-dekat-malam.webp": "4260ba",
      "kitab-kata-pagi.webp": "615286",
      "kitab-kata-siang.webp": "2512ed",
      "kitab-kata-sore.webp": "31ab1f",
      "kitab-kata-malam.webp": "9ab3f0",
      "kitab-lup-pagi.webp": "312187",
      "kitab-lup-siang.webp": "135fb1",
      "kitab-lup-sore.webp": "7fe589",
      "kitab-lup-malam.webp": "456a18",
    },
    alamat = (f) => `/langit/${f}?v=${VK[f]}`;
  const gambar = (src) =>
    new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => (im.decode ? im.decode().catch(() => 0) : Promise.resolve()).then(() => ok(im));
      im.onerror = no;
      im.src = src;
    });
  /* the whole film first, so it can jump without waiting */
  const film = (src) =>
    fetch(src)
      .then((r) => {
        if (!r.ok) throw 0;
        return r.blob();
      })
      .then(
        (b) =>
          new Promise((ok, no) => {
            const v = D.createElement("video");
            v.muted = true;
            v.defaultMuted = true;
            v.playsInline = true;
            v.setAttribute("playsinline", "");
            v.preload = "auto";
            v.disablePictureInPicture = true;
            v.tabIndex = -1;
            v.setAttribute("aria-hidden", "true");
            v.style.cssText =
              "position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1";
            const j = W.setTimeout(() => no(1), 6000);
            W.on(
              v,
              "loadeddata",
              () => {
                clearTimeout(j);
                ok(v);
              },
              { once: true },
            );
            v.onerror = no;
            v.src = URL.createObjectURL(b);
            D.body.append(v);
            W.atEnd(() => {
              v.pause();
              v.remove();
              URL.revokeObjectURL(v.src);
            });
            v.load();
          }),
      );
  function muat(c) {
    if (MED[c]) return MED[c];
    const m = (MED[c] = { siap: 0, film: null, im: null, tx: null });
    const g = (n) => gambar(alamat(`kitab-${n}-${c}.webp`));
    Promise.all([
      g("diam"),
      g("dekat"),
      g("kata"),
      g("lup"),
      TENANG ? null : film(alamat(`kitab-buka-${c}.mp4`)).catch(() => null),
    ])
      .then((a) => {
        m.im = a.slice(0, 4);
        m.film = a[4];
        m.siap = 1;
        minta();
      })
      .catch(() => {
        delete MED[c];
        gagal = true;
      });
    return m;
  }

  /* the words under the title: typing, then found. The View has both, one over the other */
  const elK = D.querySelector(".ck-k b"),
    P = elK && elK.closest(".cari-k"),
    KATA = elK ? elK.textContent : "";
  let nK = -1,
    ketemuLalu = null;
  function tulis(n, ketemu) {
    if (!P) return;
    if (n !== nK) {
      nK = n;
      elK.textContent = KATA.slice(0, n);
    }
    if (ketemu !== ketemuLalu) {
      ketemuLalu = ketemu;
      P.classList.toggle("ketemu", ketemu);
    }
  }
  tulis(TENANG ? KATA.length : 0, TENANG);

  const fTutup = (u) =>
    1 -
    (u * u * (3 - 2 * u) * 0.55 + u * 0.45); /* how the closing film was made: its second of opening = 1.62 x this */
  const mainkan = (v) => {
    const j = v.play();
    if (j && j.catch)
      j.catch(() => {
        if (keadaan === "buka" && T < BUKA) {
          kini.film = null;
          T = Math.max(T, 2.0);
        }
      });
  };
  function mulaiTutup() {
    const v = kini.film;
    dariLup = lensa(T).slice();
    dariTutup = 0;
    if (!v) {
      keadaan = "tutup";
      T = -1;
      ny = 0;
      return;
    }
    if (T < 1.62) {
      let a = 0,
        b = 1;
      for (let i = 0; i < 18; i++) {
        const u = (a + b) / 2;
        fTutup(u) * 1.62 > T ? (a = u) : (b = u);
      }
      dariTutup = a;
    }
    v.pause();
    const t = BUKA + dariTutup * TUTUP + 0.004;
    if (Math.abs(v.currentTime - t) > 0.02) v.currentTime = t;
    keadaan = "menutup";
    kini.u = dariTutup;
    mainkan(v);
  }
  /* every frame. depan: the kitab sits in front; dekat: the ring is one step away (time to load); atap: lower edge of the names behind; samping: from the middle to the objects at its sides */
  function langkah(depan, dekat, dt, atap_, samping_) {
    atap = atap_;
    samping = samping_ || 9e3;
    const c = cahayaKini();
    if ((dekat || depan) && !gagal) muat(c);
    const m = MED[c];
    if (TENANG) {
      const b = depan && m && m.siap;
      keadaan = b ? "buka" : "tutup";
      kini = m;
      T = b ? 60 : -1;
      cam = ny = b ? 1 : 0;
      return;
    }
    if (depan && !depanLalu) nanti = 0.3;
    if (depan) nanti -= dt;
    const v = kini && kini.film;
    if (keadaan === "tutup") {
      if (!depan) tulis(0, false);
      if (depan && nanti <= 0 && m && m.siap && dt > 0) {
        kini = m;
        keadaan = "buka";
        T = 0;
        bersuara = 0;
        cam = ny = 0;
        sejakKetemu = 0;
        if (m.film) {
          if (m.film.currentTime > 0.01) m.film.currentTime = 0;
          mainkan(m.film);
        } else T = 2.0;
      }
    } else if (keadaan === "buka") {
      if (!depan) {
        mulaiTutup();
        depanLalu = depan;
        return;
      }
      {
        const t0 = T;
        if (!bersuara && t0 >= 0.9 && t0 < 1.3) {
          bersuara = 1;
          if (W.Bunyi) W.Bunyi.tiba(4);
        }
      }
      if (v && T < BUKA) {
        if (dt === 0) {
          if (!v.paused) v.pause();
        } else if (v.paused && !v.ended) mainkan(v);
        T = Math.min(BUKA, Math.max(T, v.currentTime));
        if (T >= BUKA - 0.02) {
          v.pause();
          T = BUKA;
          v.currentTime = BUKA + 0.004;
        }
        cam = halus(2.34, 2.43, T);
      } else {
        T += dt;
        cam = v ? 1 : Math.min(1, cam + dt / 0.45);
      }
      if (T >= KETEMU) sejakKetemu += dt;
      ny = halus(KETEMU - 0.1, KETEMU + 0.45, T);
      tulis(Math.floor(jepit((T - 1.9) / 0.13, 0, KATA.length)), T > KETEMU + 0.15);
    } else if (keadaan === "menutup") {
      if (!v) {
        keadaan = "tutup";
        T = -1;
      } else {
        if (dt === 0) v.pause();
        else if (v.paused && !v.ended) mainkan(v);
        kini.u = Math.max(kini.u, jepit((v.currentTime - BUKA) / TUTUP, 0, 1));
        T = 1.62 * fTutup(kini.u);
        cam = Math.max(0, cam - dt / 0.07);
        ny = Math.max(0, ny - dt / 0.12);
        if (v.ended || kini.u >= 0.985) {
          v.pause();
          v.currentTime = 0;
          keadaan = "tutup";
          T = -1;
          cam = ny = 0;
        }
      }
    }
    depanLalu = depan;
  }
  /* place of the glass in the frame at second t: x, y, and how far it is a reading glass already (0 = as on the pile) */
  function lensa(t) {
    if (t >= KETEMU) return [JALAN[7][1], JALAN[7][2], 1];
    let i = 0;
    while (i < 6 && JALAN[i + 1][0] <= t) i++;
    const a = i ? JALAN[i] : [0, lup0[0], lup0[1]],
      b = JALAN[i + 1],
      s = jepit((t - a[0]) / (b[0] - a[0]), 0, 1),
      baca = i === 3 || i === 5,
      u = baca ? campur(s, s * s * (3 - 2 * s), 0.72) : mulus(s);
    return [
      campur(a[1], b[1], u),
      campur(a[2], b[2], u) + (baca ? 0 : -0.018 * Math.sin(Math.PI * u) * (i > 2 ? 1 : 0)),
      halus(1.6, 2.35, t),
    ];
  }

  function tekstur(gl, el, mip, pre) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pre);
    if (el) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const g2 = "drawBuffers" in gl;
    if (mip && g2 && el) gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_MIN_FILTER, mip && g2 && el ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }
  /* from engine/orbit.js, for the kitab. true: it was painted here. a: { K, gl, VP, w, h, helai, pakai, H, Lc, tr, kk } */
  function lukis(b, a) {
    const { K, gl, w, h, helai, H, Lc, tr, kk } = a,
      m = kini,
      z = b.s,
      W_ = z * 1.34,
      yy = b.y + W_ * 0.008,
      xx = b.x + W_ * 0.023,
      u1 = W_ / SAT;
    if (!ctx || ctx.gl !== gl) {
      try {
        ctx = { gl, B: K.prog(a.VP, FB), L: K.prog(a.VP, FL) };
      } catch (e) {
        console.warn("kitab", e.message);
        ctx = { gl, rusak: 1 };
      }
    }
    if (ctx.rusak) return false;
    {
      const md = MED[cahayaKini()];
      if (md && md.siap && !md.tx) {
        gl.activeTexture(gl.TEXTURE0);
        md.tx = [
          tekstur(gl, null, 0),
          tekstur(gl, md.im[0], 1, 1),
          tekstur(gl, md.im[1], 1, 1),
          tekstur(gl, md.im[2], 0, 1),
        ];
        const c = cahayaKini();
        if (K.T["o_" + c + "_lup"]) {
          gl.deleteTexture(K.T["o_" + c + "_lup"]);
          K.T["o_" + c + "_lup"] = tekstur(gl, md.im[3], 1, 1);
        }
        md.im = null;
      }
    }
    if (T < 0 || !m || !m.tx) return false;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, m.tx[0]);
    if (m.film && cam < 1 && m.film.readyState >= 2 && (m.waktu !== m.film.currentTime || !m.ada)) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, m.film);
      m.waktu = m.film.currentTime;
      m.ada = 1;
    }
    /* its size: on the pile exactly that of the object on the ring; open, as much as there is room under the names behind. Its foot doesn't move */
    const e = mulus(jepit(T / 1.15, 0, 1)),
      dasar = yy + DS * u1,
      k1 = jepit(Math.min((dasar - atap - 5) / (TINGGI * u1), (samping - 3) / (1.53 * u1)), 0.62, 1.12),
      k = campur(1, k1, e) * u1,
      L = BK * k,
      X = xx + (PX + 0.12 * e) * k - L / 2,
      Y = dasar - (PY + DS) * k - L / 2;
    /* the glass on the pile (as in engine/orbit.js), moved into this frame */
    const lw0 = z * 1.02,
      c0 = [b.x + b.lup[0] * z - lw0 * 0.0585 * 0.996, b.y + b.lup[1] * z - lw0 * 0.058],
      r0 = lw0 * R_LUP;
    lup0 = [(c0[0] - X) / L, (c0[1] - Y) / L];
    let q = lensa(T);
    if (keadaan === "menutup" && dariLup) {
      const s = mulus(jepit((m.u - dariTutup) / (1 - dariTutup), 0, 1));
      q = [campur(dariLup[0], lup0[0], s), campur(dariLup[1], lup0[1], s), dariLup[2] * (1 - s)];
    }
    const kp = k1 * u1,
      r1 = Math.max(0.62 * kp, Math.min(47, 0.8 * kp)),
      cx = X + q[0] * L,
      ty = Y + q[1] * L,
      r = campur(r0, r1, q[2]),
      /* its ring never covers a name behind; what it shows stays the line */
      cy = ty + Math.max(0, atap + r * 1.22 + 2 - ty) * q[2],
      pb = campur(1.6667, (1.74 * r1) / (0.1081 * BK * kp), q[2]),
      lw = r / R_LUP,
      ap = m.film && m.ada ? halus(0, 0.16, T) : cam;
    const pasang = (p) => {
      const u = p.u;
      gl.useProgram(p.p);
      m.tx.forEach((t, i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
      });
      gl.uniform1i(u.uF, 0);
      gl.uniform1i(u.uD, 1);
      gl.uniform1i(u.uL, 2);
      gl.uniform1i(u.uN, 3);
      if (u.uS) {
        gl.activeTexture(gl.TEXTURE0 + 7);
        gl.bindTexture(gl.TEXTURE_2D, K.T.o_n_kitab);
        gl.uniform1i(u.uS, 7);
        gl.uniform3f(u.uFs, xx - W_ / 2, yy - W_ / 2, W_);
        gl.uniform4f(u.uKs, 0.0026, 0.2109, 0.9518, 0.8646);
        gl.uniform2f(u.uSi, b.kilau, (kk || 0) * (1 - halus(0.05, 0.55, T)));
      }
      gl.uniform2f(u.uRes, w, h);
      gl.uniform3f(u.uFr, X, Y, L);
      gl.uniform3fv(u.uHz, H);
      gl.uniform3fv(u.uLc, Lc);
      gl.uniform3f(u.uLb, cx, cy, r);
      if (u.uTj) gl.uniform2f(u.uTj, cx, ty);
      gl.uniform4fv(u.uKf, KOTAK.film);
      gl.uniform4fv(u.uKd, KOTAK.diam);
      gl.uniform4fv(u.uKl, KOTAK.dekat);
      gl.uniform4fv(u.uKn, KOTAK.nyala);
      gl.uniform1f(u.uCam, m.film && m.ada ? cam : 1);
      gl.uniform1f(u.uAda, m.ada ? 1 : 0);
      gl.uniform1f(u.uAl, ap);
      gl.uniform1f(u.uKb, b.kabut);
      gl.uniform1f(u.uTr, tr);
      gl.uniform1f(u.uNy, ny);
      gl.uniform1f(u.uBs, q[2]);
      gl.uniform1f(u.uPb, pb);
      gl.uniform2f(u.uKt, JALAN[7][1], JALAN[7][2]);
      const s = sejakKetemu % 4.6;
      gl.uniform1f(u.uKi, sejakKetemu > 0 && s < 1.1 ? campur(-1.6, 1.7, halus(0, 1.1, s)) : -9);
    };
    if (ap < 1) helai("kitab", xx, yy, W_);
    pasang(ctx.B);
    K.kotak(
      ctx.B,
      X + KOTAK.film[0] * L,
      Y + KOTAK.film[1] * L,
      (KOTAK.film[2] - KOTAK.film[0]) * L,
      (KOTAK.film[3] - KOTAK.film[1]) * L,
    );
    pasang(ctx.L);
    K.kotak(ctx.L, cx - r - 1, cy - r - 1, r * 2 + 2, r * 2 + 2);
    gl.activeTexture(gl.TEXTURE0);
    helai("lup", cx + lw * 0.0585 * 0.996, cy + lw * 0.058, lw);
    return true;
  }
  W.KitabBuka = {
    langkah,
    lukis,
    muat,
    get keadaan() {
      return {
        keadaan,
        T,
        cam,
        ny,
        siap: !!(MED[cahayaKini()] || {}).siap,
        film: !!(kini && kini.film),
        waktu: kini && kini.film && kini.film.currentTime,
      };
    },
    uji(t) {
      T = t;
    },
  };
}
