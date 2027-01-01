/* Bumi: the large Earth (NASA Blue Marble by day, Black Marble by night) that can be turned by hand, with the
 * places of the atlas as points of light. Only for pages that show it: a page script calls `bumi(W)` before
 * `S.pasangBumi`. The small one in the navigation is bumi_kecil.js. */
import { arah, vek } from "./bumi_kecil";
import { GAMBAR } from "./pictures";

export function bumi(W) {
  const { jepit, halus, campur } = W.Langit,
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  const VP =
    "attribute vec2 a;uniform vec4 uK;uniform vec2 uRes;varying vec2 p;void main(){p=uK.xy+a*uK.zw;gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}";
  /* A marble: Blue Marble under a clear, glossy layer. uL direction of the light, uLc its colour, uLk its strength,
     uLa light from the sky; uS1/uS2 the sky above and at the horizon, uAir the water below; uGs moves the glint
     (pointer, or the tilt of the phone); uHari 1 in a day sky, 0 in space; uKota city lights; uBln colour of moonlight */
  const FP = `precision highp float;varying vec2 p;uniform sampler2D uB,uA,uM;uniform vec4 uC;uniform mat3 uPutar;uniform vec3 uL,uLc,uS1,uS2,uAir;uniform float uPix,uHari,uG,uAda,uLk,uLa,uKota,uBln;uniform vec2 uGs;uniform vec4 uBy;uniform float uBk;uniform sampler2D uW;uniform vec4 uWb;uniform float uWk;
vec2 uvb(vec3 e){return vec2(atan(e.x,e.z)/6.2831853+.5,.5-asin(clamp(e.y,-1.,1.))/3.14159265);}
float aw(vec2 u){return smoothstep(.10,.90,texture2D(uA,vec2(fract(u.x+uG),u.y)).r);}
void main(){vec2 s=vec2(p.x-uC.x,uC.y-p.y)/uC.z;float rr=length(s);vec3 V=vec3(0.,0.,1.);
 vec3 n=vec3(s/max(rr,1.),sqrt(max(0.,1.-min(1.,rr*rr))));float sd=dot(n,uL),dif=smoothstep(-.30,.95,sd);
 vec2 uv=uvb(uPutar*n);vec3 t=texture2D(uB,uv).rgb;float a=aw(uv),by=aw(uvb(uPutar*normalize(n+(uL-n*sd)*.014)));
 float laut=smoothstep(.02,.12,t.b-t.r);
 /* regions by year (masa.js): glowing on the land, under the clouds and the clear layer */
 vec3 wl=vec3(0.);float wm=0.;if(uWk>0.){vec2 w=(uv-uWb.xy)/uWb.zw,e=step(vec2(0.),w)*step(w,vec2(1.));wl=texture2D(uW,w).rgb*e.x*e.y*uWk;wm=max(wl.r,max(wl.g,wl.b));a*=1.-.72*min(1.,wm*1.5);}
 vec3 c=mix(pow(t,vec3(1.18))*vec3(1.04,.97,.86),mix(vec3(.012,.085,.30),vec3(.03,.36,.62),clamp((t.b-.30)/.17,0.,1.)),laut);
 if(wm>.004)c=mix(c,wl/wm*(.36+.62*dot(c,vec3(.3,.59,.11))),min(1.,wm*1.5)*.74);
 c=mix(c,dot(c,vec3(.3,.55,.15))*vec3(.46,.76,1.22),.72*uBln);
 vec3 amb=mix(uS2,uS1,n.y*.5+.5);
 c*=(uLc*uLk*1.18*dif+amb*uLa*uHari+vec3(.05,.08,.14)*(1.-uHari))*(1.-.45*by*(1.-a)*smoothstep(-.1,.3,sd));
 vec3 ac=min(uLc*uLk*(.20+.86*smoothstep(-.15,.8,sd-.18*(by-.3)))*mix(smoothstep(-.35,.25,sd),1.,uHari)+amb*uLa*.72*uHari+vec3(.02,.03,.06)*(1.-uHari),vec3(1.05));
 c=mix(c,ac,a*.93);
 c+=wl*(.08+.26*(1.-uHari)+.30*(1.-smoothstep(-.1,.5,sd)))*(1.-.6*a);
 if(uKota>0.)c+=vec3(1.,.72,.34)*texture2D(uM,uv).r*(1.-smoothstep(-.10,.42,sd))*(1.-.7*a)*uKota*1.35;
 float tb=1.-exp(-.060/(n.z+.05));c=mix(c,mix(vec3(.30,.62,1.)*(.10+.97*dif),mix(amb,vec3(.55,.82,1.),.45),.55*uHari),tb*.80);
 if(uBk>.0){vec2 e=(p-uBy.xy)/uBy.zw;float d=dot(e,e);c*=1.-uBk*.66*exp(-d*d*.8);}
 /* the clear layer */
 vec3 r=2.*n.z*n-V;vec2 gs=uGs*.5;float F=.035+.965*pow(1.-n.z,4.2),ry=r.y;
 vec3 ev=mix(mix(mix(uS2,vec3(1.),.25),uAir,smoothstep(0.,-.45,ry)),mix(mix(uS2,vec3(1.),.55),uS1,smoothstep(0.,.75,ry)),smoothstep(-.10,.10,ry));
 float kc=smoothstep(.35,.95,texture2D(uA,vec2(atan(r.x+gs.x,abs(r.z)+.35)*.1432+.31,.38-ry*.22+gs.y*.1)).r)*smoothstep(-.02,.25,ry);ev=mix(ev,vec3(.55+.5*uLk),kc*.75);ev*=mix(.30,1.,uHari);
 c=c*(1.-F*.75)+ev*F*.95;
 vec2 lx=uL.xy/max(length(uL.xy),.001);vec2 aj=r.xy-uL.xy-gs;float jx=dot(aj,vec2(lx.y,-lx.x))/.78,jy=dot(aj,lx);
 float jd=exp(-pow(abs(jx),6.))*exp(-pow(abs((jy-.02)/.215),6.))*(.55+.45*smoothstep(-.25,.25,jy));c+=jd*.25*uLk*uLc;
 vec3 Lg=normalize(uL+vec3(gs*.5,0.)),H=normalize(Lg+V);float h=max(0.,dot(n,H)),rl=max(0.,dot(r,Lg));
 c+=(pow(h,60.)*.34+pow(h,14.)*.10)*laut*(1.-a)*uLk*uLc;c+=(pow(rl,2600.)*1.6+pow(rl,220.)*.50+pow(rl,26.)*.13)*uLc*uLk;
 vec2 sn=s/max(rr,.001),sg=normalize(lx+gs*.45);float ar=dot(sn,sg);
 float ka=smoothstep(.62,.985,rr)*smoothstep(1.,.93,rr)*pow(max(0.,-dot(sn,lx)),2.2);c+=ka*.66*uLk*mix(vec3(.35,.75,1.),uLc,.45)*mix(.45,1.,uHari);
 float jb=smoothstep(.70,.735,rr)*smoothstep(.915,.875,rr)*smoothstep(.62,.80,ar)*(.35+.65*smoothstep(.70,.90,rr));c+=jb*.34*uLk*mix(uLc,vec3(1.),.5);
 c=mix(c,mix(amb,vec3(1.),.72)*(.35+.65*uLk),smoothstep(.975,.997,rr)*(.35+.65*smoothstep(-.6,.5,sd))*.80*mix(.6,1.,uHari));
 c=mix(c,.62+.38*(1.-exp(-(c-.62)/.38)),step(.62,c));
 float px=1./(uC.z*uPix),al=1.-smoothstep(1.-1.2*px,1.+.6*px,rr);
 float s2=max(0.,rr-1.),lit=smoothstep(-.30,.65,sd);vec3 lr=mix(vec3(.34,.60,.98)*uLk,mix(uLc,vec3(1.),.4)*uLk,uHari);float la=lit*(1.-al)*mix(exp(-s2*42.)*.62,exp(-s2*70.)*.26,uHari);
 gl_FragColor=vec4(c*al+lr*la,al+la*mix(.25,.7,uHari))*uAda;}`;
  const VT = `attribute vec4 a;uniform mat3 uPutar;uniform vec4 uC;uniform vec2 uRes;uniform float uPix,uUk;uniform vec4 uSt,uBy;uniform float uBk;varying float k;
void main(){vec3 n=a.xyz*uPutar;vec2 q=vec2(uC.x+n.x*uC.z,uC.y-n.y*uC.z);float st=uSt.w*step(distance(a.xyz,uSt.xyz),.0015);k=smoothstep(.03,.30,n.z);{vec2 e=(q-uBy.xy)/uBy.zw;float d=dot(e,e);k*=1.-uBk*.9*exp(-d*d*.8)*(1.-step(.01,st));}gl_PointSize=k<.01?0.:uUk*uPix*(.72+a.w*.5+st*2.4);gl_Position=k<.01?vec4(9.,9.,9.,1.):vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.);}`;
  const FTi =
    "precision mediump float;varying float k;uniform float uAda,uLp;void main(){float d=length(gl_PointCoord-.5)*2.;float in1=1.-smoothstep(.20,.34,d),lu=exp(-d*d*4.2)*step(d,1.);vec3 c=vec3(1.,.97,.86)*in1+vec3(1.,.70,.22)*lu*.62*(1.-in1);float a=in1+lu*.55*(1.-in1);gl_FragColor=vec4(c*uLp,min(1.,a))*k*uAda;}";

  /* lights by year: x y z, lit, gone out, mark, seconds since it was lit, large (1) + pointed at (2) */
  const VM = `attribute vec4 a,b;uniform mat3 uPutar;uniform vec4 uC,uBy;uniform vec2 uRes;uniform float uPix,uUk,uBk;uniform vec3 uL;varying vec4 v;varying vec3 q;varying float s;
void main(){vec3 n=a.xyz*uPutar;vec2 p=vec2(uC.x+n.x*uC.z,uC.y-n.y*uC.z);float bs=mod(b.w,2.),st=step(1.5,b.w),ad=max(a.w,max(b.x,b.y));float k=smoothstep(.0,.24,n.z)*step(.004,ad);{vec2 e=(p-uBy.xy)/uBy.zw;k*=1.-uBk*.9*exp(-dot(e,e)*.8);}
 float br=1.-smoothstep(0.,2.4,b.z),gl=1.-smoothstep(-.15,.45,dot(n,uL));v=vec4(a.w,b.x,b.y,k);q=vec3(br,gl,st);s=uUk*(1.+.34*bs+.35*st)*(1.+.12*gl)*mix(.60,1.,smoothstep(.05,.62,n.z));float ps=s*(2.+3.2*step(.01,br)+.8*st);gl_PointSize=ps*uPix;s=ps/s;gl_Position=k<.004?vec4(9.,9.,9.,1.):vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}`;
  const FM = `precision highp float;varying vec4 v;varying vec3 q;varying float s;uniform float uAda,uLp;
void main(){float d=length(gl_PointCoord-.5)*s;float on=v.x*(1.+.5*q.x+.25*q.z),in1=1.-smoothstep(.15,.24,d),lu=exp(-d*d*(4.8-.9*q.y))*(1.-smoothstep(.72,1.,d));
 vec3 c=(vec3(1.,.985,.90)*in1+vec3(1.,.66,.16)*lu*(.80+.35*q.y)*(1.-in1))*min(on,1.25);float a=(in1+lu*.72*(1.-in1))*min(v.x,1.);
 float r=2.6-2.3*pow(q.x,1.6),ci=q.x*exp(-(d-r)*(d-r)*81.)*v.x*.9*step(.01,q.x);c+=vec3(1.,.86,.52)*ci;a+=ci*.7;
 float pd=v.y*(1.-smoothstep(.13,.24,d));c+=vec3(.86,.28,.12)*pd*(1.-a);a+=pd*(1.-a);float td=v.z*(1.-smoothstep(.10,.20,d));c+=vec3(1.,.95,.84)*td*(1.-a);a+=td*(1.-a);
 gl_FragColor=vec4(c*uLp,min(1.,a))*v.w*uAda;}`;

  const TEMPAT = () => W.TEMPAT || [];
  function pasang(el, op) {
    const B = Object.assign(
      {
        el,
        lon: 78,
        lat: 9,
        lonT: 0,
        latT: 0,
        x: 0,
        y: 0,
        r: 100,
        hari: 1,
        titik: 1,
        ukuran: 1,
        ada: 1,
        nama: 0,
        putarSendiri: 1.1,
        batasLat: 62,
        awanG: 0,
        siap: false,
        seret: false,
      },
      op,
    );
    B.lonT = B.lon;
    B.latT = B.lat;
    let P,
      Q,
      Qm,
      bufM,
      buf,
      nT = 0,
      siapkan = false,
      vx = 0,
      vy = 0;
    const muat = (K) => {
      siapkan = true;
      try {
        P = K.prog(VP, FP);
        Q = K.prog(VT, FTi);
      } catch (e) {
        console.warn("bumi", e.message);
        return;
      }
      const gl = K.gl;
      K.tekstur("bumi", 3, new Uint8Array([20, 60, 110, 255]), 1, 1);
      K.tekstur("bawan", 4, new Uint8Array(4), 1, 1);
      K.tekstur("bwil", 6, new Uint8Array(4), 1, 1);
      const isi = (src, n, unit, f) => {
        const im = new Image();
        im.onload = () => {
          K.tekstur(n, unit, im);
          f && f();
          W.Situs && W.Situs.minta();
        };
        im.src = src;
      };
      const besar = () => {
        let n = 0;
        const d = () => {
          if (++n === 2) {
            B.siap = true;
            el.classList.add("hidup");
            document.documentElement.classList.add("bumi-hidup");
          }
        };
        isi(GAMBAR.bumi, "bumi", 3, d);
        isi(GAMBAR.awanBumi, "bawan", 4, d);
      };
      besar();
      B.halus = () => {
        if (B._h) return;
        B._h = 1;
        isi(GAMBAR.bumiHalus, "bumi", 3);
      };
      buf = gl.createBuffer();
      K.tekstur("bmalam", 5, new Uint8Array([0, 0, 0, 255]), 1, 1);
      B.malam = () => {
        if (B._m) return;
        B._m = 1;
        isi(GAMBAR.bumiMalam, "bmalam", 5);
      };
      const t = [];
      for (const q of TEMPAT()) t.push(...vek(q.c[0], q.c[1]), q.b ? 1 : 0);
      nT = t.length / 4;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(t), gl.STATIC_DRAW);
    };
    B.gambar = (K, w, h, pix, o) => {
      if (!siapkan) muat(K);
      if (!P || !B.siap || B.ada <= 0 || B.y - B.r * 1.12 > h || B.y + B.r * 1.12 < 0) return;
      const gl = K.gl,
        m = arah(B.lon, B.lat),
        Z = W.Langit,
        C = o.cahaya || o.langit,
        a = B.cahaya || C.L,
        l = Math.hypot(...a),
        L = [a[0] / l, a[1] / l, a[2] / l],
        n3 = (c) => [c[0] / 255, c[1] / 255, c[2] / 255],
        sk = (v) => n3(Z.warna(o.langit, v)),
        gs = (W.Situs && W.Situs.geser) || [0, 0];
      if (C.kota > 0.01) B.malam();
      const M = B.masa,
        ms = M && M.siap && M.n ? M : null;
      if (ms && ms.unggah) {
        K.tekstur("bwil", 6, ms.kanvas);
        ms.unggah = false;
      }
      gl.useProgram(P.p);
      for (const [q, n] of [
        [3, "bumi"],
        [4, "bawan"],
        [5, "bmalam"],
        [6, "bwil"],
      ]) {
        gl.activeTexture(gl.TEXTURE0 + q);
        gl.bindTexture(gl.TEXTURE_2D, K.T[n]);
      }
      const u = P.u;
      gl.uniform1i(u.uB, 3);
      gl.uniform1i(u.uA, 4);
      gl.uniform1i(u.uM, 5);
      gl.uniform1i(u.uW, 6);
      gl.uniform1f(u.uWk, ms ? ms.wilayah * halus(0, 1, ms.hidup) : 0);
      gl.uniform4fv(u.uWb, ms ? ms.kotak : [0, 0, 1, 1]);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform4f(u.uC, B.x, B.y, B.r, 0);
      gl.uniformMatrix3fv(u.uPutar, false, m);
      gl.uniform3fv(u.uL, L);
      gl.uniform3fv(u.uLc, n3(C.lc));
      gl.uniform1f(u.uLk, C.lk);
      gl.uniform1f(u.uLa, C.la);
      gl.uniform1f(u.uKota, C.kota);
      gl.uniform1f(u.uBln, jepit((C.tinta ? 1 : 0) * (C.lk < 0.9 ? 1 : 0) * B.hari, 0, 1));
      gl.uniform3fv(u.uS1, sk(0.72));
      gl.uniform3fv(u.uS2, sk(0.05));
      gl.uniform3fv(u.uAir, n3(C.air));
      gl.uniform2f(u.uGs, gs[0], gs[1]);
      {
        const y = B.teduh;
        y
          ? (gl.uniform4f(u.uBy, y[0], y[1], y[2], y[3]), gl.uniform1f(u.uBk, y[4]))
          : (gl.uniform4f(u.uBy, 0, 0, 1, 1), gl.uniform1f(u.uBk, 0));
      }
      gl.uniform1f(u.uPix, pix);
      gl.uniform1f(u.uHari, B.hari);
      gl.uniform1f(u.uG, B.awanG);
      gl.uniform1f(u.uAda, B.ada);
      const q = B.r * 1.12;
      K.kotak(P, B.x - q, B.y - q, q * 2, q * 2);
      if (ms && ms.lampu > 0) {
        if (!Qm) {
          try {
            Qm = K.prog(VM, FM);
            Qm.b = gl.getAttribLocation(Qm.p, "b");
          } catch (e) {
            console.warn("masa", e.message);
            Qm = { rusak: 1 };
          }
          bufM = gl.createBuffer();
        }
        if (!Qm.rusak) {
          gl.useProgram(Qm.p);
          const v = Qm.u;
          gl.bindBuffer(gl.ARRAY_BUFFER, bufM);
          gl.bufferData(gl.ARRAY_BUFFER, ms.titik, gl.DYNAMIC_DRAW);
          gl.enableVertexAttribArray(0);
          gl.enableVertexAttribArray(Qm.b);
          gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
          gl.vertexAttribPointer(Qm.b, 4, gl.FLOAT, false, 32, 16);
          gl.uniformMatrix3fv(v.uPutar, false, m);
          gl.uniform4f(v.uC, B.x, B.y, B.r, 0);
          gl.uniform2f(v.uRes, w, h);
          gl.uniform1f(v.uPix, pix);
          gl.uniform1f(
            v.uUk,
            campur(6.4, 16, halus(20, 460, B.r) * 0.9 + 0.1 * halus(60, 130, B.r)) * B.ukuran,
          );
          gl.uniform1f(v.uAda, ms.lampu * halus(0, 1, ms.hidup) * B.ada);
          gl.uniform1f(v.uLp, 1);
          gl.uniform3fv(v.uL, L);
          {
            const y = B.teduh || [0, 0, 1, 1, 0];
            gl.uniform4f(v.uBy, y[0], y[1], y[2], y[3]);
            gl.uniform1f(v.uBk, y[4]);
          }
          gl.drawArrays(gl.POINTS, 0, ms.n);
          gl.disableVertexAttribArray(Qm.b);
        }
      }
      if (B.titik > 0 && nT) {
        gl.useProgram(Q.p);
        const v = Q.u;
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix3fv(v.uPutar, false, m);
        gl.uniform4f(v.uC, B.x, B.y, B.r, 0);
        gl.uniform2f(v.uRes, w, h);
        gl.uniform1f(v.uPix, pix);
        gl.uniform1f(v.uUk, campur(8, 14, halus(120, 620, B.r)) * B.ukuran);
        gl.uniform1f(v.uAda, B.titik * B.ada);
        gl.uniform1f(v.uLp, C.lampu || 1);
        const st = B.sorot;
        {
          const y = B.teduh || [0, 0, 1, 1, 0];
          gl.uniform4f(v.uBy, y[0], y[1], y[2], y[3]);
          gl.uniform1f(v.uBk, y[4]);
        }
        st
          ? gl.uniform4f(
              v.uSt,
              ...(st._e || (st._e = vek(st.c[0], st.c[1]))),
              B.sorotKuat == null ? 1 : B.sorotKuat,
            )
          : gl.uniform4f(v.uSt, 9, 9, 9, 0);
        gl.drawArrays(gl.POINTS, 0, nT);
      }
    };
    /* where a place is on the screen: [x, y, depth 0..1] */
    B.letak = (c) => {
      const m = arah(B.lon, B.lat),
        e = vek(c[0], c[1]);
      return [B.x + dot(e, m.slice(0, 3)) * B.r, B.y - dot(e, m.slice(3, 6)) * B.r, dot(e, m.slice(6))];
    };
    B.dekat = (x, y, jauh) => {
      let k = null,
        d = jauh * jauh;
      for (const t of TEMPAT()) {
        if (B.boleh && !B.boleh(t)) continue;
        const q = B.letak(t.c);
        if (q[2] < 0.12) continue;
        const e = (q[0] - x) ** 2 + (q[1] - y) ** 2;
        if (e < d) {
          d = e;
          k = t;
        }
      }
      return k;
    };
    B.ke = (lon, lat) => {
      let d = ((lon - B.lon + 540) % 360) - 180;
      B.tuju = [B.lon + d, lat];
      W.Situs && W.Situs.minta();
    };
    /* one step in time; true = still moving */
    B.langkah = (dt) => {
      let g = B.masa ? B.masa.langkah(dt, !B.diam) : false;
      if (B.tuju && !B.seret) {
        const k = 1 - Math.exp(-dt * 3.2),
          a = B.tuju[0] - B.lon,
          b = B.tuju[1] - B.lat;
        B.lon += a * k;
        B.lat += b * k;
        if (Math.abs(a) + Math.abs(b) < 0.05) B.tuju = null;
        g = true;
      } else if (!B.seret && (Math.abs(vx) > 0.4 || Math.abs(vy) > 0.4)) {
        B.lon -= vx * dt;
        B.lat = jepit(B.lat + vy * dt, -B.batasLat, B.batasLat);
        const k = Math.exp(-dt * 2.6);
        vx *= k;
        vy *= k;
        g = true;
      } else if (!B.seret && B.putarSendiri && !B.diam) {
        B.lon += B.putarSendiri * dt;
        B.awanG -= 0.0009 * dt * B.putarSendiri;
        g = true;
      }
      if (B.lon > 540) B.lon -= 360;
      if (B.lon < -540) B.lon += 360;
      return g || B.seret;
    };
    /* finger and mouse */
    if (B.bisaPutar !== false) {
      let id = null,
        x0,
        y0,
        xa,
        ya,
        ta,
        geser = 0;
      el.style.touchAction = B.sentuh || "pan-y";
      W.on(el, "dragstart", (e) => e.preventDefault());
      W.on(el, "pointerdown", (e) => {
        if (e.button) return;
        id = e.pointerId;
        x0 = xa = e.clientX;
        y0 = ya = e.clientY;
        ta = e.timeStamp;
        geser = 0;
        vx = vy = 0;
        B.tuju = null;
      });
      W.on(el, "pointermove", (e) => {
        if (id !== e.pointerId) {
          const t = B.hover && B.dekat(e.clientX - (B.ox || 0), e.clientY - (B.oy || 0), 20);
          if (B.hover) B.hover(t, e);
          return;
        }
        const dx = e.clientX - xa,
          dy = e.clientY - ya;
        geser = Math.max(geser, Math.hypot(e.clientX - x0, e.clientY - y0));
        if (geser < 5) return;
        if (!B.seret) {
          B.seret = true;
          el.setPointerCapture(id);
          el.classList.add("pegang");
          if (B.hover) B.hover(null, e);
        }
        const k = 57.3 / B.r,
          dt = Math.max(8, e.timeStamp - ta) / 1000;
        B.lon -= dx * k;
        B.lat = jepit(B.lat + dy * k, -B.batasLat, B.batasLat);
        vx = campur(vx, (dx * k) / dt, 0.4);
        vy = campur(vy, (dy * k) / dt, 0.4);
        xa = e.clientX;
        ya = e.clientY;
        ta = e.timeStamp;
        W.Situs.minta();
      });
      const lepas = (e) => {
        if (id !== e.pointerId) return;
        id = null;
        if (B.seret) {
          B.seret = false;
          el.classList.remove("pegang");
          if (e.timeStamp - ta > 90) vx = vy = 0;
          vx = jepit(vx, -160, 160);
          vy = jepit(vy, -90, 90);
          if (!B.bebas) vy *= 0.4;
          B.baru = performance.now();
          W.Situs.minta();
        }
      };
      W.on(el, "pointerup", lepas);
      W.on(el, "pointercancel", lepas);
      W.on(el, "pointerleave", (e) => B.hover && B.hover(null, e));
      W.on(
        el,
        "click",
        (e) => {
          if (geser >= 5) {
            e.preventDefault();
            e.stopPropagation();
            geser = 0;
            return;
          }
          const t = e.detail && B.dekat(e.clientX - (B.ox || 0), e.clientY - (B.oy || 0), 24);
          if (t && B.klik) B.klik(t, e);
        },
        true,
      );
      W.on(el, "keydown", (e) => {
        const k = { ArrowLeft: [-14, 0], ArrowRight: [14, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
        if (!k) return;
        e.preventDefault();
        const t = B.tuju || [B.lon, B.lat];
        B.tuju = [t[0] + k[0], jepit(t[1] + k[1], -B.batasLat, B.batasLat)];
        W.Situs.minta();
      });
    }
    /* names of places: the large ones first, never on top of each other */
    if (B.wadahNama) {
      const pakai = new Map();
      const ukur = document.createElement("canvas").getContext("2d");
      B.tataNama = () => {
        const mau = B.nama > 0.02 ? B.nama : 0,
          H = innerHeight,
          WW = innerWidth,
          kotak = [];
        const T = TEMPAT();
        if (!B._u) {
          B._u = T.slice().sort((a, b) => (b.b || 0) - (a.b || 0));
        }
        const tampil = new Set();
        if (mau)
          for (const t of B._u) {
            if (tampil.size >= (B.banyakNama || (WW > 760 ? 12 : 6))) break;
            const q = B.letak(t.c),
              lama = pakai.has(t.id) && pakai.get(t.id)._k;
            if (q[2] < (lama ? 0.34 : 0.42) || q[1] < (B.atasNama || 70) || q[1] > H - (B.bawahNama || 70))
              continue;
            if (!t._w) {
              ukur.font = `560 20px ${getComputedStyle(document.body).fontFamily}`;
              t._w = ukur.measureText(t.n).width + 14;
            }
            const kiri = q[0] + t._w + 14 > WW - 6,
              k = [kiri ? q[0] - t._w - 6 : q[0] + 6, q[1] - 15, t._w + 4, 30];
            if (B.larang && B.larang(k)) continue;
            if (
              kotak.some(
                (b) => k[0] < b[0] + b[2] && b[0] < k[0] + k[2] && k[1] < b[1] + b[3] && b[1] < k[1] + k[3],
              )
            )
              continue;
            kotak.push(k);
            tampil.add(t.id);
            let a = pakai.get(t.id);
            if (a && t._ganti) {
              a.textContent = t.n;
              t._ganti = 0;
            }
            if (!a) {
              a = document.createElement("a");
              a.href = "/atlas/#" + t.id;
              a.textContent = t.n;
              a.className = "tempat";
              B.wadahNama.append(a);
              pakai.set(t.id, a);
              t._ganti = 0;
            }
            a._k = 1;
            a.style.transform = `translate(${(k[0] + 4).toFixed(1)}px,${k[1].toFixed(1)}px)`;
            a.style.opacity = mau;
            a.style.visibility = "visible";
          }
        B._kotak = kotak;
        pakai.forEach((a, id) => {
          if (!tampil.has(id) && a._k !== 0) {
            a._k = 0;
            a.style.opacity = 0;
            a.style.visibility = "hidden";
          }
        });
      };
    }
    return B;
  }
  /* the Earth on a transparent canvas of its own that stands in the page, so the browser scrolls it together with
     its names (Situs.lapisBumi) */
  function kanvas(c) {
    const gl = W.gl(c, "webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return null;
    const K = W.Langit.kuas(gl);
    let w = 0,
      h = 0,
      pix = 1;
    return {
      K,
      gl,
      get pix() {
        return pix;
      },
      ukur(a, b, p) {
        w = a;
        h = b;
        pix = p;
        const x = Math.round(a * p),
          y = Math.round(b * p);
        if (c.width !== x || c.height !== y) {
          c.width = x;
          c.height = y;
        }
      },
      gambar(o, B) {
        gl.viewport(0, 0, c.width, c.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        B.gambar(K, w, h, pix, o);
      },
    };
  }
  Object.assign(W.Bumi, { pasang, kanvas });
}
