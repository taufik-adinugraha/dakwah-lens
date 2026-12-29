/**
 * One run of the sky on one page: the object every engine file and page script gets as `W`.
 *
 * The engine files put their own part on it (`W.Langit`, `W.Lapang`, `W.Situs`, …) and use its
 * `on`, `setTimeout`, `ResizeObserver` … instead of the browser's, so that `stop()` can undo all of it:
 * listeners, timers, frames, observers, canvases, and what was changed on <html>.
 *
 * @param {HTMLElement} stage the empty element of the layout where the engine puts its canvases
 * @param {unknown} data what the page hands to its script
 */
export function createSky(stage, data) {
  const html = document.documentElement;
  const ends = [];
  const before = { classes: html.className, style: html.getAttribute("style") };
  let alive = true;

  const W = {
    panggung: stage,
    data,
    get alive() {
      return alive;
    },
    /** addEventListener that is taken away when the page stops. */
    on(target, type, listener, options) {
      target.addEventListener(type, listener, options);
      ends.push(() => target.removeEventListener(type, listener, options));
    },
    /** Something of your own to undo when the page stops. */
    atEnd(undo) {
      ends.push(undo);
    },
    setTimeout: (run, ms) => window.setTimeout(() => alive && run(), ms),
    setInterval(run, ms) {
      const id = window.setInterval(run, ms);
      ends.push(() => clearInterval(id));
      return id;
    },
    requestAnimationFrame: (run) => window.requestAnimationFrame((t) => alive && run(t)),
    /** A WebGL context that is given back when the page stops: a browser only has a handful. */
    gl(canvas, kind, options) {
      const gl = canvas.getContext(kind, options);
      if (gl) ends.push(() => gl.getExtension("WEBGL_lose_context")?.loseContext());
      return gl;
    },
    stop() {
      if (!alive) return;
      alive = false;
      while (ends.length) ends.pop()();
      delete stage.sky;
      stage.replaceChildren();
      html.className = before.classes;
      if (before.style === null) html.removeAttribute("style");
      else html.setAttribute("style", before.style);
    },
  };
  for (const name of ["ResizeObserver", "IntersectionObserver", "MutationObserver"]) {
    const Observer = window[name];
    W[name] =
      Observer &&
      class extends Observer {
        constructor(...args) {
          super(...args);
          ends.push(() => this.disconnect());
        }
      };
  }
  // For the checks from outside (scripts/sky-preview/scroll.mjs): #panggung.sky
  stage.sky = W;
  return W;
}
