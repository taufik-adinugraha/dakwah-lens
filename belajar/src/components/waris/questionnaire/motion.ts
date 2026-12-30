/**
 * The one door to the Web Animations API for the questionnaire (plan §9.3 "Reduced motion"): the
 * global prefers-reduced-motion CSS override does not reach animations started from JavaScript,
 * so every el.animate() goes through here. Under reduced motion nothing animates and the element
 * simply shows its final frame (its own styles). Call only from effects or event handlers.
 */
export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return true;
  }
}

/** A new family-tree node: fade in with an 8px rise over 250ms (ux.md §4.7), and a glow that dies out. */
export function growIn(el: Element): void {
  if (prefersReducedMotion() || typeof (el as HTMLElement).animate !== "function") return;
  (el as HTMLElement).animate(
    [
      { opacity: 0, transform: "translateY(8px)" },
      { opacity: 1, transform: "translateY(0)" },
    ],
    { duration: 250, easing: "ease-out" },
  );
  const rest = getComputedStyle(el).boxShadow;
  (el as HTMLElement).animate(
    [
      { boxShadow: "0 0 0 3px #ffd766, 0 0 26px 8px rgba(255, 215, 102, 0.8)" },
      { boxShadow: "0 0 0 3px #ffd766, 0 0 26px 8px rgba(255, 215, 102, 0.8)", offset: 0.35 },
      { boxShadow: rest === "none" ? "0 0 0 0 transparent, 0 0 0 0 transparent" : rest },
    ],
    { duration: 1600, easing: "ease-out" },
  );
}

/** Scroll behaviour for moving to the next question. */
export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? "auto" : "smooth";
}
