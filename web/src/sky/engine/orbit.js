/* Orbit: the objects that turn round the Earth on the home page (scroll, open mushaf, books under a glass, three
 * video covers), each with its own light, and the line they travel on. Call `orbit(W, covers)` in the page script;
 * `covers(put)` hands over a canvas with the three covers side by side (864x512): `put(canvas)` at once, and again whenever
 * a cover has come. */
import { ORBIT } from "./orbit_pictures";

export function orbit(W, covers) {
  const { LAP, warnaDi } = W.Lapang,
    hx = (s) => [0, 2, 4].map((i) => parseInt(s.substr(i, 2), 16)),
    n3 = (c) => [c[0] / 255, c[1] / 255, c[2] / 255],
    cv = (a, b, u) => a.map((x, i) => W.Langit.campur(x, b[i], u));

  /* helai: one piece of an object's picture (its light is already in it) with a map of its slopes, so the glint really
     travels over its surface. uKb: haze, uTr: brightness, uKi: place of the glint, uKk: its strength, uAl: visible.
     uFr: the whole frame on the screen (x, y, width). uTu.y: 1 = fades like light. uTu.x > 0: a sheet of a scroll: uTu.x how
     far its writing has appeared, uPt = upper and lower edge on the screen, its slant, and the x of its middle.
     uLb: a round hole for the glass. uKt: the patch inside the picture */
  const FB = `precision highp float;varying vec2 p,t;uniform sampler2D uW,uN;uniform vec3 uHz,uLc,uFr,uLb,uPut;uniform vec4 uPt,uKt;uniform vec2 uTu,uKs;uniform float uKb,uTr,uKi,uKk,uAl;
void main(){vec2 g2=uKt.xy+t*uKt.zw;vec4 c=texture2D(uW,g2);float al=uAl;vec3 w=c.rgb*uTr;
 if(uTu.x>0.){float k=texture2D(uN,t).r*(1.-smoothstep(uTu.x-.07,uTu.x,t.y));w*=mix(vec3(1.),vec3(.150,.066,.026),k);float y=p.y-(p.x-uPt.w)*uPt.z,a0=y-uPt.x,a1=uPt.y-y,s=uFr.z*.030;w*=1.-.42*exp(-max(0.,a0-uFr.z*.040)/s)-.30*exp(-max(0.,a1-uFr.z*.040)/s);al*=smoothstep(-.5,.5,a0)*smoothstep(-.5,.5,a1);}
 else if(uKk>0.){vec3 q=texture2D(uN,t).rgb;vec2 f=(p-uFr.xy)/uFr.z,e=vec2(f.x-.5,.5-f.y);float d=dot(q.xy*2.-1.+e*.62,vec2(.80,.60))-uKi;float g=exp(-d*d*150.)*.62+exp(-d*d*14.)*.20;w+=uLc*g*q.z*uKk*c.a;float d2=d+uKi-uKs.x;w+=mix(uLc,vec3(1.),.4)*exp(-d2*d2*34.)*(.25+.75*q.z)*uKs.y*c.a;}
 w+=uPut*c.a;w=min(w,vec3(c.a));if(uLb.z>0.)al*=smoothstep(uLb.z-1.,uLb.z,length(p-uLb.xy));w=mix(w,uHz*c.a,uKb);gl_FragColor=vec4(w,c.a*mix(1.,al,uTu.y))*al;}`;
  /* the glass: the pile of books, larger, inside the ring. uLb: centre and radius, uFr + uKt: where the books are on the screen */
  const FL2 = `precision highp float;varying vec2 p;uniform sampler2D uW;uniform vec3 uHz,uLc,uLb,uFr;uniform vec4 uKt;uniform float uKb,uTr;
void main(){vec2 q=(p-uLb.xy)/uLb.z;float r=length(q),a=smoothstep(1.,1.-1.2/uLb.z,r);if(a<=0.)discard;vec2 m=uLb.xy+(p-uLb.xy)*(.60+.16*r*r*r*r);vec2 g=((m-uFr.xy)/uFr.z-uKt.xy)/(uKt.zw-uKt.xy);vec4 c=texture2D(uW,g)*step(0.,g.x)*step(g.x,1.)*step(0.,g.y)*step(g.y,1.);vec3 w=c.rgb*uTr*1.10;
 float tp=smoothstep(.62,1.,r),kl=exp(-pow((q.x*.62+q.y*.78+.46)/.13,2.))*smoothstep(1.,.80,r)*.30+exp(-pow((r-.90)/.05,2.))*smoothstep(-.1,1.,dot(q,vec2(.55,.70)))*.55;float b=max(c.a,.12+.20*tp);w+=uLc*(.05+.12*tp)*(1.-c.a*.6);w+=(1.-w)*uLc*kl;b=max(b,kl);w=mix(w,uHz*b,uKb);gl_FragColor=vec4(min(w,vec3(b)),b)*a;}`;
  /* three glass screens with real video covers, standing in space: centre and turn in uP (x, z, turn, tilt), from the back. Their thickness, frame and reflection are worked out */
  const FV = `precision highp float;varying vec2 p;uniform sampler2D uW;uniform vec3 uC,uHz,uLc;uniform vec4 uP[3];uniform vec3 uI,uMn,uY;uniform float uKb,uTr,uKi,uKk;uniform vec2 uKs;const vec2 B=vec2(.288,.500);
float kr(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
float sg(vec2 q){q.x+=.018;q.x-=.012;const float k=1.7320508;q=vec2(q.y,-q.x);float r=.052;q.x=abs(q.x)-r;q.y=q.y+r/k;if(q.x+k*q.y>0.)q=vec2(q.x-k*q.y,-k*q.x-q.y)/2.;q.x-=clamp(q.x,-2.*r,0.);return -length(q)*sign(q.y)-.020;}
void main(){vec2 s=vec2(p.x-uC.x,uC.y-p.y)/uC.z;vec3 O=vec3(0.,.10,3.1),d=vec3(s,0.)-O;float px=.85/uC.z;vec4 o=vec4(0.);
 for(int i=0;i<3;i++){vec4 q=uP[i];float mn=i==0?uMn.x:i==1?uMn.y:uMn.z,id=i==0?uI.x:i==1?uI.y:uI.z,yy=i==0?uY.x:i==1?uY.y:uY.z;float c=cos(q.z),n=sin(q.z);vec3 U=vec3(c,0.,-n),N=vec3(n,0.,c),V=vec3(0.,1.,0.);float cr=cos(q.w),sr=sin(q.w);vec3 U2=U*cr+V*sr,V2=V*cr-U*sr,C=vec3(q.x,yy,q.y);
  vec3 P=O+d*(dot(C-O,N)/dot(d,N))-C;vec2 u=vec2(dot(P,U2),dot(P,V2));float f=kr(u,B,.062),e=1.;vec2 ue=u;
  for(int k=1;k<6;k++){vec3 C2=C-N*(.0085*float(k));vec3 Q=O+d*(dot(C2-O,N)/dot(d,N))-C2;vec2 v=vec2(dot(Q,U2),dot(Q,V2));float g=kr(v,B,.062);if(g<e){e=g;ue=v;}}
  o.rgb*=1.-.52*smoothstep(.13,-.03,kr(u+vec2(0.,.022),B,.07))*step(.001,o.a);
  float as=smoothstep(px,-px,e),af=smoothstep(px,-px,f);vec3 lg=vec3(.62,.70,.82)*(.30+.80*pow(.5+.5*sin(ue.y*5.+ue.x*3.+uKi*2.+1.2),4.));lg=mix(lg,uLc*1.05,.55*smoothstep(.15,.5,ue.y));o=mix(o,vec4(lg,1.),as);
  vec2 iv=u/(B-.017)*.5+.5;float fi=kr(u,B-.017,.047);vec3 im=texture2D(uW,vec2((id+clamp(iv.x,.004,.996))/3.,1.-clamp(iv.y,.002,.998))).rgb;im*=mix(.80,1.08,mn);
  vec3 cf=mix(vec3(.030,.040,.065),im,smoothstep(px,-px,fi));float tp=smoothstep(-.0085,-.0045,f);float ar=.5+.5*dot(normalize(u/B+1e-4),normalize(vec2(.65,.75)));cf=mix(cf,mix(vec3(.30,.36,.46),uLc*1.06,ar*ar),tp);
  float x=u.x*.80+u.y*.58+q.z*.9-uKi*.42;float kc=smoothstep(-.004,.004,x-.10)*(1.-smoothstep(.10,.52,x))*.20+exp(-pow((x-.045)/.012,2.))*.13;cf+=(1.-cf)*uLc*kc*uKk*(1.-tp);{float x2=(s.x*.94+s.y*.34)-uKs.x*.62;cf+=(1.-cf)*exp(-x2*x2*190.)*uKs.y*(.42+.58*tp);}
  if(mn>.01){float st=sg(vec2(.200-u.x,u.y+.425)/.44)*.44;cf*=1.-.30*mn*smoothstep(.05,-.01,st);cf=mix(cf,vec3(1.),smoothstep(px,-px,st)*mn);}
  o=mix(o,vec4(cf,1.),af);}
 o.rgb=min(o.rgb*mix(1.,uTr,.6),vec3(o.a));o.rgb=mix(o.rgb,uHz*o.a,uKb);gl_FragColor=o;}`;
  /* thin haze in front of an Earth that is far away */
  const FK =
    "precision highp float;varying vec2 p;uniform vec4 uC;uniform vec3 uHz;uniform float uKb;void main(){float a=(1.-smoothstep(uC.z-1.,uC.z+.6,length(p-uC.xy)))*uKb;gl_FragColor=vec4(uHz*a,a);}";
  const FG =
    "precision highp float;varying vec2 p;uniform vec4 uC;uniform vec3 uHz;uniform float uKb;void main(){float d=length(p-uC.xy)/uC.z;float a=(exp(-d*d*4.6)-.0101)*uKb;a=max(0.,a);gl_FragColor=vec4(uHz*a,a);}";
  /* the line of the orbit: thin and always there, bright in front, lost in the haze behind. Every few seconds one spark with
     a short tail runs round it once.
     uC: centre, X0, Y0; uD: distance of the eye, cos of the tilt; uMk: names and arrows, the line grows thin there; uHd: angle
     of the spark, length of its tail (angle), direction, strength; uHp: where it is on the screen; uGl: its colour */
  const FJ = `precision highp float;varying vec2 p;uniform vec4 uC,uHd;uniform vec2 uD,uHp;uniform float uKk,uPx;uniform vec3 uLc,uGl;uniform vec4 uMk[7];
vec2 cc(vec2 q){float m=uD.x-uD.y,z=q.y*uD.x/(uC.w*m+q.y*uD.y),s=m/(uD.x-uD.y*z);return vec2(q.x/(uC.z*s),z);}
void main(){vec2 q=p-uC.xy;float at=-.56*uC.w,lu=step(q.y,at);q.y=max(q.y,at);vec2 c=cc(q);float f=length(c)-1.,fx=length(cc(q+vec2(1.,0.)))-1.-f,fy=length(cc(q+vec2(0.,1.)))-1.-f;float d=abs(f)/max(length(vec2(fx,fy)),1e-5)+lu*1e3;float z=c.y,te=mix(.26,.44,smoothstep(-1.,1.,z)),ga=1.-smoothstep(te,te+uPx,d),pd=exp(-d*d/(6.+14.*max(0.,z)));
 float a=(ga*mix(.46,.80,smoothstep(-1.,1.,z))+pd*mix(.09,.07,smoothstep(-1.,0.,z)))*uKk,ms=1.;
 for(int i=0;i<7;i++){float r=length(max(abs(p-uMk[i].xy)-uMk[i].zw,0.));ms*=clamp(smoothstep(1.,6.5,r)+1.-min(1.,uMk[i].w/6.5),0.,1.);}
 a=clamp(a*ms,0.,1.);vec3 w=uLc*a;
 if(uHd.w>.003){float an=atan(c.x,c.y),dl=mod((uHd.x-an)*uHd.z+3.14159265,6.2831853)-3.14159265;float k=dl>=0.?exp(-dl/uHd.y*3.1)*(1.-smoothstep(uHd.y*.9,uHd.y*1.5,dl)):exp(-pow(dl/(uHd.y*.035),2.)),l=mix(.95,1.15,smoothstep(-1.,1.,z)),e=length(p-uHp)/l;
  float it=exp(-d*d/(1.7*l*l))*k,ha=exp(-d/(3.6*l))*k*.52*smoothstep(at,at*.72,q.y);it=min(1.,it+exp(-e*e/6.5));ha+=exp(-e/4.6)*.55+exp(-e/22.)*.20;float q1=uHd.w*mix(.22,1.,ms);it*=q1;ha*=q1*(1.-it);float b=clamp(it+ha*.62,0.,1.);w=w*(1.-b)+mix(uGl,vec3(1.),.90)*it+uGl*ha;a=a*(1.-b)+b;}
 gl_FragColor=vec4(min(w,vec3(1.)),a);}`;
  /* a gleam along the upper edge of the Earth as the spark passes in front: uKl = 0 left, 1 right */
  const FT2 =
    "precision highp float;varying vec2 p;uniform vec4 uC;uniform vec3 uHz;uniform vec2 uKl;void main(){vec2 q=(p-uC.xy)/uC.z;float r=length(q),e=exp(-pow((r-.982)/.020,2.))+.34*exp(-pow((r-.93)/.075,2.))*step(r,1.01),h=atan(q.y,q.x),t=mix(-3.35,.20,uKl.x),d=mod(h-t+3.14159265,6.2831853)-3.14159265,a=min(1.,e*exp(-d*d/.16)*uKl.y);gl_FragColor=vec4(mix(uHz,vec3(1.),.55)*a,a*.8);}";
  const PIJAR = { pagi: [1, 0.8, 0.46], siang: [0.72, 0.9, 1], sore: [1, 0.74, 0.38], malam: [0.56, 0.9, 1] };
  /* the patch of each piece inside its frame: left, top, right, bottom. NM: those with a map of slopes */
  const KTK = {
      rol: [0.0625, 0.431, 0.9805, 0.5742],
      lembar: [0.1823, 0.1224, 0.806, 0.8997],
      mushaf: [0.0794, 0.181, 0.9206, 0.9089],
      kitab: [0.0026, 0.2109, 0.9518, 0.8646],
      lup: [0.2201, 0.2188, 0.7852, 0.7852],
    },
    NM = { rol: "rol", mushaf: "mushaf", kitab: "kitab", lup: "lup" };

  W.Lapang.benda = ({ K, gl, g2, VP, ukuran, termuat }) => {
    let Bd, Le, Vd, Kb, Jj, Gl, Tp;
    /* the five objects: their pictures are fetched once for each light */
    const OB = {},
      unggah = (n, src) =>
        new Promise((ok) => {
          const im = new Image(),
            pasang = (im) => {
              const t = K.T[n] || (K.T[n] = gl.createTexture());
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, t);
              gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, n.slice(0, 4) !== "o_n_" || n === "o_n_kata");
              gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
              gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
              if (g2) gl.generateMipmap(gl.TEXTURE_2D);
              for (const [k, v] of [
                [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
                [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
                [gl.TEXTURE_MIN_FILTER, g2 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR],
                [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
              ])
                gl.texParameteri(gl.TEXTURE_2D, k, v);
              termuat();
              ok();
              W.Situs && W.Situs.minta(1);
            };
          if (typeof src === "function") return void src(pasang);
          im.onload = () => pasang(im);
          im.src = src;
        });
    const muatBenda = (c) => {
      if (OB[c]) return;
      OB[c] = 1;
      const q = c === "n" ? { ...ORBIT.n, sampul: covers } : ORBIT[c];
      Promise.all(Object.keys(q).map((n) => unggah("o_" + c + "_" + n, q[n]))).then(() => {
        OB[c] = 2;
        W.Situs && W.Situs.minta(1);
      });
    };
    const pasangTex = (unit, n) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, K.T[n]);
    };
    function lukis(o, s, l) {
      const [w, h, pix] = ukuran();
      if (!Bd) {
        try {
          Bd = K.prog(VP, FB);
          Le = K.prog(VP, FL2);
          Vd = K.prog(VP, FV);
          Kb = K.prog(VP, FK);
          Jj = K.prog(VP, FJ);
          Gl = K.prog(VP, FG);
          Tp = K.prog(VP, FT2);
        } catch (e) {
          console.warn("orbit", e.message);
          Bd = { rusak: 1 };
        }
      }
      if (Bd.rusak) return;
      const c = LAP[s.nama] ? s.nama : "siang";
      muatBenda("n");
      muatBenda(c);
      const pakai = OB[c] === 2 ? c : ["siang", "malam", "pagi", "sore"].find((k) => OB[k] === 2),
        hz = (x, y) =>
          warnaDi(
            s,
            x / w,
            Math.max(0, (((l.hor == null ? h : l.hor) - y) / (l.skala || h)) * (l.rapat || 1)),
          );
      if (l.orbit && l.orbit.y + l.orbit.Y * 1.4 > 0) {
        const j = l.orbit;
        gl.useProgram(Jj.p);
        gl.uniform2f(Jj.u.uRes, w, h);
        gl.uniform4f(Jj.u.uC, j.x, j.y, j.X, j.Y);
        gl.uniform2f(Jj.u.uD, j.D, j.C);
        gl.uniform1f(Jj.u.uKk, j.k);
        gl.uniform1f(Jj.u.uPx, 1 / pix + 0.1);
        {
          const q = j.sinar;
          gl.uniform4fv(Jj.u.uHd, q ? [q.a, q.ekor, q.ar, q.k] : [0, 1, 1, 0]);
          gl.uniform2f(Jj.u.uHp, q ? q.x : 0, q ? q.y : 0);
          gl.uniform3fv(Jj.u.uGl, PIJAR[s.nama] || PIJAR.siang);
        }
        gl.uniform3fv(Jj.u.uLc, s.tinta ? n3(cv(s.lc, [255, 255, 255], 0.5)) : [1, 1, 1]);
        const mk = new Float32Array(28);
        (j.sela || []).forEach((q, i) => i < 7 && mk.set(q, i * 4));
        gl.uniform4fv(Jj.u.uMk, mk);
        const at = j.sinar ? 70 : 0;
        K.kotak(Jj, j.x - j.X * 0.64 - 70, j.y - j.Y * 0.56 - at, j.X * 1.28 + 140, j.Y * 1.81 + 60 + at);
        /* as wide as its glow, so no edge shows; above its line (`lu`) only the glow of the running light is left */
      }
      for (const b of l.benda) {
        const tg = (b.r || b.s) * 1.3;
        if (b.y + tg < 0 || b.y - tg > h) continue;
        if (b.sinar > 0.004) {
          const r = b.sinarR;
          gl.useProgram(Gl.p);
          gl.uniform2f(Gl.u.uRes, w, h);
          gl.uniform4f(Gl.u.uC, b.x, b.y, r, 0);
          gl.uniform3fv(Gl.u.uHz, s.tinta ? n3(hx("7fb0ff")) : [1, 1, 1]);
          gl.uniform1f(Gl.u.uKb, b.sinar * (s.tinta ? 0.2 : 0.24));
          K.kotak(Gl, b.x - r, b.y - r, r * 2, r * 2);
        }
        if (b.bumi) {
          if (o.bumi) o.bumi(K, w, h, pix, o);
          if (b.kabut > 0.004) {
            gl.useProgram(Kb.p);
            gl.uniform2f(Kb.u.uRes, w, h);
            gl.uniform4f(Kb.u.uC, b.x, b.y, b.r, 0);
            gl.uniform3fv(Kb.u.uHz, hz(b.x, b.y));
            gl.uniform1f(Kb.u.uKb, b.kabut);
            K.kotak(Kb, b.x - b.r - 2, b.y - b.r - 2, b.r * 2 + 4, b.r * 2 + 4);
          }
          if (b.kilat && b.kilat[1] > 0.01) {
            const r = b.r * 1.12;
            gl.useProgram(Tp.p);
            gl.uniform2f(Tp.u.uRes, w, h);
            gl.uniform4f(Tp.u.uC, b.x, b.y, b.r, 0);
            gl.uniform3fv(Tp.u.uHz, PIJAR[s.nama] || PIJAR.siang);
            gl.uniform2f(Tp.u.uKl, b.kilat[0] * 0.5 + 0.5, b.kilat[1]);
            K.kotak(Tp, b.x - r, b.y - r, r * 2, r * 2);
          }
          continue;
        }
        if (!pakai || OB.n !== 2) continue;
        const H = hz(b.x, b.y),
          Lc = n3(s.lc),
          tr = b.terang * (s.tinta ? 1.1 : 1),
          kk = b.kuat * (s.tinta ? 0.62 : 0.8);
        /* one piece: name of the picture, centre of the frame, width of the frame, options */
        const helai = (n, x, y, W_, q = {}) => {
          const k = q.ktk || KTK[n],
            X = x - W_ / 2,
            Y = y - W_ / 2,
            u = Bd.u;
          gl.useProgram(Bd.p);
          pasangTex(0, q.tex || "o_" + pakai + "_" + n);
          pasangTex(1, "o_n_" + (q.tulis ? (b.awal && K.T.o_n_awal ? "awal" : "tinta") : NM[n] || "rol"));
          gl.uniform1i(u.uW, 0);
          gl.uniform1i(u.uN, 1);
          gl.uniform2f(u.uRes, w, h);
          gl.uniform3f(u.uFr, X, Y, W_);
          gl.uniform4fv(u.uKt, q.petak || [0, 0, 1, 1]);
          gl.uniform2f(u.uTu, q.tulis || 0, q.cahaya || 0);
          gl.uniform4fv(u.uPt, q.potong || [0, 0, 0, 0]);
          gl.uniform3fv(u.uLb, q.lubang || [0, 0, 0]);
          gl.uniform3fv(u.uPut, q.putih || [0, 0, 0]);
          gl.uniform3fv(u.uHz, H);
          gl.uniform3fv(u.uLc, Lc);
          gl.uniform1f(u.uKb, b.kabut * (q.kb == null ? 1 : q.kb));
          gl.uniform1f(u.uTr, tr);
          gl.uniform1f(u.uKi, b.kilau);
          gl.uniform1f(u.uKk, n === "mushaf" ? kk * 0.42 : NM[n] ? kk : 0);
          gl.uniform1f(u.uAl, q.al == null ? 1 : q.al);
          gl.uniform2fv(u.uKs, b.kilat || [0, 0]);
          K.kotak(Bd, X + k[0] * W_, Y + k[1] * W_, (k[2] - k[0]) * W_, (k[3] - k[1]) * W_);
        };
        const pijar = (x, y, r, k, c) => {
          gl.useProgram(Gl.p);
          gl.uniform2f(Gl.u.uRes, w, h);
          gl.uniform4f(Gl.u.uC, x, y, r, 0);
          gl.uniform3fv(Gl.u.uHz, c);
          gl.uniform1f(Gl.u.uKb, k);
          K.kotak(Gl, x - r, y - r, r * 2, r * 2);
        };
        const z = b.s;
        if (b.n === "naskah") {
          if (b.awal && !OB.awal) {
            OB.awal = 1;
            unggah("o_n_awal", ORBIT.awal).then(() => W.Situs.minta(1));
          }
          if (b.awal && !K.T.o_n_awal)
            b.tulis = 0; /* the scroll: its sheet hangs from the upper rod, the lower rod comes down as it opens */
          const W_ = z * 1.34,
            k = W_ * 0.3492,
            bk = b.buka,
            ya = b.y - k * bk,
            yb = b.y + k * bk;
          helai("lembar", b.x, ya + k, W_, {
            tulis: Math.max(0.001, b.tulis),
            potong: [ya, yb, 0.0523, b.x],
          });
          helai("rol", b.x, yb, W_);
          helai("rol", b.x, ya, W_);
        } else if (b.n === "quran") {
          const W_ = z * 1.34,
            yy = b.y + z * 0.02;
          helai("mushaf", b.x, yy, W_);
          if (b.nyala > 0.01)
            pijar(b.x, yy - W_ * 0.06, W_ * 0.46, b.nyala * (s.tinta ? 0.34 : 0.26), [1, 0.9, 0.62]);
          for (const q of b.kata || []) {
            const a = q.al * (1 - b.kabut);
            if (a < 0.01) continue;
            const X = b.x + q.x * z,
              Y = yy - q.y * z,
              lw = z * q.s;
            pijar(X, Y, lw * 0.46, a * (s.tinta ? 0.34 : 0.3), [1, 0.86, 0.5]);
            helai("kata", X, Y, lw, {
              tex: "o_n_kata",
              ktk: [0, 0, 1, 1],
              petak: [(q.i % 3) / 3, ((q.i / 3) | 0) / 2, 1 / 3, 1 / 2],
              al: a,
              cahaya: 1,
              kb: 0,
              putih: [q.p * 0.9, q.p * 0.8, q.p * 0.5],
            });
          }
        } else if (b.n === "kitab") {
          if (W.KitabBuka && W.KitabBuka.lukis(b, { K, gl, VP, w, h, helai, pakai, H, Lc, tr, kk })) continue;
          const W_ = z * 1.34,
            yy = b.y + W_ * 0.008,
            xx = b.x + W_ * 0.023,
            lx = b.x + b.lup[0] * z,
            ly = b.y + b.lup[1] * z,
            lw = z * 1.02,
            r = ((lw * 0.59) / (2 * 1.27 * 1.35)) * 1.02,
            cx = lx - lw * 0.0585 * 0.996,
            cy = ly - lw * 0.058,
            kt = KTK.kitab;
          helai("kitab", xx, yy, W_, { lubang: [cx, cy, r] });
          const u = Le.u;
          gl.useProgram(Le.p);
          pasangTex(0, "o_" + pakai + "_kitab");
          gl.uniform1i(u.uW, 0);
          gl.uniform2f(u.uRes, w, h);
          gl.uniform3f(u.uLb, cx, cy, r);
          gl.uniform3f(u.uFr, xx - W_ / 2, yy - W_ / 2, W_);
          gl.uniform4fv(u.uKt, kt);
          gl.uniform3fv(u.uHz, H);
          gl.uniform3fv(u.uLc, Lc);
          gl.uniform1f(u.uKb, b.kabut);
          gl.uniform1f(u.uTr, tr);
          K.kotak(Le, cx - r - 1, cy - r - 1, r * 2 + 2, r * 2 + 2);
          helai("lup", lx, ly, lw);
        } else if (b.n === "video") {
          const u = Vd.u,
            S_ = z * 1.06,
            P = b.layar.slice().sort((q, r) => q.z - r.z);
          gl.useProgram(Vd.p);
          pasangTex(0, "o_n_sampul");
          gl.uniform1i(u.uW, 0);
          gl.uniform2f(u.uRes, w, h);
          gl.uniform3f(u.uC, b.x, b.y, S_);
          const f = new Float32Array(12);
          P.forEach((q, i) => f.set([q.x, q.z, q.hadap, q.miring], i * 4));
          gl.uniform4fv(u.uP, f);
          gl.uniform3f(u.uI, P[0].i, P[1].i, P[2].i);
          gl.uniform3f(u.uMn, P[0].muka, P[1].muka, P[2].muka);
          gl.uniform3f(u.uY, P[0].y, P[1].y, P[2].y);
          gl.uniform3fv(u.uHz, H);
          gl.uniform3fv(u.uLc, Lc);
          gl.uniform1f(u.uKb, b.kabut);
          gl.uniform1f(u.uTr, tr);
          gl.uniform1f(u.uKi, b.kilau);
          gl.uniform1f(u.uKk, b.kuat);
          gl.uniform2fv(u.uKs, b.kilat || [0, 0]);
          K.kotak(Vd, b.x - S_ * 0.9, b.y - S_ * 0.66, S_ * 1.8, S_ * 1.32);
        }
      }
    }
    return { lukis, ada: (c) => OB[c] === 2 && OB.n === 2 };
  };
}
