/**
 * How much of the top of the window the site's header covers, in px: its words stand there by themselves
 * (position: fixed) and leave while one scrolls down (html.turun, sky/engine/situs.js). What scrolls something
 * into view keeps it below this line.
 */
export function topEdge(doc: Document = document): number {
  return Math.max(0, doc.querySelector(".atas .nama")?.getBoundingClientRect().bottom ?? 0);
}
