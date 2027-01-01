import { silentUrl } from "./silence";

/**
 * The sound of a Kosakata card that opens (owner 2027-01-01: "for kosakata, make autoplay once the card is
 * opened"). Playing without a press of its own is the browser's to allow: Chrome allows it once the visitor has
 * clicked anything on the site; Safari on an iPhone only on an element that has played inside a tap. So the cards
 * share ONE element for the whole visit, and the tap that leads to a card wakes it (wakeCardAudio): a quarter of a
 * second of silence, inside the tap. Where a browser still says no (a card opened from an address, or from a page
 * outside this layout), the card waits for the first touch (firstTouch).
 */
let kept: HTMLAudioElement | null = null;
let awake = false;
export function cardAudio(): HTMLAudioElement {
  if (!kept) kept = new Audio();
  return kept;
}

/** An address that opens a card: one batch of the path, or one word of the list. Not a batch's test. */
export const opensCard = (pathname: string) => /\/kosakata\/(?:kata\/\d+|bertahap\/\d+\/\d+)\/?$/.test(pathname);

/** Inside the tap on a link to a card. Nothing when it has been woken, or plays (then it has been too). */
export function wakeCardAudio(): void {
  if (awake) return;
  const a = cardAudio();
  const url = a.paused ? silentUrl() : null;
  if (!url) return;
  a.src = url;
  void a.play().then(
    () => void (awake = true),
    () => undefined, // the card's own word took over, or the browser still says no: the card then waits for a touch
  );
}

/** What a tap on the page itself is not: it has its own work. */
const ACTS = "a, button, input, select, textarea, summary, label";

/** Calls `fn` inside the visitor's next touch, click or key. One on a button or a link ends the wait instead:
 *  that does its own work (the next card, the card's own button). Returns how to stop waiting. */
export function firstTouch(fn: () => void): () => void {
  const events = ["touchend", "click", "keydown"] as const;
  const stop = () => events.forEach((e) => document.removeEventListener(e, on, true));
  const on = (e: Event) => {
    stop();
    if (!(e.target instanceof Element && e.target.closest(ACTS))) fn();
  };
  events.forEach((e) => document.addEventListener(e, on, true));
  return stop;
}
