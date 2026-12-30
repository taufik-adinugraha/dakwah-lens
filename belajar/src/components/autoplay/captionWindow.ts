import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from "react";

import type { Activity } from "@/lib/autoplay";

import { captionText, type StageCaption } from "./caption";

/**
 * The caption as a window of a few whole lines that goes along with the voice, and the place of the ayah's
 * words above it (owner's list of 2026-12-28, item 18). A long line used to stand there whole, 14 lines on a phone:
 * the panel lay over the words it explains, and with the phone on its side no Arabic was left on the screen.
 *
 * How many lines there may be is the style's business (--caption-lines on the caption: 4, or 2 on a phone on
 * its side); this file measures the text as drawn, because a line with Arabic in it is taller than one without.
 */
export type Line = { top: number; bottom: number };

/** The lines of a text, from the boxes of its pieces (px from its top) and its height: each reaches to the
 *  middle of the gap to its neighbours, so that a window of whole lines cuts nothing. */
export function linesOf(pieces: readonly Line[], height: number): Line[] {
  const rows: Line[] = [];
  for (const p of [...pieces].sort((a, b) => a.top - b.top || a.bottom - b.bottom)) {
    const row = rows.at(-1);
    if (row && Math.min(row.bottom, p.bottom) - p.top > Math.min(row.bottom - row.top, p.bottom - p.top) / 2) row.bottom = Math.max(row.bottom, p.bottom);
    else rows.push({ ...p });
  }
  return rows.map((row, i) => ({
    top: i === 0 ? 0 : (rows[i - 1].bottom + row.top) / 2,
    bottom: i === rows.length - 1 ? Math.max(height, row.bottom) : (row.bottom + rows[i + 1].top) / 2,
  }));
}

/** The lines [from, to) on screen while line `now` is said: the line before it stays above it, and what
 *  comes next stands under it. In a window of two lines there is only room for what comes next. */
export function windowAt(count: number, now: number, max: number): { from: number; to: number } {
  const from = Math.max(0, Math.min(now - (max > 2 ? 1 : 0), count - max));
  return { from, to: Math.min(count, from + max) };
}

/** The words that must be in sight: the one the imam is reciting (null: none), else those the line is about. */
export const wordsInSight = (recited: number | null, marked: readonly number[]): readonly number[] => (recited === null ? marked : [recited]);

/** How far to move the page so that `box` stands inside `room`: as little as it takes, 0 when it is there already.
 *  Of a box too tall for the room the top is shown. */
export function revealBy(box: Line, room: Line): number {
  const down = Math.max(0, box.bottom - room.bottom);
  return box.top - down < room.top ? box.top - room.top : down;
}

/** How far to move the page so that the card does not lie over the ayah: the whole ayah stands in `room` when it
 *  fits there; of a longer one the `words` the line is about do. A card about no word (the lesson map's) stands
 *  under a longer ayah, whose beginning goes out at the top and whose end is in sight; without words and without a
 *  card nothing moves. */
export function clearAyah(ayah: Line, words: Line | null, room: Line, card: boolean): number {
  if (!words && !card) return 0;
  if (ayah.bottom - ayah.top <= room.bottom - room.top) return revealBy(ayah, room);
  return revealBy(words ?? { top: ayah.bottom, bottom: ayah.bottom }, room);
}

/** How far to move the page for an exercise: the first of `boxes` that fits in `room` (the prompt with the question
 *  and its answers, the question with its answers, the answers) stands in it whole; when none fits, the last from its top. */
export function clearExercise(boxes: readonly Line[], room: Line): number {
  const box = boxes.find((b) => b.bottom - b.top <= room.bottom - room.top) ?? boxes.at(-1);
  return box ? revealBy(box, room) : 0;
}

const heightOf = (lines: readonly Line[], { from, to }: { from: number; to: number }) => (to > from ? lines[to - 1].bottom - lines[from].top : 0);

/**
 * Keeps the line being said in the caption's window. `ref`: the caption, whose one child holds the text. A karaoke
 * caption follows the word being said; a text nobody says (a recording that failed, the English captions) goes by at its
 * reading time. A learner may scroll it by hand; the next line brings it back. `on`: false while no lesson
 * plays.
 */
export function useCaptionWindow(ref: RefObject<HTMLElement | null>, caption: StageCaption, activity: Activity | null, on: boolean) {
  const lines = useRef<Line[]>([]);
  const max = useRef(4);
  /** The caption's least height: the window is never lower (a taller box would show a slice of the line before). */
  const least = useRef(0);
  const shown = useRef(-1);
  const text = captionText(caption);
  const at = caption.kind === "karaoke" ? (caption.now >= 0 ? caption.now : Math.max(0, caption.said - 1)) : null;

  const show = useCallback(
    (now: number, jump: boolean) => {
      const el = ref.current;
      if (!el || (!jump && now === shown.current)) return;
      shown.current = now;
      const all = lines.current;
      if (all.length <= max.current) {
        el.style.height = el.style.paddingBottom = el.style.clipPath = "";
        return;
      }
      // One height for the whole text, its tallest window's: the panel's edge stays still from line to line.
      const height = Math.max(least.current, ...all.map((_, i) => heightOf(all, windowAt(all.length, i, max.current))));
      const here = windowAt(all.length, now, max.current);
      el.style.height = `${height}px`;
      el.style.paddingBottom = `${height - heightOf(all, windowAt(all.length, all.length - 1, max.current))}px`;
      el.style.clipPath = `inset(0 -4px ${height - heightOf(all, here)}px -4px)`; // no slice of the next line
      el.scrollTo({ top: all[here.from].top, behavior: jump ? "instant" : "auto" });
    },
    [ref],
  );

  /** The line of the karaoke word on screen (the first line, before any word). */
  const lineSaid = useCallback(() => {
    const body = ref.current?.firstElementChild;
    const word = at === null ? null : body?.querySelectorAll("[data-karaoke]")[at]?.getClientRects()[0];
    if (!body || !word) return 0;
    const y = (word.top + word.bottom) / 2 - body.getBoundingClientRect().top;
    return Math.max(0, lines.current.findIndex((l) => y < l.bottom));
  }, [ref, at]);
  const latest = useRef(lineSaid);

  useLayoutEffect(() => {
    latest.current = lineSaid;
    if (on) show(lineSaid(), false);
  }, [on, show, lineSaid]);

  // Measured before it is painted, and again whenever it is laid out anew: another text size, a phone turned.
  useLayoutEffect(() => {
    const el = ref.current;
    const body = el?.firstElementChild;
    if (!el || !body || !on) return;
    const measure = () => {
      const box = body.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(body);
      const pieces = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0).map((r) => ({ top: r.top - box.top, bottom: r.bottom - box.top }));
      lines.current = linesOf(pieces, box.height);
      const style = getComputedStyle(el);
      max.current = Number(style.getPropertyValue("--caption-lines")) || 4;
      least.current = parseFloat(style.minHeight) || 0;
      show(latest.current(), true);
    };
    measure();
    const seen = new ResizeObserver(measure);
    seen.observe(body);
    return () => {
      seen.disconnect();
      el.style.height = el.style.paddingBottom = el.style.clipPath = "";
    };
  }, [ref, on, text, show]);

  // How long the text stays: its reading time, or the recording's under it.
  const ms = activity === null || activity.kind === "wait" ? 0 : activity.kind === "recite" ? activity.minMs : activity.ms;
  const token = activity?.token;
  useEffect(() => {
    if (!on || at !== null || ms <= 0) return;
    const count = lines.current.length;
    if (count <= max.current) return;
    const turns = Array.from({ length: count - 1 }, (_, i) => window.setTimeout(() => show(i + 1, false), (ms * (i + 1)) / count));
    return () => turns.forEach((t) => window.clearTimeout(t));
  }, [on, at, ms, token, text, show]);
}
