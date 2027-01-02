"use client";

import { useEffect, useRef } from "react";

/** How long a letter, a deleted letter, a whole example and the gap before the next one stand (the same rhythm as the main site and the atlas). */
const LETTER = 85;
const DELETED = 32;
const WHOLE = 2100;
const GAP = 350;

/**
 * The list's search field. While it is empty it types its own examples as the placeholder, letter by letter, as
 * every search field of the site does (owner, 28 Dec 2026 and 2 Jan 2027; web/src/sky/engine/ketik.js). It stops
 * and shows the plain line as soon as one goes into it, so that nobody thinks the phone is typing, and it never
 * starts with "reduce motion", out of sight or in a hidden tab. Without script the plain line stays.
 */
export function KosakataSearchInput({ query, placeholder, examples }: { query: string; placeholder: string; examples: readonly string[] }) {
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const input = field.current;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    if (!input || examples.length < 2) return;
    let timer = 0;
    let at = 0;
    let letters = 0;
    let writing = true;
    let seen = false;
    const rests = () => calm.matches || !seen || document.hidden || document.activeElement === input || !!input.value;
    const step = () => {
      if (rests()) {
        input.placeholder = placeholder;
        letters = 0;
        writing = true;
        return;
      }
      letters += writing ? 1 : -1;
      const word = Array.from(examples[at]);
      input.placeholder = word.slice(0, letters).join("");
      let wait = writing ? LETTER : DELETED;
      if (writing && letters >= word.length) {
        writing = false;
        wait = WHOLE;
      } else if (!writing && letters <= 0) {
        writing = true;
        at = (at + 1) % examples.length;
        wait = GAP;
      }
      timer = window.setTimeout(step, wait);
    };
    const start = (wait: number) => () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(step, wait);
    };
    const now = start(0);
    const soon = start(1600);
    const view = new IntersectionObserver((entries) => {
      seen = entries[entries.length - 1].isIntersecting;
      soon();
    });
    view.observe(input);
    input.addEventListener("focus", now);
    input.addEventListener("input", now);
    input.addEventListener("blur", soon);
    document.addEventListener("visibilitychange", soon);
    return () => {
      window.clearTimeout(timer);
      view.disconnect();
      input.removeEventListener("focus", now);
      input.removeEventListener("input", now);
      input.removeEventListener("blur", soon);
      document.removeEventListener("visibilitychange", soon);
    };
  }, [examples, placeholder]);

  return (
    <input
      ref={field}
      id="kosakata-q"
      name="q"
      type="search"
      defaultValue={query}
      maxLength={60}
      placeholder={placeholder}
      className="min-h-14 min-w-0 flex-[1_1_14rem] rounded-xl white-card px-4 text-base text-ink"
    />
  );
}
