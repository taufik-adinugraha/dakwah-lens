import { createSky } from "./sky";
import { langit } from "./langit";
import { bumi_kecil } from "./bumi_kecil";
import { lapang } from "./lapang";
import { situs } from "./situs";
import { ruang } from "./ruang";
import { kaki_jalan } from "./kaki_jalan";
import { layar } from "./layar";

/**
 * Starts the sky of a page: the engine, then the page's own script, then the foot (last, because it
 * holds the sky at its horizon). Returns the function that stops all of it.
 *
 * @param {HTMLElement} stage
 * @param {unknown} data
 * @param {((W: ReturnType<typeof createSky>) => void) | undefined} page
 */
export function startSky(stage, data, page) {
  // On a very slow line the head script has given up by now and the page stands as one without scripts.
  document.documentElement.classList.add("hidup");
  const W = createSky(stage, data);
  for (const part of [langit, bumi_kecil, lapang, situs, ruang, layar, page, kaki_jalan]) {
    if (!part) continue;
    try {
      part(W);
    } catch (error) {
      // A fault in one part must not take the others down: the page can still be read and the sky stands.
      reportError(error);
    }
  }
  return W.stop;
}
