/* Langit: the light of the hour, colour arithmetic, and the small WebGL helper that the other painters
 * share. The sky itself is painted by lapang.js. */
import { lightNow } from "../light";

export function langit(W) {
  const jepit = (x, a, b) => (x < a ? a : x > b ? b : x),
    halus = (a, b, x) => {
      x = jepit((x - a) / (b - a), 0, 1);
      return x * x * (3 - 2 * x);
    },
    campur = (a, b, u) => a + (b - a) * u;
  const cv = (a, b, u) => a.map((x, i) => campur(x, b[i], u));

  /* the heights (parts of the screen's height above the horizon) at which a sky has its six colours */
  const T = [0, 0.07, 0.2, 0.42, 0.7, 1.04];
  function warna(s, v) {
    let i = 1;
    while (i < 5 && T[i] < v) i++;
    return cv(s.w[i - 1], s.w[i], jepit((v - T[i - 1]) / (T[i] - T[i - 1]), 0, 1));
  }

  function kuas(gl) {
    const prog = (v, f) => {
      const p = gl.createProgram();
      for (const [t, s] of [
        [gl.VERTEX_SHADER, v],
        [gl.FRAGMENT_SHADER, f],
      ]) {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
        gl.attachShader(p, o);
      }
      gl.bindAttribLocation(p, 0, "a");
      gl.linkProgram(p);
      const u = {};
      for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const a = gl.getActiveUniform(p, i).name.replace("[0]", "");
        u[a] = gl.getUniformLocation(p, a);
      }
      return { p, u };
    };
    const T = {},
      tekstur = (n, unit, src, w, h, ulang) => {
        const t = T[n] || (T[n] = gl.createTexture());
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ulang ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        return t;
      };
    const segi = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, segi);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const kotak = (P, x, y, w, h) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, segi);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform4f(P.u.uK, x, y, w, h);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    return { gl, prog, tekstur, kotak, T };
  }
  W.Langit = { T, cahayaJam: () => lightNow(), warna, jepit, halus, campur, kuas };
}
