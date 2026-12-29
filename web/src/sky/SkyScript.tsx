"use client";

import { useEffect, useEffectEvent } from "react";

import { startSky } from "./engine/start";

/** A page's own script: gets the running sky (`W`, engine/sky.js) and may use everything on it. */
export type PageScript = (W: ReturnType<typeof import("./engine/sky").createSky>) => void;

/**
 * Makes the script component of a page:
 *
 *   "use client";
 *   export const AboutScript = skyScript(start);
 *
 * It draws nothing. Once the page is there it starts the sky, then the page's own script; when the page
 * goes away everything is stopped again. Exactly one of these stands in every page; a page without a
 * script of its own renders <SkyScript />. `data` is what the script needs from the server (`W.data`);
 * it is read once, at the start.
 */
export function skyScript(script?: PageScript) {
  return function SkyScript({ data = null }: { data?: unknown }) {
    const start = useEffectEvent(() => startSky(document.getElementById("panggung")!, data, script));
    useEffect(() => {
      let stop: (() => void) | undefined;
      // A moment later, so React's double run in development starts it only once.
      const timer = window.setTimeout(() => {
        stop = start();
      });
      return () => {
        window.clearTimeout(timer);
        stop?.();
      };
    }, []);
    return null;
  };
}

export const SkyScript = skyScript();
