"use client";

import clsx from "clsx";
import { Play, RotateCcw, Square } from "lucide-react";
import { useTranslations } from "next-intl";
import { createContext, type ReactNode, useContext, useEffect, useEffectEvent, useId } from "react";

import { useClipPlayer } from "@/hooks/useClipPlayer";
import { useMediaPrefetch } from "@/hooks/useMediaPrefetch";
import { firstTouch } from "@/lib/card-sound";
import { type Clip, clipView } from "@/lib/clips";
import { pageMediaPlan } from "@/lib/media-prefetch";
import { isQuranCom } from "@/lib/wordvoice-core";

type Player = ReturnType<typeof useClipPlayer>;
const ClipPlayerContext = createContext<Player | null>(null);

/**
 * The page's one clip player (src/hooks/useClipPlayer.ts: one Audio element) for the example
 * buttons under it, and the fetch ahead of their files (`prefetch`, the page's own order). One per page: the concept page's card
 * (ConceptCard) and the Harakat page's signs (HarakatChart) each put one around their examples.
 * `card`: a page whose card plays by itself (Kosakata: src/lib/card-sound.ts).
 */
export function ClipPlayerProvider({ children, prefetch = [], card = false }: { children: ReactNode; prefetch?: readonly (string | null | undefined)[]; card?: boolean }) {
  const player = useClipPlayer({ card });
  // The page's example files, fetched at idle in the order the page shows them (at most
  // PAGE_PREFETCH_MAX_FILES; nothing with Save-Data): a press then plays at once.
  useMediaPrefetch({ page: pageMediaPlan(prefetch) });
  return <ClipPlayerContext.Provider value={player}>{children}</ClipPlayerContext.Provider>;
}

/** The page's player, for a caller that plays a word itself inside a click (a test, on a right answer). */
export const useClipPlayerContext = () => useContext(ClipPlayerContext);

/** The turning mark of a load (the lesson stage's and the ayah popup's): a dot with reduced motion. */
function LoadingMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={clsx("relative inline-block h-5 w-5 shrink-0", className)}>
      <span className="absolute inset-0 rounded-full border-[2.5px] border-current border-t-transparent motion-safe:animate-spin motion-reduce:hidden" />
      <span className="absolute inset-[0.3125rem] hidden rounded-full bg-current motion-reduce:block" />
    </span>
  );
}

/**
 * The voice next to an example (operator 2026-10-12: "e.g ismu (read by voice + show visual)
 * when combined with harf jar, it becomes ismi (read by voice + visual)… each explanation should
 * be followed by examples (visual + voice)"). The example itself (its Arabic, transliteration and
 * meaning) is drawn by the caller, unchanged; this adds one button: "▶ Dengarkan" plays the word's
 * recording (src/lib/wordvoice.ts: Quran.com's word-by-word recording of a word at its place in
 * the Qur'an, or the AI narrator's for a part of a word, a form or a run — operator 2026-10-15),
 * and its label and tooltip say which ("Rekaman Quran.com" / "suara AI"); while it plays the button
 * says "■ Hentikan"; after a failure "↺ Coba lagi", with a plain message beside it. "Memuat suara
 * kata…" (Quran.com) or "Memuat suara narator…" shows once a load lasts (the lesson's thresholds),
 * and what to do once it is slow. A page's example files are fetched ahead at idle
 * (src/lib/media-prefetch.ts), so in normal use nothing loads at the press.
 *
 * - A real <button>, 48px tall (btn-listen: play is forest, the module's three colours), with an
 *   aria-label naming the word and the source ("Dengarkan rekaman Quran.com: bismi"); `title`
 *   (the tooltip) names the source in full; `data-source` for the CI checks;
 *   the module's focus ring. The status line is a polite live region, always present (empty until
 *   there is something to say), so a screen reader hears the load and the failure.
 * - `loc`: the example's clip key (src/lib/clips.ts clipKey), `data-clip` for the CI checks. The
 *   player knows each button by its own id, not by the word: two buttons of one word (kasrah's
 *   and sukun's example are both بِسْمِ) are two buttons.
 * - `word`: what is HEARD, in Latin — the word, or for a tile played with the word before it the
 *   two as they sound ("tabārakasmu"). `noteId`: the id of the line that says what is heard when
 *   it is not what is written (ClipNote: the imam's stop at an ayah's end, a hamzat washal); the
 *   button is described by it, so a screen reader says it after the button's name.
 * - `compact`: the icon alone, still 48px and still named in full for a screen reader, for a list with
 *   one button per row, where the word "Dengarkan" a hundred times is noise. The load and a failure
 *   are said once, by the page's ClipPageStatus; the button shows only the turning mark.
 * - `playerKey`: the player's key for this button, for a caller that also plays it itself (a test, on a
 *   right answer), so the button shows that it is playing. By default the button's own id.
 * - `autoPlay`: the word plays by itself once the button is there (a Kosakata card that opens, owner
 *   2027-01-01), as if it had been pressed; where the browser wants a touch first, at the first touch.
 * - Without a ClipPlayerProvider above it, nothing is drawn.
 */
export function ClipButton({
  loc,
  clip,
  word,
  noteId,
  className,
  compact = false,
  playerKey,
  autoPlay = false,
}: {
  loc: string;
  clip: Clip;
  word: string;
  noteId?: string;
  className?: string;
  compact?: boolean;
  playerKey?: string;
  autoPlay?: boolean;
}) {
  const player = useContext(ClipPlayerContext);
  const t = useTranslations("Clip");
  const ta = useTranslations("Ayah");
  const tg = useTranslations("Guided");
  const ownId = useId();
  const id = playerKey ?? ownId;
  const statusId = `${ownId}-status`;
  const openWith = useEffectEvent((onBlocked: () => void) => player?.play(id, clip, onBlocked) ?? true);
  useEffect(() => {
    if (!autoPlay || document.hidden) return;
    let undo = () => {};
    const go = () => openWith(() => void (undo = firstTouch(go)));
    // In the click that opened the next card, while the browser still counts it as one. On a page just opened the
    // player above has no element yet (effects run from the inside out): right after.
    if (!go()) {
      const wait = setTimeout(go, 0);
      undo = () => clearTimeout(wait);
    }
    return () => undo();
  }, [autoPlay, clip.url, clip.start]);
  if (!player) return null;
  const view = clipView(player.state, id, player.notice);
  // Where the sound comes from, said on the button (operator 2026-10-15): Quran.com's recording of
  // a word at its place in the Qur'an, or the AI narrator's voice (a part of a word, a form, a run).
  const qc = isQuranCom(clip);
  const line =
    view.line === "failed"
      ? t("failed")
      : view.line === "slow"
        ? ta("loading_slow")
        : view.line === "loading"
          ? tg(qc ? "loading_word" : "loading_narration")
          : null;
  const [label, visible] =
    view.mode === "stop"
      ? [t(qc ? "stop_label_qc" : "stop_label", { word }), t("stop")]
      : view.mode === "retry"
        ? [t(qc ? "retry_label_qc" : "retry_label", { word }), ta("retry")]
        : [t(qc ? "play_label_qc" : "play_label", { word }), t("play")];
  const Icon = view.mode === "stop" ? Square : view.mode === "retry" ? RotateCcw : Play;
  const state = view.mode === "stop" ? "playing" : view.mode === "retry" ? "failed" : "idle";
  if (compact) {
    return (
      <button
        type="button"
        data-clip={loc}
        data-source={clip.source ?? "imam"}
        title={qc ? t("source_qc") : clip.source === "elevenlabs" ? t("source_ai") : undefined}
        data-state={state}
        aria-label={label}
        onClick={() => player.press(id, clip)}
        className={clsx("btn-listen px-0!", className)}
      >
        {view.line === "loading" || view.line === "slow" ? <LoadingMark /> : <Icon aria-hidden className="h-5 w-5 shrink-0" />}
      </button>
    );
  }
  return (
    <span className={clsx("inline-flex max-w-full flex-wrap items-center gap-y-1", className)}>
      <button
        type="button"
        data-clip={loc}
        data-source={clip.source ?? "imam"}
        title={qc ? t("source_qc") : clip.source === "elevenlabs" ? t("source_ai") : undefined}
        data-state={state}
        aria-label={label}
        aria-describedby={[noteId, line ? statusId : null].filter(Boolean).join(" ") || undefined}
        onClick={() => player.press(id, clip)}
        className="btn-listen"
      >
        <Icon aria-hidden className="h-5 w-5 shrink-0" />
        {visible}
      </button>
      <span id={statusId} role="status" aria-live="polite" data-clip-status="" className="min-w-0 text-base">
        {line ? (
          <span className={clsx("ml-3 flex items-start gap-2", view.line === "failed" ? "text-ink" : "text-ink-muted")}>
            {view.line !== "failed" && <LoadingMark className="mt-0.5 text-forest" />}
            <span className="min-w-0 text-pretty">{line}</span>
          </span>
        ) : null}
      </span>
    </span>
  );
}

/**
 * What the compact buttons do not say themselves: that the word is loading, what to do when that is
 * slow, and that it failed (the module's rule: never a silent wait). One line for the whole page, in
 * the same place wherever the row is, and a polite live region that is always present.
 */
export function ClipPageStatus() {
  const player = useContext(ClipPlayerContext);
  const t = useTranslations("Clip");
  const ta = useTranslations("Ayah");
  const tg = useTranslations("Guided");
  if (!player) return null;
  const { line } = clipView(player.state, player.state.key ?? "", player.notice);
  const text = line === "failed" ? t("failed") : line === "slow" ? ta("loading_slow") : line === "loading" ? tg("loading_word") : null;
  return (
    <div role="status" aria-live="polite" data-clip-status="" className="kabar-bawah pointer-events-none fixed inset-x-4 z-20 flex justify-center">
      {text ? (
        <p className="flex max-w-md items-start gap-2 rounded-2xl white-card px-4 py-3 text-base text-ink">
          {line !== "failed" && <LoadingMark className="mt-0.5 text-forest" />}
          <span className="min-w-0 text-pretty">{text}</span>
        </p>
      ) : null}
    </div>
  );
}
