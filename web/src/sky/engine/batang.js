/* Three-dimensional graphs of lit glass (`W.Batang`). One WebGL for all graphs of a page, copied into the canvas of each.
   panggung(canvas, { mata: [x, y] 0..1 or (w, h) => [x, y], jauh, lantai })  →  { gambar(things, t), ukur() }
     a block: { x0, x1, y0, y1 in px of the canvas (y goes down), z depth, r corner, sb "y" | "x" the way its value goes,
       w: [colour at the foot, colour at the end], k density (1 usual, 1.6 full), ny lit 0..1, f phase, pt reflection 0..1 }
     a ring: { cx, cy, R, r, a0, a1 radians from the top, clockwise, w, k, ny, f }
   Its front (z = 0) falls exactly on the page's own pixels, so names and numbers stay ordinary text. Without WebGL:
   flat shapes with a gradient. */
export function batang(W) {
  const D = document,
    V = `attribute vec3 s,n;uniform vec2 uW;uniform vec3 uE,uC,uD;uniform float uR,uB,uL,uM;uniform vec4 uO;varying vec3 vN,vP,vQ;
void main(){vec3 P,N;if(uB<.5){vec3 h=uD*.5;float r=min(uR,min(h.x,min(h.y,h.z)));P=uC+s*(h-r)+n*r;N=n;vQ=(P-uC)/uD+.5;}
else{float a=mix(uO.x,uO.y,s.x*.5+.5);vec2 d=vec2(sin(a),cos(a)),g=vec2(cos(a),-sin(a));P=uC+vec3(d*uO.z+(g*n.x+d*n.y)*uO.w,n.z*uO.w);N=vec3(g*n.x+d*n.y,n.z);vQ=vec3(s.x*.5+.5,n.y*.5+.5,n.z*.5+.5);}
vP=P;vN=N;if(uM>.5)P.y=2.*uL-P.y;float w=(uE.z-P.z)/uE.z;vec2 q=uE.xy*w+(P.xy-uE.xy);gl_Position=vec4(q/uW*2.-w,-P.z/2400.*w,w);}`,
    F = `precision highp float;varying vec3 vN,vP,vQ;uniform vec3 uE,uA,uZ,uI;uniform float uT,uK,uS,uF,uY,uB,uL,uM,uH;
void main(){vec3 N=normalize(vN),V=normalize(uE-vP);float nv=clamp(dot(N,V),0.,1.),t=uB>.5?.35+.65*vQ.x:uS<.5?vQ.y:vQ.x,l=uB>.5?vQ.y:uS<.5?vQ.x:1.-vQ.y;
vec3 c=mix(uA,uZ,smoothstep(0.,.92,t)),R=reflect(-V,N);float F=pow(1.-nv,2.4),d=max(dot(N,normalize(vec3(-.42,.72,.62))),0.);
float dp=uB>.5?1.:smoothstep(.72,.97,N.z),at=uB>.5?0.:smoothstep(.72,.97,N.y);
vec3 k=c*(.50+.58*d);
/* the light inside the glass: bright on its axis, brighter towards the end */
float in_=exp(-pow((l-.5)*2.6,2.));k+=uZ*in_*(.10+.34*t)*dp;
/* gloss: a soft band on the left, a thin line on the right, and the sky in it */
if(uB<.5){k+=uI*dp*(.30*smoothstep(.06,.13,l)*smoothstep(.36,.20,l)*(.45+.55*t)+.10*smoothstep(.90,.93,l)*smoothstep(.97,.94,l));}
else{float a=smoothstep(.10,.34,R.y)*smoothstep(.80,.52,R.y)*smoothstep(-.75,-.1,R.z);k*=1.02;k+=mix(uI,uZ,.45)*.30*a;}
k+=(uI*.62+uZ*.30)*F*(uB>.5?.45:1.);k=mix(k,mix(uZ,uI,.52),at*(.80+.20*t));
/* a small pulse that rises inside */
float p=fract(uT*.085+uF)*1.7-.25;k+=uI*exp(-pow((t-p)*8.,2.))*.17*(dp+.4*F+uB*.6);
k=mix(k,k*1.16+uZ*.10,uY);
float al=mix(uB>.5?.90:.62,.97,t);al=max(al,at);al=clamp((al+F*.3)*uK,0.,1.);
if(uM>.5){float j=(vP.y-uL)/uH;al*=.42*pow(clamp(1.-j,0.,1.),2.2);}
gl_FragColor=vec4(k*al,al);}`,
    VG = `attribute vec3 s;uniform vec2 uW;uniform vec4 uO;varying vec2 q;void main(){vec2 p=mix(uO.xy,uO.zw,s.xy*.5+.5);q=p;gl_Position=vec4(p/uW*2.-1.,.9,1.);}`,
    FG = `precision highp float;varying vec2 q;uniform vec4 uO,uK;uniform vec3 uZ;uniform float uP,uB,uL;void main(){float d;if(uB>.5){d=abs(length(q-uK.xy)-uK.z);}else{vec2 e=max(max(uK.xy-q,q-uK.zw),0.);d=length(e);}float a=exp(-d*d/(uP*uP*.30))*.34+exp(-d/uP*2.6)*.16;if(uB<.5&&q.y<uL)a*=exp((q.y-uL)/uP*2.2);a*=uL<-1e5?1.:1.;gl_FragColor=vec4(uZ*a,a*.62)*smoothstep(0.,uP*.25,min(min(q.x-uO.x,uO.z-q.x),min(q.y-uO.y,uO.w-q.y)));}`;
  let G = null;
  function mesin() {
    if (G !== null) return G;
    G = false;
    const cv = D.createElement("canvas"),
      gl = W.gl(cv, "webgl", {
        antialias: true,
        alpha: true,
        premultipliedAlpha: true,
        preserveDrawingBuffer: true,
      });
    if (!gl) return G;
    const pr = (a, b) => {
      const p = gl.createProgram();
      for (const [j, t] of [
        [gl.VERTEX_SHADER, a],
        [gl.FRAGMENT_SHADER, b],
      ]) {
        const h = gl.createShader(j);
        gl.shaderSource(h, t);
        gl.compileShader(h);
        if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) {
          console.warn("batang", gl.getShaderInfoLog(h));
          return null;
        }
        gl.attachShader(p, h);
      }
      gl.bindAttribLocation(p, 0, "s");
      gl.bindAttribLocation(p, 1, "n");
      gl.linkProgram(p);
      const u = {},
        n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const f = gl.getActiveUniform(p, i).name;
        u[f] = gl.getUniformLocation(p, f);
      }
      return { p, u };
    };
    const A = pr(V, F),
      B = pr(VG, FG);
    if (!A || !B) return G;
    /* a block with round corners: each point = its corner (s) and its way out (n) */
    const kt = [],
      ix = [],
      M = 5,
      pos = [];
    for (let i = 0; i <= M; i++) pos.push([-1, -Math.tan(((1 - i / M) * Math.PI) / 4)]);
    for (let i = 0; i <= M; i++) pos.push([1, Math.tan(((i / M) * Math.PI) / 4)]);
    for (let a = 0; a < 3; a++)
      for (const g of [-1, 1]) {
        const o = kt.length / 6,
          L = pos.length;
        for (const [su, u] of pos)
          for (const [sv, v] of pos) {
            const s = [0, 0, 0],
              n = [0, 0, 0];
            s[a] = g;
            s[(a + 1) % 3] = su;
            s[(a + 2) % 3] = sv;
            n[a] = g;
            n[(a + 1) % 3] = u;
            n[(a + 2) % 3] = v;
            const j = Math.hypot(...n);
            kt.push(...s, ...n.map((x) => x / j));
          }
        for (let i = 0; i < L - 1; i++)
          for (let j = 0; j < L - 1; j++) {
            const p = o + i * L + j,
              q = p + L;
            if (g > 0) ix.push(p, q, p + 1, q, q + 1, p + 1);
            else ix.push(p, p + 1, q, q, p + 1, q + 1);
          }
      }
    /* a bent tube: the body, then two ends of half a ball */
    const lk = [],
      il = [],
      NA = 72,
      NB = 22,
      NC = 7,
      baris = (s, f) => {
        for (let j = 0; j <= NB; j++) {
          const b = (j / NB) * 6.2831853;
          lk.push(s, 0, 0, Math.sin(f), Math.cos(f) * Math.cos(b), Math.cos(f) * Math.sin(b));
        }
      };
    let nb = 0;
    for (let i = NC; i > 0; i--) {
      baris(-1, (-i / NC) * 1.5707963);
      nb++;
    }
    for (let i = 0; i <= NA; i++) {
      baris((i / NA) * 2 - 1, 0);
      nb++;
    }
    for (let i = 1; i <= NC; i++) {
      baris(1, (i / NC) * 1.5707963);
      nb++;
    }
    for (let i = 0; i < nb - 1; i++)
      for (let j = 0; j < NB; j++) {
        const p = i * (NB + 1) + j,
          q = p + NB + 1;
        il.push(p, p + 1, q, q, p + 1, q + 1);
      }
    const bf = (d, t, e) => {
      const b = gl.createBuffer();
      gl.bindBuffer(t, b);
      gl.bufferData(t, d, gl.STATIC_DRAW);
      return b;
    };
    const K = {
        v: bf(new Float32Array(kt), gl.ARRAY_BUFFER),
        i: bf(new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER),
        n: ix.length,
      },
      C = {
        v: bf(new Float32Array(lk), gl.ARRAY_BUFFER),
        i: bf(new Uint16Array(il), gl.ELEMENT_ARRAY_BUFFER),
        n: il.length,
      },
      Q = {
        v: bf(
          new Float32Array([-1, -1, 0, 0, 0, 0, 1, -1, 0, 0, 0, 0, -1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0]),
          gl.ARRAY_BUFFER,
        ),
      };
    W.on(cv, "webglcontextlost", (e) => {
      e.preventDefault();
      G = null;
    });
    return (G = { cv, gl, A, B, K, C, Q });
  }
  const ikat = (gl, b) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.v);
    gl.enableVertexAttribArray(0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    if (b.i) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i);
  };
  const rgb = (c) => {
    if (Array.isArray(c)) return c;
    const m = /^#(\w\w)(\w\w)(\w\w)/.exec(c);
    return m ? m.slice(1, 4).map((x) => parseInt(x, 16) / 255) : [1, 1, 1];
  };
  function panggung(cv, o) {
    const c = cv.getContext("2d"),
      mt = o.mata || [0.5, 1.2],
      jr = typeof o.jauh === "function" ? o.jauh : () => o.jauh || 1150;
    let J = jr(),
      w = 0,
      h = 0,
      px = 1;
    const ukur = () => {
      J = jr();
      px = Math.min(innerWidth < 760 ? 2 : 1.75, window.devicePixelRatio || 1);
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = Math.round(w * px);
      cv.height = Math.round(h * px);
    };
    function gambar(B, t, geser) {
      if (!w || !h) return;
      const g = mesin();
      if (!g) {
        datar(B);
        return;
      }
      const { gl } = g,
        lb = cv.width,
        tg = cv.height;
      if (g.cv.width < lb) g.cv.width = lb;
      if (g.cv.height < tg) g.cv.height = tg;
      gl.viewport(0, g.cv.height - tg, lb, tg);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clearDepth(1);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const mm = typeof mt === "function" ? mt(w, h) : mt,
        lt = o.lantai != null ? h - o.lantai : -1e6,
        E = [w * (mm[0] + (geser ? geser[0] * 0.16 : 0)), h * (mm[1] + (geser ? geser[1] * 0.1 : 0)), J],
        I = o.kilap || [1, 1, 1];
      /* the light around it */
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      {
        const { p, u } = g.B;
        gl.useProgram(p);
        ikat(gl, g.Q);
        gl.uniform2f(u.uW, w, h);
        for (const b of B) {
          const k = (b.k == null ? 1 : b.k) * (0.34 + 0.66 * (b.ny || 0));
          if (k < 0.02) continue;
          const P = b.R ? b.r * 2.6 : Math.min(54, 26 + (b.sb === "x" ? 0 : 14)),
            K = b.R ? [b.cx, h - b.cy, b.R, 0] : [b.x0, h - b.y1, b.x1, h - b.y0],
            O = b.R
              ? [K[0] - b.R - P * 2, K[1] - b.R - P * 2, K[0] + b.R + P * 2, K[1] + b.R + P * 2]
              : [K[0] - P * 1.5, K[1] - P * 1.5, K[2] + P * 1.5, K[3] + P * 1.5];
          if (b.R) continue;
          gl.uniform4fv(u.uO, O);
          gl.uniform4fv(u.uK, K);
          gl.uniform3fv(
            u.uZ,
            rgb(b.w[1]).map((v) => v * k),
          );
          gl.uniform1f(u.uP, P);
          gl.uniform1f(u.uB, b.R ? 1 : 0);
          gl.uniform1f(u.uL, b.R || b.sb === "x" ? -1e6 : K[1]);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
      }
      const { p, u } = g.A;
      gl.useProgram(p);
      gl.uniform2f(u.uW, w, h);
      gl.uniform3fv(u.uE, E);
      gl.uniform1f(u.uT, t || 0);
      gl.uniform3fv(u.uI, I);
      gl.uniform1f(u.uL, lt);
      gl.uniform1f(u.uH, o.pantul || 90);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      let kini = null;
      const satu = (b, m) => {
        const s = b.R ? g.C : g.K;
        if (kini !== s) {
          ikat(gl, s);
          kini = s;
        }
        gl.uniform1f(u.uB, b.R ? 1 : 0);
        gl.uniform1f(u.uM, m);
        gl.uniform3fv(u.uA, rgb(b.w[0]));
        gl.uniform3fv(u.uZ, rgb(b.w[1]));
        gl.uniform1f(u.uK, b.k == null ? 1 : b.k);
        gl.uniform1f(u.uY, b.ny || 0);
        gl.uniform1f(u.uF, b.f || 0);
        gl.uniform1f(u.uS, b.sb === "x" ? 1 : 0);
        if (b.R) {
          gl.uniform3f(u.uC, b.cx, h - b.cy, 0);
          gl.uniform4f(u.uO, b.a0, b.a1, b.R, b.r);
        } else {
          gl.uniform3f(u.uC, (b.x0 + b.x1) / 2, h - (b.y0 + b.y1) / 2, -b.z / 2);
          gl.uniform3f(u.uD, Math.max(0.5, b.x1 - b.x0), Math.max(0.5, b.y1 - b.y0), b.z);
          gl.uniform1f(u.uR, b.r);
        }
        gl.drawElements(gl.TRIANGLES, s.n, gl.UNSIGNED_SHORT, 0);
      };
      if (o.lantai != null) {
        gl.cullFace(gl.FRONT);
        for (const b of B) if (!b.R && b.pt !== 0) satu(b, 1);
      }
      gl.cullFace(gl.BACK);
      /* the far ones first, so a side one looks through does not cut its neighbour */
      B.slice()
        .sort((a, b) => Math.abs((b.x0 || 0) - E[0]) - Math.abs((a.x0 || 0) - E[0]))
        .forEach((b) => satu(b, 0));
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, lb, tg);
      c.drawImage(g.cv, 0, 0, lb, tg, 0, 0, lb, tg);
    }
    function datar(B) {
      c.setTransform(px, 0, 0, px, 0, 0);
      c.clearRect(0, 0, w, h);
      const s = (v) => `rgb(${rgb(v).map((x) => Math.round(x * 255))})`;
      for (const b of B) {
        c.globalAlpha = b.k == null ? 1 : b.k;
        if (b.R) {
          c.strokeStyle = s(b.w[1]);
          c.lineWidth = b.r * 2;
          c.lineCap = "round";
          c.beginPath();
          c.arc(b.cx, b.cy, b.R, b.a0 - Math.PI / 2, b.a1 - Math.PI / 2);
          c.stroke();
        } else {
          const g =
            b.sb === "x"
              ? c.createLinearGradient(b.x0, 0, b.x1, 0)
              : c.createLinearGradient(0, b.y1, 0, b.y0);
          g.addColorStop(0, s(b.w[0]));
          g.addColorStop(1, s(b.w[1]));
          c.fillStyle = g;
          c.beginPath();
          if (c.roundRect)
            c.roundRect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0, Math.min(b.r, (b.y1 - b.y0) / 2));
          else c.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0);
          c.fill();
        }
      }
      c.globalAlpha = 1;
    }
    /* how far up its top side is seen: the number stands above that */
    const naik = (y, z) =>
      Math.max(0, (y - h * (1 - (typeof mt === "function" ? mt(w, h) : mt)[1])) * (1 - J / (J + z)));
    ukur();
    return {
      gambar,
      ukur,
      naik,
      atur(l) {
        o.lantai = l;
      },
      get w() {
        return w;
      },
      get h() {
        return h;
      },
    };
  }
  W.Batang = { panggung, rgb };
}
