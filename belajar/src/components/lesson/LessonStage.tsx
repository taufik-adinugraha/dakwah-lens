"use client";

import clsx from "clsx";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SkipForward,
  X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { captionCue, kindSaid } from "@/components/autoplay/caption";
import { CaptionView } from "@/components/autoplay/CaptionView";
import { clearAyah, clearExercise, type Line, useCaptionWindow, wordsInSight } from "@/components/autoplay/captionWindow";
import { EXERCISE_TITLE_KEY, GuidedExercise, type StageExerciseData } from "@/components/autoplay/GuidedExercise";
import { type Offscreen, Spotlight } from "@/components/autoplay/Spotlight";
import { SurahEndCard } from "@/components/autoplay/SurahEndCard";
import { continueToAyah, type LessonMedia, PLAY_WORD_EVENT, useAutoplay } from "@/components/autoplay/useAutoplay";
import { type SurahRef, useUpNext } from "@/components/autoplay/useUpNext";
import { guideSelector } from "@/components/exercises/guide";
import { MixedText } from "@/components/library/MixedText";
import { TextSizeOptions } from "@/components/TextSizeSwitch";
import type { ComposeFile } from "@/content/compose-schema";
import type { RecitationSource } from "@/hooks/useSegmentPlayer";
import { Link } from "@/i18n/navigation";
import { MAP_GROUPS, reminderAyat, type AutoplaySequence, type LessonMapInput, type ReminderText, type StageExample } from "@/lib/autoplay";
import type { CurriculumLead } from "@/lib/autoplay/curriculum";
import { glossSlot } from "@/lib/emphasis";
import { PACES } from "@/lib/lessonSteps";
import { ayahHref } from "@/lib/routes";
import { topEdge } from "@/lib/topEdge";

import { MushafLine, type PlayerWord } from "./AyahPlayer";
import { ExampleCard, type ExampleCardState } from "./ExampleCard";
import { LessonMapCard, type LessonMapCardGroup } from "./LessonMapCard";
import { ReminderCard } from "./ReminderCard";
import { StructureItemCard } from "./StructureItemCard";
import { TermContrastCard } from "./TermContrastCard";
import { type StageCompose, WordComposition } from "./WordComposition";

/**
 * "▶ Dengar" for a word card (WordCard's optional `listen` slot). It asks
 * the lesson stage to play the word — the narrator's recording of it, an AI
 * voice (operator 2026-10-14), never the imam's recitation cut at the word —
 * on the lesson's own player; a running lesson pauses first.
 */
export function WordListenButton({ index, label, detail }: { index: number; label: string; detail: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent<number>(PLAY_WORD_EVENT, { detail: index }))}
      className="btn-listen"
    >
      <Play aria-hidden className="h-5 w-5" />
      {label}
      <span className="sr-only"> {detail}</span>
    </button>
  );
}

/** Moves keyboard focus to a control when it appears in place of the one
 *  just pressed (stable function: React calls it on mount only). Never
 *  scrolls: the page does not move under the learner. */
const focusOnMount = (el: HTMLElement | null) => {
  el?.focus({ preventScroll: true });
};

/** Moves focus into the stage's new exercise (its heading, never
 *  scrolling) — only when focus was in the lesson area or nowhere, never
 *  away from the settings the learner is using. Stable: React calls it on
 *  mount (the heading is keyed per exercise). */
const focusIntoExercise = (el: HTMLElement | null) => {
  if (!el) return;
  const a = document.activeElement;
  const stage = el.closest('[data-autoplay="stage"]');
  const inLesson = !!a && !!stage?.contains(a) && !a.closest('[data-autoplay="settings"]');
  if (!a || a === document.body || inLesson) el.focus({ preventScroll: true });
};

/** The spotlight label of a control in the controls bar ("Klik di sini"
 *  + an arrow), drawn above it; the ring is on the button itself. `end`:
 *  anchored at the button's right edge (a button on the right of the bar),
 *  so it never runs past the screen; it wraps rather than overflow. */
function BarSpotLabel({ label, align = "center" }: { label: string; align?: "center" | "end" }) {
  return (
    <span
      aria-hidden
      className={clsx(
        "pointer-events-none absolute bottom-full z-10 mb-3 inline-flex w-max max-w-[min(20rem,calc(100vw-2rem))] items-center gap-1.5 rounded-2xl border-2 border-white bg-forest px-3 py-1 text-base font-semibold text-paper shadow-md",
        align === "end" ? "right-0" : "left-1/2 -translate-x-1/2",
      )}
    >
      <ArrowDown aria-hidden className="h-5 w-5 shrink-0" strokeWidth={2.5} />
      <span className="min-w-0 text-balance">{label}</span>
    </span>
  );
}

/** Ring of a spotlit control in the controls bar (thick, with a white gap;
 *  never colour alone — the label above names it). */
const BAR_RING = "ring-4 ring-forest ring-offset-4 ring-offset-white";
/** The pause / continue button's icon: whole or not drawn, never squeezed (the button's comment). */
const MIDDLE_ICON = "hidden h-5 w-5 shrink-0 @[8.5rem]:block";
/** ‹ Sebelumnya and Berikutnya › in one row at every text size: their arrows only where both halves have 9.5rem. */
const MOVE = "text-[0.82rem]! px-1! @[19.5rem]:text-base! max-sm:@[19.5rem]:px-3!";
const MOVE_ICON = "hidden h-5 w-5 shrink-0 @[19.5rem]:block";

/** The loading mark (operator 2026-10-11, narration rule 19): a turning ring, or with reduced
 *  motion a still dot (senior-ux §3.8). Never the only cue: the words beside it say what loads. */
function LoadingMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={clsx("relative inline-block h-5 w-5 shrink-0", className)}>
      <span className="absolute inset-0 rounded-full border-[2.5px] border-current border-t-transparent motion-safe:animate-spin motion-reduce:hidden" />
      <span className="absolute inset-[0.3125rem] hidden rounded-full bg-current motion-reduce:block" />
    </span>
  );
}

/**
 * The lesson stage, now an AUTOPLAY player (operator, 2026-10-10): one click
 * on "Mulai" and the whole ayah plays from start to finish — narration
 * (caption-only until the narration audio is rendered), the imam's
 * recitation with the mushaf word lit as he recites it, every word
 * explained, the new concepts, then each exercise inside the stage with
 * voice + spotlight guidance, the recap, and on to the next ayah by itself.
 * Engine: src/lib/autoplay (pure state machine); runner: useAutoplay.
 *
 * Layout — ONE focused stage (operator, 2026-10-10: "too crowded … focus on
 * the main feature"), senior-friendly, nothing scrolls by itself:
 * - Before "Mulai": the ayah with its words numbered (1 rightmost, as "kata
 *   pertama"), the translation, ONE primary "▶ Mulai pelajaran" (56px) and
 *   one short line under it. A remembered place makes "Lanjutkan dari
 *   langkah N" the primary button, with "Mulai dari awal" beside it.
 * - While it plays: the mushaf line (highlights + number badges) and the
 *   word card (in a slot that keeps its height, empty between words; one
 *   compact row on phones), then the bottom panel — no other buttons, and
 *   no translation (it is shown before "Mulai"). The step's content swaps
 *   in place (the prompt + the exercise while practising), so the page
 *   never moves under the learner. If the "Mulai" click leaves the card
 *   under the panel (a phone), that click brings the stage up once; and
 *   the card's slot sticks just above the panel, so where the screen is
 *   too short for the words, the card and the panel, the card covers the
 *   end of the mushaf line rather than the panel covering the card.
 * - The words a line is about are always in sight (owner 2026-12-28): the caption is a
 *   window of four lines that goes along with the voice (two with the phone on its
 *   side; captionWindow.ts), and where a marked word would still stand under the card or the
 *   panel, the page moves just as far as that word needs, and only while the ayah is on the
 *   screen. In an exercise the same holds for the question's answers and, once it is settled,
 *   its explanation (visitors' list of 2026-12-30). The lesson makes no other move on its own.
 * - The bottom panel is sticky at the bottom of the viewport while the
 *   stage is on screen (a familiar media player with subtitles): the
 *   karaoke caption (an exercise's prompt stays above the exercise
 *   instead), then ‹ Sebelumnya · Jeda / Lanjutkan · "↺ Ulangi langkah
 *   ini" (the current step again, from its start, also while paused) ·
 *   Berikutnya › (which becomes "Lewati latihan" during an exercise), at
 *   48–56px whatever the text size.
 * - Never a silent wait (operator 2026-10-11: "sometimes it takes time for
 *   autoplay to run … there is no info to user, user is confused what
 *   happen and dont know what to do"; narration rule 19). The "Mulai" click
 *   answers at once — its button says "Menyiapkan pelajaran…" with a
 *   turning mark (busy, further clicks ignored) until the first line is
 *   heard or shown, and only then does the playing stage replace it. While
 *   the lesson plays, a narration file or the imam's recitation that takes
 *   longer than 0.6 s to start (or stalls) is named in the bottom panel,
 *   above the caption ("Memuat suara narator…" / "Memuat bacaan imam…"),
 *   and from 8 s with what to do ("… tunggu sebentar, atau klik ↺
 *   Ulangi"); it goes as soon as the sound plays.
 * - A spotlit control that is out of view is never scrolled to
 *   automatically: the bar offers "Lihat bagian yang ditandai", which
 *   scrolls only on the learner's click.
 * - Every secondary control (pace Biasa / Pelan / Tunggu saya, the imam's
 *   speed, text size) sits behind ONE labelled "⚙ Pengaturan" button at the
 *   top of the stage: an inline panel, closed by "Tutup pengaturan", Escape
 *   or the button again. No reciter to choose: one imam everywhere, Mishary
 *   Alafasy (operator 2026-10-13, plan L21: "better to use alafasy for all?
 *   no need to give option to user to change"); his credit line is on the
 *   Kredit page.
 *
 * The narrator never voices Qur'anic words (plan §6.1 A1): the caption
 * shows what is spoken — word by word as a karaoke caption once the
 * narration has word timings — with grammar terms as "na’t (نَعْت)" and a
 * letter as in the ayah (بِ). While the lesson runs, the mushaf line numbers
 * its words (1 rightmost, as "kata pertama") and highlights what the line on
 * screen is about: the whole ayah, the word explained, a concept's words,
 * the imam's current word as he recites the ayah. A large word card (Arabic ·
 * transliteration · "yang artinya …") sits above the caption while a word is
 * explained or recited; in its place, the harakat primer and a word's
 * COMPOSITION animation (operator 2026-10-10, narration rule 14: [بِ] +
 * [ٱسْمُ] → kasrah → joined → [بِسْمِ]) play frame by frame with their lines
 * (WordComposition; same slot, as tall as the word's tallest frame, so nothing
 * jumps between frames and nothing is clipped). A screen reader hears the line
 * without its Arabic
 * from a polite live region — never over the imam. The rest of the page
 * (word cards, Latihan, Pelajari lebih dalam) waits, collapsed, under the
 * stage in "Materi lengkap ayat ini".
 *
 * EXAMPLES (operator 2026-10-12: "in principel, each explanation should be
 * followed by examples (visual + voice)", "not only for harakah, but also for
 * all rules"; plan L20; src/lib/autoplay/examples.ts): after each "Konsep
 * baru" line the concept's example in this ayah is shown in the word card's
 * slot (ExampleCard: "Contoh", the word big, its transliteration and meaning)
 * and it is HEARD, the mushaf line lighting it; in a word's composition, when
 * the bentuk dasar is ringed, that base form is heard (its tile filled
 * meanwhile) — "ismu (read by voice + show visual) … becomes ismi (read by
 * voice + visual)": the joined word is the lesson's own, heard with its
 * meaning and not again at the end, except an ayah's last word, after the line
 * that says the recitation stops on it (operator 2026-10-13, plan L24). EVERY
 * WORD HEARD ON ITS OWN — these, a word's opening step, Dengar dan klik's
 * word, a word the learner clicks — is the narrator Kang Nandar's recording of
 * it, an AI voice (operator 2026-10-14; content/wordvoice.json), never a cut of
 * the imam's recitation; the imam recites whole ayat. The beat's caption, in
 * the bottom panel, says what is shown ("Contoh: ismu."); the narrator says no
 * line for it. A recording that takes long shows "Memuat suara narator…"; one
 * that does not come is given up after a few seconds — the
 * example stays a moment with "Suara contoh ini belum bisa diputar." and the
 * lesson goes on by itself (never a dead stop).
 *
 * THE LESSON MAP (operator 2026-10-13: "at the beginning of the ayat, better to
 * inform what concept we will learn in this ayat … in the end recap what we've
 * learnt"; "if some concept already done in previous ayat, we say we repeat
 * what we've learnt before"; plan L23 — and, with the basic curriculum, "but
 * separate new vs already knows concept, this is what new, this is what we've
 * learnt so far"; plan L26; src/lib/autoplay/lessonMap.ts): in a surah that has
 * one, ONE GROUP AT A TIME, each where it is of use (owner 2026-12-30: the
 * meaning first, new things after the words, nothing about later lessons) —
 * "map:learnt" (everything learnt so far, what comes up again here marked)
 * after the words' meanings, before the warm-up; "map:new" (what is new) after
 * the words in their parts, before it is taught — and the step before the
 * recap ("learned") what it taught, with the running total. While one of them is on, its card sits in
 * the word card's slot (LessonMapCard) and shows that step's group alone: new
 * and already-learnt are never on screen together. The narrator names a few of
 * a long group, the card lists every one. No word of the mushaf line is marked
 * meanwhile.
 */
export function LessonStage({
  seq,
  title,
  ayah,
  surahName,
  following,
  words,
  source,
  translation,
  exercise,
  compose = null,
  examples = {},
  marks = null,
  lessonMap = null,
  leads = {},
  reminders = {},
  media,
}: {
  seq: AutoplaySequence;
  /** Page title, also the lock-screen title (Media Session). */
  title: string;
  ayah: number;
  surahName: string;
  /** The surahs after this one, in mushaf order, on a surah's last ayah only (else empty): the
   *  end card offers the first published one (useUpNext.ts). */
  following: SurahRef[];
  words: PlayerWord[];
  /** The ayah's recording and its word timings: the one imam's (plan L21). */
  source: RecitationSource;
  /** The ayah's translation with footnotes and source, rendered by the page. */
  translation: ReactNode;
  /** What the exercises need inside the stage. */
  exercise: StageExerciseData;
  /** This ayah's word compositions and harakat primer (content bytes), if any. */
  compose?: StageCompose | null;
  /** What each example beat of this lesson shows (content bytes), by beat id. */
  examples?: Readonly<Record<string, StageExample>>;
  /** The marks an example can name with its sound (content/compose `marks`), if the surah has them. */
  marks?: ComposeFile["marks"] | null;
  /** This ayah's lesson map (content/map: what is learnt so far, what is new), if the surah has one. */
  lessonMap?: LessonMapInput | null;
  /** Lesson zero's slides, by step id ("concept:<id>:lead"): the cards each shows (content/curriculum.json). */
  leads?: Readonly<Record<string, CurriculumLead>>;
  /** The earlier ayat this lesson's lines show on a reminder card, by ayah (content bytes and
   *  translation; src/lib/autoplay/reminder.ts reminderTexts). */
  reminders?: Readonly<Record<number, ReminderText>>;
  /** The recordings fetched ahead: this lesson's and the next ayah's (src/lib/media-prefetch.ts). */
  media?: LessonMedia;
}) {
  const t = useTranslations("Guided");
  const tp = useTranslations("Player");
  const tx = useTranslations("Exercise");
  /** The word card's "yang artinya “…”", its gloss emphasised (glossSlot). */
  const cardMeaning = (gloss: string) => glossSlot((g) => t("card_meaning", { gloss: g }), gloss);
  const uid = useId();
  const ap = useAutoplay(seq, source, title, media);
  const { state, view, actions, player: p } = ap;
  const upNext = useUpNext(following);
  // "Mulai" clicked and its first line not heard yet: the stage before "Mulai" stays, its button
  // saying "Menyiapkan pelajaran…" (useAutoplay `preparing`); then the playing stage shows.
  const preparing = ap.preparing;
  /** Which start button was clicked (the one that says "Menyiapkan pelajaran…"). */
  const [pressed, setPressed] = useState<"start" | "resume" | null>(null);

  const [offscreen, setOffscreen] = useState<Offscreen>(null);
  const [barHeight, setBarHeight] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const settingsButtonRef = useRef<HTMLButtonElement>(null);
  const areaRef = useRef<HTMLElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const wordsRef = useRef<HTMLDivElement>(null);
  const cardSlotRef = useRef<HTMLDivElement>(null);
  /** The previous step was an exercise (to catch focus it leaves behind). */
  const wasExerciseRef = useRef(false);
  /** The tallest the lesson has been at this width and text size, and that width and size (below). */
  const keptRef = useRef({ at: "", height: 0 });
  /** The learner just clicked "Mulai" / "Lanjutkan dari langkah N". */
  const startClickRef = useRef(false);

  const started = state.started && !preparing;
  const finished = state.phase === "finished";
  const live = started && !finished;
  const showBar = live;

  // The sticky bar's height: the spotlight's "out of view" line, and the
  // card slot's sticky offset (--panel-h, set on the stage before the frame
  // is painted, so the card never sits under a panel that just grew).
  useEffect(() => {
    const el = barRef.current;
    const stage = stageRef.current;
    if (!showBar || !el) return;
    const ro = new ResizeObserver(() => {
      const h = el.getBoundingClientRect().height;
      stage?.style.setProperty("--panel-h", `${h}px`);
      setBarHeight(h);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [showBar]);

  const step = view.step;
  const spec = live ? step.exercise : undefined;
  const exerciseKey = spec?.key;
  // What the line on screen is about (caption.ts stageMarks): the words the
  // numbered mushaf line marks, and the word of the large word card.
  const focusWord = ap.marks.focus === null ? undefined : words.find((w) => w.index === ap.marks.focus);
  const marked = ap.marks.marked;
  // The animation in the card's slot: the primer, or the word's composition.
  const anim = ap.frame && compose ? (ap.frame.step === "primer" ? compose.primer : ap.frame.word ? compose.words[ap.frame.word] : null) : null;
  // The example beat on screen (caption.ts stageExample): what it is doing, and its drawing.
  const beat = live ? ap.example : null;
  const beatState: ExampleCardState | null = beat ? (beat.failed ? "failed" : beat.reciting ? "reciting" : "shown") : null;
  const beatDrawing = beat ? examples[beat.beat.id] : undefined;
  // The lesson map's card (plan L23, L26), in the word card's slot: the one group of the step that
  // is on — "map:learnt" / "map:new", or the closing.
  const mapGroup: LessonMapCardGroup | null =
    live && lessonMap ? (step.kind === "learned" ? "learned" : step.kind === "map" ? (MAP_GROUPS.find((g) => step.id === `map:${g}`) ?? null) : null) : null;
  // One item of the sentence structure (operator 2026-10-13): the words it is about, in the word
  // card's slot, while the mushaf line marks them (the item's line lights them).
  const itemWords = live && step.kind === "structure" && step.item ? words.filter((w) => step.item?.words.includes(w.index)) : null;
  // A slide of lesson zero (operator 2026-10-15: kalimah is one word, the Indonesian kalimat is kalam): its cards.
  const lead = live ? (leads[step.id] ?? null) : null;
  const showMushaf = !started || (live && !spec);
  // A settled question's "Lanjut" is the bar's forward control, so the page's spotlight has nothing
  // to do for it: it is marked on the bar, as "Lewati latihan" is.
  const spotGuides = spec ? state.guides.filter((g) => g.target.startsWith("exercise:") && !g.target.endsWith(":next")) : [];
  const skipGuide = view.showSkip && !view.questionNext ? state.guides.find((g) => g.target === "skip") : undefined;
  const nextGuide = view.questionNext ? state.guides.find((g) => g.target.endsWith(":next")) : undefined;
  const forwardGuide = skipGuide ?? nextGuide;
  const lanjutGuide = view.showLanjut ? state.guides.find((g) => g.target === "lanjut") : undefined;
  const exerciseSteps = seq.steps.filter((s) => s.kind === "exercise");
  const exerciseN = exerciseSteps.findIndex((s) => s.id === step.id) + 1;
  const pace = started ? state.pace : ap.pace;
  // A step with frames (lesson zero's harakat, a word's composition) fills its part of the line frame by frame, so
  // that every "Berikutnya" is seen on it (visitors' list of 2026-12-30, A20).
  const partDone = ap.frame && step.frames ? Math.min(1, ap.frame.frame / step.frames) : 1;
  const pct = Math.round(((view.index + partDone) / view.total) * 100);
  const settingsId = `${uid}-settings`;
  // The step and the narration line on screen, named on the stage and the
  // caption (data-step, data-line): the CI checks reach a step by what it
  // is, never by counting clicks (the primer and compose steps moved them).
  const cueOnScreen = live ? captionCue(seq, state) : null;
  const lineOnScreen = cueOnScreen?.line ?? null;
  // The REMINDER CARD (operator 2026-10-18: "better to remind user what that previous ayat looks
  // like"): while a line says this ayah continues an earlier one, or cites a word of it, that ayah
  // (src/lib/autoplay/reminder.ts). Never during an exercise: the stage is the exercise there.
  const reminderCards = live && !spec && step.kind !== "exercise" ? reminderAyat(cueOnScreen?.reminder, reminders) : [];

  // The middle control: the one thing to do next in this state. Render
  // reads only this plain mode; the handler is chosen at click time.
  const middle = state.phase === "ready" ? "lanjut" : state.phase === "paused" ? "resume" : "pause";
  const middleLabel = { lanjut: t("next_wait"), resume: t("resume"), pause: t("pause") }[middle];
  const onMiddle = () => {
    if (middle === "lanjut") actions.lanjut();
    else if (middle === "resume") actions.resume();
    else actions.pause();
  };

  const guided = exerciseKey
    ? {
        // A right answer and "Tunjukkan jawaban" are voiced with that question's explanation; a
        // wrong pick is not (operator 2026-10-10).
        onAnswer: (correct: boolean, question?: number) => actions.answered(exerciseKey, correct, question),
        onReveal: (question?: number) => actions.revealed(exerciseKey, question),
        onDone: () => actions.exerciseDone(exerciseKey),
        onGuide: (target: string, info?: { word?: number }) => actions.exerciseGuide(target, info?.word),
        // The lesson moves a settled question on, and recites Dengar dan
        // klik's word itself: the learner only answers.
        advance: state.exercise?.advance ?? 0,
        heard: state.exercise?.heard ?? null,
      }
    : null;

  // An exercise just ended and took the focus with it (its last control
  // unmounted): put focus on the caption, so keyboard and screen-reader
  // users keep their place. Never scrolls.
  const isExerciseStep = !!spec;
  useEffect(() => {
    const was = wasExerciseRef.current;
    wasExerciseRef.current = isExerciseStep;
    if (!was || isExerciseStep) return;
    const a = document.activeElement;
    if (a && a !== document.body) return;
    captionRef.current?.focus({ preventScroll: true });
  }, [step.id, isExerciseStep]);

  /** "Mulai pelajaran" / "Lanjutkan dari langkah N" (the learner's click);
   *  ignored while the lesson is being prepared (a double click). */
  const begin = (which: "start" | "resume", from?: number) => {
    if (preparing) return;
    setPressed(which);
    startClickRef.current = true;
    actions.start(from);
  };
  /** The clicked start button's content while the lesson is prepared. */
  const preparingLabel = (
    <>
      <LoadingMark />
      <span>{t("preparing")}</span>
    </>
  );

  // The ayah clear of the card and the panel; of one that is taller than the room the words this line is about,
  // and while the imam recites, the word he is at (captionWindow.ts, clearAyah). After the card and the panel have
  // glided to their places (200 ms), and not when the learner has scrolled the ayah away; an exercise that
  // scrolled there itself gives it back.
  const recited = live && !spec ? p.activeWord : null;
  const wordsKey = live ? wordsInSight(recited, marked).join(",") : "";
  const afterExercise = useRef(false);
  useEffect(() => {
    if (isExerciseStep) afterExercise.current = true;
    if (!live || isExerciseStep) return;
    const timer = window.setTimeout(() => {
      const line = wordsRef.current?.getBoundingClientRect();
      const bar = barRef.current;
      if (!line || !bar) return;
      const slot = cardSlotRef.current;
      const card = !!slot?.firstElementChild;
      // Where the card's slot rests on the panel, not where it is now: with the page still down at the answers of the
      // exercise before, the card stands in the text, above the screen, and comes back with the words.
      const room = {
        top: topEdge() + 8,
        bottom: bar.getBoundingClientRect().top - (card ? slot.offsetHeight + 8 : 0) - 8,
      };
      const away = line.bottom <= room.top || line.top >= window.innerHeight;
      if (away && !afterExercise.current) return;
      afterExercise.current = false;
      const boxes = wordsKey.split(",").flatMap((n) => {
        const r = n ? wordsRef.current?.querySelector(`[data-word="${n}"]`)?.getBoundingClientRect() : null;
        return r ? [r] : [];
      });
      const about = boxes.length ? { top: Math.min(...boxes.map((r) => r.top)), bottom: Math.max(...boxes.map((r) => r.bottom)) } : null;
      const by = clearAyah(line, about, room, card);
      if (Math.abs(by) < 2) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollBy({ top: by, behavior: reduce ? "auto" : "smooth" });
    }, recited === null ? 400 : 0);
    return () => window.clearTimeout(timer);
  }, [live, step.id, wordsKey, recited, isExerciseStep, lineOnScreen, barHeight]);

  // An exercise's question and its answers clear of the panel (visitors' list of 2026-12-30, A2, A4), with the
  // prompt above them where there is room; once the question is settled, its explanation too. As little as it takes,
  // whenever the exercise is laid out anew (a question, a verdict, another text size), and not while the learner
  // reads something else: the settings, or the material under the lesson.
  const settled = view.questionNext;
  useEffect(() => {
    const area = areaRef.current;
    const exercise = area?.querySelector('[data-autoplay="exercise"]');
    if (!isExerciseStep || settingsOpen || !area || !exercise) return;
    let timer = 0;
    const seen = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const bar = barRef.current?.getBoundingClientRect();
        const stage = area.getBoundingClientRect();
        if (!bar || stage.bottom <= 0 || stage.top >= window.innerHeight) return;
        const boxes = (what: string) => [...exercise.querySelectorAll(what)].map((el) => el.getBoundingClientRect()).filter((r) => r.height > 0);
        // "Tunjukkan jawaban" lies on the panel, over the answers.
        const reveal = boxes('[data-guide$=":reveal"]').map((r) => r.top - 12);
        const room: Line = {
          top: topEdge() + 8,
          bottom: Math.min(bar.top, ...reveal) - 8,
        };
        const answers = boxes('[data-guide^="exercise:"]:not([data-guide$=":reveal"])');
        const verdict = settled ? boxes('[role="status"]') : [];
        const last = verdict.length ? verdict : answers;
        if (!last.length) return;
        const bottom = Math.max(...last.map((r) => r.bottom));
        const tops = [captionRef.current, exercise, ...(verdict.length ? [exercise.querySelector('[data-guide$=":options"]')] : [])].flatMap((el) => (el ? [el.getBoundingClientRect().top] : []));
        const by = clearExercise([...tops, Math.min(...last.map((r) => r.top))].map((top) => ({ top, bottom })), room);
        if (Math.abs(by) < 2) return;
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollBy({ top: by, behavior: reduce ? "auto" : "smooth" });
      }, 60);
    });
    seen.observe(exercise);
    return () => {
      seen.disconnect();
      window.clearTimeout(timer);
    };
  }, [isExerciseStep, step.id, ap.replays, settled, settingsOpen, barHeight]);

  // Right after that click (and only then: when its first line is heard or
  // shown, the playing stage appears), bring the stage up when the
  // learner could not see all of it, the words and the word card above the bottom
  // panel: on a phone the "Mulai" button sits low on the stage, and the
  // panel (caption + controls) would cover the card. Measured where the card's slot sits in the flow,
  // under the words: its sticky offset (below) would always place it above
  // the panel, hiding the words instead.
  useEffect(() => {
    if (!started || !startClickRef.current) return;
    startClickRef.current = false;
    const stage = stageRef.current;
    const words = wordsRef.current;
    const slot = cardSlotRef.current;
    const bar = barRef.current;
    if (!stage || !bar) return;
    // (lesson zero has no ayah: only its stage has to be in view)
    const slotBottom = words && slot ? words.getBoundingClientRect().bottom + parseFloat(getComputedStyle(slot).marginTop) + slot.offsetHeight : 0;
    const covered = slotBottom > bar.getBoundingClientRect().top + 1;
    const at = stage.getBoundingClientRect();
    if (at.top >= 0 && at.bottom <= window.innerHeight + 1 && !covered) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stage.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }, [started]);

  /** "Tutup pengaturan" / Escape: close the panel, focus back on its button. */
  const closeSettings = () => {
    setSettingsOpen(false);
    settingsButtonRef.current?.focus({ preventScroll: true });
  };

  /** "Lihat bagian yang ditandai": the only scroll, and only on a click. */
  const showTarget = () => {
    const g = spotGuides[0];
    const el = g ? areaRef.current?.querySelector(guideSelector(g.target)) : null;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
  };

  // The caption shows what is spoken: karaoke words following the narrator
  // once the narration has word timings, else the line's text. A screen
  // reader is told the line without its Arabic instead, in its own live
  // region: nothing while the imam recites or the narration speaks, nor
  // "Benar." (the exercise's status box says that). In the bottom panel it
  // keeps three lines' height, so the panel's edge does not jump per line, and
  // a longer line goes by in a window of whole lines (useCaptionWindow). Above an
  // exercise the window is two lines (with Arabic in both, 2.4em each) and its height never changes: the answers
  // stand under it, and the explanation after an answer must not push them away.
  const caption = (
    <p
      ref={captionRef}
      tabIndex={-1}
      data-autoplay="caption"
      data-line={lineOnScreen ?? undefined}
      className={clsx(
        "mx-auto max-w-prose overflow-y-auto px-0.5 text-pretty text-xl text-ink [scrollbar-width:none] motion-safe:scroll-smooth",
        spec
          ? "mt-2 h-[4.9em] min-h-[4.9em] [--caption-lines:2]"
          : "min-h-[4.2em] [--caption-lines:4] low:min-h-[3em] low:[--caption-lines:2]",
      )}
    >
      <span className="block">
        <CaptionView caption={ap.caption} />
      </span>
    </p>
  );
  useCaptionWindow(captionRef, ap.caption, state.activity, live);

  // The buttons stay where they are from step to step (visitors' list of 2026-12-30, A3). The panel rests on the
  // bottom of the screen, or on the end of a stage that ends above it, and that end used to come and go with the
  // length of every line. So while the lesson plays the stage is as tall as the screen under the header, or more, and never
  // gets shorter than it has been; where it must grow with its end on the screen, the page goes along and the
  // buttons stay under the finger. After every render, before it is painted: the caption has its height by then.
  useLayoutEffect(() => {
    const [stage, area, bar] = [stageRef.current, areaRef.current, barRef.current];
    if (!stage || !area) return;
    area.style.minHeight = "";
    if (!live || !bar) return void (keptRef.current = { at: "", height: 0 });
    const kept = keptRef.current;
    const at = `${stage.offsetWidth}/${getComputedStyle(document.documentElement).fontSize}`;
    const before = kept.at === at ? kept.height : 0;
    const height = Math.max(before, area.offsetHeight + bar.offsetHeight);
    keptRef.current = { at, height };
    area.style.minHeight = `${height - bar.offsetHeight}px`;
    const grew = before ? height - before : 0;
    if (grew > 0 && !isExerciseStep && stage.getBoundingClientRect().bottom - grew < window.innerHeight) window.scrollBy({ top: grew, behavior: "instant" });
  });

  // A step without a card (the imam's recitation, a word of welcome) has the words in the middle of the paper, near
  // to what is said, instead of an empty field under them; they glide there and back.
  const wordsTop = useRef<number | null>(null);
  useLayoutEffect(() => {
    const line = wordsRef.current;
    const before = wordsTop.current;
    const top = live && line ? line.offsetTop : null;
    wordsTop.current = top;
    if (!line || top === null || before === null || Math.abs(before - top) < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    line.animate([{ translate: `0 ${before - top}px` }, { translate: "0 0" }], { duration: 260, easing: "ease-out" });
  });

  // Notices: in the bottom panel while it shows (where the learner's eyes
  // and the controls that answer them are), else under the stage.
  const notice = clsx(
    "mx-auto max-w-prose rounded-xl bg-notice-bg px-4 py-3 text-base text-ink",
    showBar ? "mb-3" : "mt-4",
  );
  const notices = (
    <>
      {ap.blocked && (
        <p role="status" className={notice}>
          {t("blocked")}
        </p>
      )}
      {view.error === "recite" && (
        <p role="status" className={notice}>
          {t("recite_failed")}
        </p>
      )}
      {/* A word's own step whose recording (the narrator's) did not come. */}
      {view.error === "word" && (
        <p role="status" className={notice}>
          {t("word_failed")}
        </p>
      )}
      {/* An example whose recording did not come: said, and the lesson goes on by itself. */}
      {beatState === "failed" && (
        <p role="status" data-autoplay="example-failed" className={notice}>
          {t("example_failed")}
        </p>
      )}
      {/* A word the learner clicked to hear could not be played (only theirs:
          the lesson's own sound failing says so above, and a step change or
          replay hands the voice back to the lesson). */}
      {ap.learnerFailed && ap.learnerWord && view.error === null && (
        <p role="status" className={notice}>
          {tp("failed")}
        </p>
      )}
    </>
  );

  // The sound is loading (useAutoplay `loadingNotice`: only after 0.6 s, so a fast load never
  // flickers a line; from 8 s with what to do). In the bottom panel, above the caption. The live
  // region is always there (an empty box, no height), so a screen reader hears the line as it
  // appears; the line itself takes room only while shown — it opens and fades in over 200ms
  // (globals.css; at once with reduced motion) and leaves the moment the sound plays. The panel is
  // pinned to the bottom of the screen, so it grows upwards: the caption and the controls stay
  // where they are, and the word card's slot (sticky above the panel, --panel-h) glides up with it.
  // The large word card (Arabic · transliteration · "yang artinya …") of the word the line is about.
  const wordCard = focusWord ? (
    <div
      data-guide="word-card"
      data-autoplay="word-card"
      className="mx-auto flex max-w-xl flex-wrap-reverse items-center gap-x-4 gap-y-1 rounded-2xl bg-forest-tint px-4 py-2 sm:flex-col sm:flex-nowrap sm:py-3 sm:text-center low:flex-row low:py-0 low:text-start"
    >
      <div className="flex-[1_1_min-content] sm:contents low:block">
        <p className="text-base font-semibold text-forest sm:order-1">{t("word_n", { n: focusWord.index })}</p>
        {/* MixedText: "al-ḥamdu", "orang-orang" are never cut at the hyphen while
            they fit the column (line breaks, operator 2026-10-10). */}
        <p className="text-lg text-ink-muted sm:order-3">
          <MixedText text={focusWord.translit} />
        </p>
        {/* The meaning bold in forest, "yang artinya" plain ink (operator 2026-10-11:
            "use bold text or different color to highlight the meanings"; 7.3:1 on
            forest-tint). The slot is found in the message, so it holds in English too. */}
        <p className="text-xl text-pretty text-ink sm:order-4">
          <MixedText {...cardMeaning(focusWord.gloss)} />
        </p>
      </div>
      {/* "Kata ke-N" above it and its transliteration under it (from sm; on a phone when it
          takes a row of its own): room for its marks (ar-clear, operator 2026-10-17). */}
      <p lang="ar" dir="rtl" className="quran ar-clear ml-auto text-ar-lg text-ink sm:order-2 sm:ml-0 sm:text-ar-xl low:ml-auto low:text-ar-lg">
        {focusWord.ar}
      </p>
    </div>
  ) : null;

  const ln = ap.loadingNotice;
  const loadingStatus = (
    <div role="status" aria-live="polite">
      {ln && (
        <div data-autoplay="loading" data-kind={ln.kind} data-slow={ln.slow ? "true" : undefined} className="grid grid-rows-[1fr]">
          <p
            className={clsx(
              "mx-auto flex min-h-0 w-full max-w-prose items-start gap-2.5 overflow-hidden pb-3 text-base",
              ln.slow ? "text-ink" : "text-ink-muted",
            )}
          >
            <LoadingMark className="mt-0.5 text-forest" />
            <span className="min-w-0 text-pretty">
              {ln.slow ? t("loading_slow") : ln.kind === "narration" ? t("loading_narration") : ln.kind === "word" ? t("loading_word") : t("loading_recitation")}
            </span>
          </p>
        </div>
      )}
    </div>
  );

  return (
    // overflow-x-clip: a backstop so nothing drawn over the stage (a
    // spotlight label at the largest text size) can make the page scroll
    // sideways; `clip` keeps the controls bar sticky.
    <div
      ref={stageRef}
      data-autoplay="stage"
      data-step={live ? step.id : undefined}
      // The example beat on screen, what is heard for it and what it is doing (the CI
      // checks of plan L20 find a beat by these, never by timing).
      data-example={beat?.beat.id}
      data-example-state={beatState ?? undefined}
      data-example-clip={beat?.beat.key}
      // What the page fetches ahead for this lesson (src/lib/media-prefetch.ts), for the CI check
      // that every file of it is asked for before "Mulai" (screenshots.mjs warmupChecks).
      data-media-plan={media?.ayah.join(" ") || undefined}
      className={clsx("stage-card overflow-x-clip", live && "flex min-h-[calc(100svh-var(--tepi))] flex-col max-sm:rounded-b-none sm:min-h-[min(46rem,100svh-var(--tepi))]")}
    >
      <h2 id={`${uid}-guided`} className="sr-only">
        {t("title")}
      </h2>

      {/* Head: where the lesson is, and the ONE door to every secondary
          control. Outside the spotlight's area, so it is never dimmed. */}
      {/* Escape closes the settings from anywhere in the head, the toggle
          included (focus stays on it when the panel opens). */}
      <div
        className="px-4 pt-4 sm:px-7 sm:pt-5"
        onKeyDown={(e) => {
          if (e.key !== "Escape" || !settingsOpen) return;
          e.stopPropagation();
          closeSettings();
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {live && (
            <p data-autoplay="step" className="text-sm text-ink-muted tabular-nums">{t("step", { n: view.index + 1, total: view.total })}</p>
          )}
          <button
            ref={settingsButtonRef}
            type="button"
            data-autoplay="settings-toggle"
            aria-expanded={settingsOpen}
            aria-controls={settingsId}
            onClick={() => setSettingsOpen((o) => !o)}
            className="btn-nav -mr-3 ml-auto"
          >
            <Settings aria-hidden className="h-5 w-5" />
            {t("settings_button")}
          </button>
        </div>
        {live && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-deep" aria-hidden>
            <div className="h-full bg-forest motion-safe:transition-[width]" style={{ width: `${pct}%` }} />
          </div>
        )}

        {/* Settings: pace, the imam's speed, text size — labelled, behind the
            one button. Always in the page (hidden when closed), so the button's
            aria-controls names a real element. */}
        <div
          id={settingsId}
          data-autoplay="settings"
          role="region"
          aria-label={t("settings")}
          hidden={!settingsOpen}
          className="mt-2 border-y border-hairline pt-5 pb-7"
        >
          <p className="flex items-center gap-2 text-lg font-semibold text-ink">
            <Settings aria-hidden className="h-5 w-5 shrink-0 text-forest" />
            {t("settings")}
          </p>

          <fieldset className="mt-4">
            <legend className="text-base font-semibold text-ink">{t("pace_heading")}</legend>
            {/* A drawn radio with a tick and the word "Dipilih", never colour
                alone (same pattern as TextSizeOptions). */}
            <div className="@container mt-2">
              <div className="grid gap-3 @xl:grid-cols-3">
                {PACES.map((v) => {
                  const on = pace === v;
                  return (
                    <label
                      key={v}
                      className={clsx(
                        "flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl px-4 py-2",
                        on ? "border-2 border-forest bg-forest-tint" : "tile border-[1.5px] hover:border-forest",
                      )}
                    >
                      <input
                        type="radio"
                        name={`${uid}-pace`}
                        value={v}
                        checked={on}
                        onChange={() => actions.setPace(v)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden
                        className={clsx(
                          "grid h-6 w-6 shrink-0 place-items-center rounded-full border-2",
                          on ? "border-forest bg-forest text-paper" : "border-border-ui bg-white",
                        )}
                      >
                        {on ? <Check className="h-4 w-4" strokeWidth={3} /> : null}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-base font-semibold text-ink">{t(`pace_${v}`)}</span>
                        {on ? (
                          <span aria-hidden className="text-sm font-medium text-forest">
                            {t("selected")}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
            <p className="mt-2 max-w-prose text-sm text-ink-muted">{t(`pace_hint_${pace}`)}</p>
          </fieldset>

          {/* The imam's recitation: its speed. One imam, so no reciter to choose (plan L21). */}
          <div role="group" aria-labelledby={`${uid}-imam`} className="mt-6">
            <p id={`${uid}-imam`} className="text-base font-semibold text-ink">
              {tp("heading")}
            </p>
            <button
              type="button"
              onClick={() => ap.setImamRate(ap.imamRate === 1 ? 0.75 : 1)}
              className="btn-secondary mt-2"
            >
              <Gauge aria-hidden className="h-5 w-5" />
              {tp("speed", { speed: ap.imamRate === 1 ? tp("speed_normal") : tp("speed_slow") })}
            </button>
          </div>

          <div className="mt-6">
            <TextSizeOptions />
          </div>

          <button type="button" onClick={closeSettings} className="btn-secondary mt-6">
            <X aria-hidden className="h-5 w-5" />
            {t("settings_close")}
          </button>
        </div>
      </div>

      <section ref={areaRef} aria-labelledby={`${uid}-guided`} className={clsx("relative isolate grow px-4 pt-3 pb-6 sm:px-7", live && !spec && "flex flex-col")}>
        {/* No mushaf line in lesson zero: it has no ayah (zero.ts), so no word to show or click. */}
        {showMushaf && words.length > 0 && (
          <div ref={wordsRef} className="mt-2 has-[+_:empty]:my-auto">
            <MushafLine
              ayah={ayah}
              words={words}
              activeWord={ap.learnerActive ?? p.activeWord}
              marked={marked}
              numbered
              canPlay={ap.canPlayWord}
              // A word clicked: its recording by the narrator (operator 2026-10-14), never the
              // imam's recitation cut at the word.
              onTap={(i) => actions.playWord(i)}
            />
          </div>
        )}

        {/* Its place then belongs to the lesson's name while there is no card to show. */}
        {live && words.length === 0 && (
          <p aria-hidden className="my-auto hidden px-4 text-center font-display text-3xl text-balance text-ink has-[+_:empty]:block">
            {title}
          </p>
        )}

        {/* Before "Mulai": the translation. While the lesson plays: the
            WORD CARD while a word is explained or recited — its Arabic
            (content bytes, never retyped), transliteration and "yang artinya
            …" — and otherwise nothing, in a slot that keeps the card's
            height, so nothing below jumps from step to step (the playing
            stage is the words, the card, then the caption and the controls
            in the bottom panel). Phones: one compact row, the Arabic on the
            right of its number, transliteration and meaning, so the words,
            the card and the panel fit one screen — while the longest of
            those words fits beside the Arabic; when it does not (large text
            sizes), the Arabic takes a row of its own above them instead of
            the words running into it (flex-wrap on their min-content; line
            breaks, 2026-10-10). From sm: stacked, centred.
            The slot is sticky just above the bottom panel (--panel-h): when
            the words, the card and the panel do not fit one screen — a long
            line makes the panel taller, a composition is taller than the
            card, a larger text size, the learner scrolled — the card (or the
            animation) rides up over the end of the mushaf line instead of
            sliding under the panel (CI 2026-10-11: word card 445–591 under
            the panel 436–844 on a 390×844 phone). It never moves while
            everything fits; when the panel's height changes with the line, it
            glides to its new place (motion-safe). Clicks pass through its
            empty part to the words. */}
        {!started ? (
          <div className="mx-auto mt-5 max-w-prose text-center text-balance">{translation}</div>
        ) : live && !spec ? (
          <div
            ref={cardSlotRef}
            className="pointer-events-none sticky bottom-[calc(var(--panel-h,0px)+0.5rem)] z-10 mt-4 min-h-36 empty:mt-0! empty:min-h-0! *:pointer-events-auto motion-safe:transition-[bottom] motion-safe:duration-200 sm:min-h-56 low:mt-2 low:min-h-24"
          >
            {reminderCards.length ? (
              // A word's own line that cites the earlier word keeps the word card above the reminder
              // (a word line without a composition); a composition or a structure item gives the
              // slot to the reminder for that line, and comes back with the next.
              focusWord && !anim && step.kind === "explain" ? (
                <div className="space-y-2">
                  {wordCard}
                  <ReminderCard cards={reminderCards} />
                </div>
              ) : (
                <ReminderCard cards={reminderCards} />
              )
            ) : anim && ap.frame && compose ? (
              <WordComposition
                unit={anim}
                kind={ap.frame.step}
                frame={ap.frame.frame}
                recited={ap.frame.recited}
                marks={compose.marks}
                word={ap.frame.word}
                stepKey={step.id}
                example={beat && beatState && beat.beat.of === "base" ? { id: beat.beat.id, key: beat.beat.key, state: beatState } : null}
              />
            ) : beat && beatState && beatDrawing && beat.beat.of === "concept" ? (
              <ExampleCard id={beat.beat.id} example={beatDrawing} state={beatState} marks={marks} />
            ) : lead ? (
              <TermContrastCard id={step.id} lead={lead} />
            ) : mapGroup && lessonMap ? (
              <LessonMapCard map={lessonMap} group={mapGroup} />
            ) : itemWords && step.item ? (
              <StructureItemCard n={step.item.n} total={step.item.of} words={itemWords} />
            ) : focusWord ? (
              wordCard
            ) : null}
          </div>
        ) : null}

        {!started ? (
          <div className="mt-7 flex flex-col items-center text-center">
            {/* A remembered place makes "Lanjutkan dari langkah N" the big
                button: a habitual click on the primary one keeps the place. */}
            <div className="flex w-full flex-wrap justify-center gap-3">
              {/* After the click, the clicked one says "Menyiapkan pelajaran…" (aria-busy) and
                  both ignore clicks (aria-disabled, so focus stays on the button) until the
                  playing stage shows (operator 2026-10-11). */}
              {ap.savedIdx !== null && (
                <button
                  type="button"
                  data-autoplay="resume"
                  onClick={() => begin("resume", ap.savedIdx ?? 0)}
                  aria-busy={preparing && pressed === "resume" ? true : undefined}
                  aria-disabled={preparing ? true : undefined}
                  className="btn-primary w-full sm:w-auto sm:min-w-64"
                >
                  {preparing && pressed === "resume" ? (
                    preparingLabel
                  ) : (
                    <>
                      <Play aria-hidden className="h-5 w-5" />
                      <span>{t("resume_from", { n: ap.savedIdx + 1 })}</span>
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                data-autoplay="start"
                onClick={() => begin("start")}
                aria-busy={preparing && pressed === "start" ? true : undefined}
                aria-disabled={preparing ? true : undefined}
                className={clsx(ap.savedIdx === null ? "btn-primary" : "btn-secondary", "w-full sm:w-auto sm:min-w-64")}
              >
                {preparing && pressed === "start" ? (
                  preparingLabel
                ) : ap.savedIdx === null ? (
                  <>
                    <Play aria-hidden className="h-5 w-5" />
                    <span>{t("start")}</span>
                  </>
                ) : (
                  <>
                    <RotateCcw aria-hidden className="h-5 w-5" />
                    <span>{t("start_over")}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        ) : finished ? (
          state.intent?.kind === "surah_end" ? (
            <SurahEndCard
              surahName={surahName}
              nextSurah={upNext.next}
              comingSoon={upNext.soon?.name ?? null}
              onRepeat={() => continueToAyah(ap.router, seq.slug, 1)}
              onNextSurah={() => upNext.next && continueToAyah(ap.router, upNext.next.slug, 1)}
            />
          ) : state.intent?.kind === "ayah" ? (
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-3" role="status">
              <p className="text-xl text-ink">{t("going_next", { n: state.intent.ayah })}</p>
              <Link href={ayahHref(state.intent.slug, state.intent.ayah)} className="btn-secondary">
                {t("open_next", { n: state.intent.ayah })}
                <ChevronRight aria-hidden className="h-5 w-5" />
              </Link>
            </div>
          ) : null
        ) : (
          <>
            {spec && (
              <p
                key={step.id}
                ref={focusIntoExercise}
                tabIndex={-1}
                className="mt-4 text-base font-semibold text-ink"
              >
                {/* "Latihan 2 dari 5 · …": the dot never starts a line (line breaks, 2026-10-10). */}
                <MixedText
                  text={t("exercise_heading", {
                    n: exerciseN,
                    total: exerciseSteps.length,
                    title: tx(EXERCISE_TITLE_KEY[spec.key]),
                  })}
                />
              </p>
            )}
            {/* An exercise's prompt stays above the exercise it explains;
                every other line's caption is in the bottom panel. */}
            {spec && caption}
            {spec && guided && (
              <div data-autoplay="exercise" className="mt-4 pt-3">
                <GuidedExercise
                  // A replayed exercise starts over (fresh, at its first question).
                  key={`${step.id}:${ap.replays}`}
                  exercise={spec.key}
                  progressId={spec.progressId}
                  data={exercise}
                  // Dengar dan klik plays each word's recording by the narrator (operator 2026-10-14).
                  tapWords={words.map((w) => ({ ...w, voice: seq.wordVoices[w.index - 1] ?? null }))}
                  naming={state.activity?.kind === "narrate" ? kindSaid(lineOnScreen, ap.caption, exercise.quiz.kinds) : null}
                  guided={guided}
                />
              </div>
            )}
          </>
        )}

        {/* Always in the page, so a screen reader is listening before the
            first line: the sanitised spoken text of each line as it starts
            (and, between the "Mulai" click and the first line, "Menyiapkan
            pelajaran…", which the busy button shows). */}
        <p className="sr-only" aria-live="polite" aria-atomic="true">
          {live ? ap.announcement : preparing ? t("preparing") : ""}
        </p>

        {!showBar && notices}

        {spotGuides.length > 0 && (
          <Spotlight
            guides={spotGuides}
            pulse={state.exercise?.reminders ?? 0}
            bottomInset={barHeight}
            onOffscreen={setOffscreen}
          />
        )}
      </section>

      {/* The bottom panel: sticky at the bottom of the viewport while the
          stage is on screen, so what the narrator says and the controls
          never scroll away — on a phone the words and the card above are
          taller than the screen, and a caption in the page sat below the
          fold, behind the controls (CI shot, 2026-10-10). In order: a
          notice (sound blocked, a recording failed), the loading line (the
          sound takes a while to start, 2026-10-11), the caption (not
          during an exercise: its prompt stays above it), then the controls.
          Three colours by role (operator, 2026-10-11): play / pause / resume
          the action colour (btn-primary), the replay amber (btn-replay),
          Sebelumnya and Berikutnya their word and an arrow, and the same size (btn-nav). Phones: two
          rows — the main control and "↺ Ulangi" (3 : 2), then ‹ Sebelumnya ·
          Berikutnya › in equal halves. From sm the row wrappers dissolve
          (display: contents) into one 4-column grid, the order utilities
          lining them up: ‹ Sebelumnya · main · ↺ Ulangi langkah ini ·
          Berikutnya ›, the two ends equal. */}
      {showBar && (
        <div
          ref={barRef}
          data-autoplay="panel"
          data-lower-edge=""
          className="sticky bottom-0 z-20 bg-white/95 sm:rounded-b-2xl px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] low:pt-2 low:pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-12px_28px_-14px_rgb(2_8_40/0.3)] backdrop-blur-sm sm:px-7"
        >
          {notices}
          {loadingStatus}
          {!spec && <div className="mb-4 low:mb-2">{caption}</div>}
          {offscreen && spotGuides.length > 0 && (
            <button type="button" onClick={showTarget} className="btn-secondary mb-3 w-full">
              {offscreen === "below" ? (
                <ArrowDown aria-hidden className="h-5 w-5" />
              ) : (
                <ArrowUp aria-hidden className="h-5 w-5" />
              )}
              {t("show_target")}
            </button>
          )}
          <div
            role="group"
            aria-label={t("controls_label")}
            className="@container flex flex-col gap-3 sm:grid sm:grid-cols-[1fr_1.15fr_1.3fr_1fr] sm:items-center"
          >
            {/* Phones, row 1: play / pause 3 : replay 2 (the replay a little wider than its word
                needs, operator 2026-10-11). From sm the row dissolves into the 4-column grid. */}
            <div className="grid grid-cols-[3fr_2fr] items-center gap-3 sm:contents">
              {/* A size container: the button's icon is drawn only where the button has room for it
                  beside its longest label (below). */}
              <div className="@container relative min-w-0 sm:order-2">
                {lanjutGuide && <BarSpotLabel label={lanjutGuide.label} />}
                <button
                  ref={focusOnMount}
                  type="button"
                  data-autoplay="middle"
                  data-mode={middle}
                  data-guide={middle === "lanjut" ? "lanjut" : undefined}
                  onClick={onMiddle}
                  // Almost no side padding on a phone (the label is centred in a wide pill either
                  // way), and the icon only from 8.5rem of button: paused at the largest text size
                  // the button is 6.6rem wide and "Lanjutkan" alone takes 5.7rem of it. With the
                  // default padding the label stuck out of the button; with less padding it fitted
                  // only because the icon, free to shrink, was squeezed to a dot (the line-break
                  // check once it measured a paused lesson, then its screenshots: CI 2026-10-13).
                  // Icon, gap, label and padding need 8rem, so from 8.5rem the icon is whole
                  // (shrink-0), and below it the label stands alone.
                  className={clsx("btn-primary w-full min-h-14! px-1! sm:px-6! low:min-h-12!", lanjutGuide && BAR_RING)}
                >
                  {middle === "pause" ? (
                    <Pause aria-hidden className={MIDDLE_ICON} />
                  ) : middle === "lanjut" ? (
                    <ChevronRight aria-hidden className={MIDDLE_ICON} />
                  ) : (
                    <Play aria-hidden className={MIDDLE_ICON} />
                  )}
                  {middleLabel}
                </button>
              </div>
              {/* The current step again, from its start — also while
                  paused (it plays on from there). The button says just
                  "Ulangi" on every screen (operator 2026-10-18); a screen
                  reader still hears the full name, "Ulangi langkah ini". */}
              <button
                type="button"
                data-autoplay="replay"
                onClick={actions.replay}
                aria-label={t("replay")}
                className="btn-replay w-full min-h-14! px-3! sm:order-3 sm:px-5! low:min-h-12!"
              >
                <RotateCcw aria-hidden className="h-5 w-5" />
                <span aria-hidden>{t("replay_short")}</span>
              </button>
            </div>
            {/* Row 2: ‹ Sebelumnya and Berikutnya › (or "Lewati latihan"), one colour for moving
                between steps and always the same size (operator 2026-10-11): always side by side,
                so the panel never grows a third row over the words being taught. While a half has
                less than 9.5rem (Sangat besar on a phone: 112px for a 132px label) the label stands
                without its arrow, a little smaller. */}
            <div className="grid grid-cols-2 items-stretch gap-2 sm:contents">
              <button
                type="button"
                data-autoplay="prev"
                // Unavailable only where there is nothing before: the lesson's first step, on its
                // first frame (a step with frames goes back frame by frame; machine.ts hasPrev).
                onClick={() => {
                  if (view.hasPrev) actions.prev();
                }}
                aria-disabled={!view.hasPrev}
                className={clsx("btn-nav w-full sm:order-1 sm:px-5!", MOVE)}
              >
                <ChevronLeft aria-hidden className={MOVE_ICON} />
                {t("prev")}
              </button>
              <div className="relative min-w-0 sm:order-4">
                {forwardGuide && <BarSpotLabel label={forwardGuide.label} align="end" />}
                <button
                  type="button"
                  data-autoplay="next"
                  data-guide={view.questionNext && exerciseKey ? `exercise:${exerciseKey}:next` : view.showSkip ? "skip" : undefined}
                  onClick={actions.forward}
                  className={clsx(
                    // Narrow side padding on phones (and no skip icon) keeps
                    // ‹ Sebelumnya and this button — "Lewati latihan" too, a
                    // label the voice says in full — in two equal halves of
                    // one row at the normal text size.
                    "btn-nav h-full w-full sm:h-auto sm:px-5!",
                    MOVE,
                    view.showSkip && "min-h-14! font-semibold low:min-h-12!",
                    forwardGuide && BAR_RING,
                  )}
                >
                  {/* A settled question moves on from here (operator 2026-11-04: the next step
                      "always appear in the bottom of the screen"): an explanation can be taller
                      than the screen, and a button under it was out of reach. */}
                  {view.questionNext ? (
                    <>
                      {t("next_wait")}
                      <ChevronRight aria-hidden className={MOVE_ICON} />
                    </>
                  ) : view.showSkip ? (
                    <>
                      <SkipForward aria-hidden className="hidden h-5 w-5 sm:block" />
                      {t("skip")}
                    </>
                  ) : (
                    <>
                      {t("next")}
                      <ChevronRight aria-hidden className={MOVE_ICON} />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
