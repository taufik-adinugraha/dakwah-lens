"use client";

import clsx from "clsx";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { PageHead } from "@/components/frame/PageHead";
import { ClipButton, ClipPlayerProvider } from "@/components/library/ClipButton";
import { ClipNote } from "@/components/library/ClipNote";
import { MixedText } from "@/components/library/MixedText";
import { useKosakataProgress } from "@/hooks/useKosakataProgress";
import { Link } from "@/i18n/navigation";
import { atCard, cardAt, goOnKey, isOpen, nextBatch, parseBatchId } from "@/lib/kosakata-path-core";
import type { Card, PartCard, WordCard } from "@/lib/kosakata-path-data";
import { conceptHref, kosakataBatchHref, kosakataLevelTestHref, kosakataPathHref } from "@/lib/routes";
import { topEdge } from "@/lib/topEdge";

import { AyahText, AyahTranslation } from "./AyahLineView";
import { NextBarPage } from "./NextBarPage";
import { PartTiles } from "./PartTiles";

/** The two buttons of the bar, as in the lesson's (components/lesson/LessonStage.tsx): one row at every text size. */
const MOVE = "text-[0.82rem]! px-1! @[19.5rem]:text-base! max-sm:@[19.5rem]:px-3!";
const MOVE_ICON = "hidden size-4 shrink-0 @[19.5rem]:block";

/** What is heard and where: a lemma has no recording of its own (pipeline/kosakata_voice.py). */
function Heard({ card, noteId, autoPlay }: { card: Card; noteId: string; autoPlay: boolean }) {
  const t = useTranslations("Kosakata");
  const v = card.voice;
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
      <ClipButton loc={v.loc} clip={v.clip} word={card.translit} noteId={v.final ? noteId : undefined} autoPlay={autoPlay} />
      <p className="min-w-0 text-sm text-ink-muted">
        {t("heard")}{" "}
        <bdi lang="ar" dir="rtl" className="arabic-inline text-ar-sm text-ink">
          {v.form}
        </bdi>{" "}
        <br />
        {t("heard_place", { surah: v.surah, ayah: v.ayah, word: v.word })}
      </p>
      {v.final ? <ClipNote id={noteId} kind="waqf" text={t("heard_final")} className="w-full" /> : null}
    </div>
  );
}

function WordCardView({ card, source, autoPlay }: { card: WordCard; source: string; autoPlay: boolean }) {
  const t = useTranslations("KosakataPath");
  const locale = useLocale();
  const mine = locale === "en" ? "en" : "id";
  return (
    <article data-path-card={card.key} className="space-y-4 sm:space-y-6">
      <div className="text-center">
        <p lang="ar" dir="rtl" className="arabic-inline ar-clear text-ar-xl text-ink">
          {card.ar}
        </p>
        <p className="-mt-2 text-lg text-ink-muted sm:mt-1">{card.translit}</p>
      </div>
      <Heard card={card} noteId={`voice-note-${card.key}`} autoPlay={autoPlay} />
      <section data-path-meaning="">
        <h2 className="font-display text-xl text-ink">{t("meanings")}</h2>
        <ol className="mt-2 space-y-2">
          {card.senses.map((s, i) => (
            <li key={`${s.id}-${s.en}`} className="flex flex-wrap items-baseline gap-x-2">
              <span className={clsx(i === 0 ? "text-xl font-semibold text-forest" : "text-base font-semibold text-forest")}>{s[mine]}</span>
              {i === 0 && card.tested ? <span className="text-sm text-ink-soft">{t("tested")}</span> : null}
            </li>
          ))}
        </ol>
        <p className="mt-2 text-sm text-ink-soft">{t("count", { count: card.count })}</p>
      </section>
      {card.example ? (
        <section>
          <h2 className="font-display text-xl text-ink">{t("example")}</h2>
          <div className="mt-2">
            <AyahText line={card.example} />
          </div>
          <AyahTranslation line={card.example} reference={t("ayah_ref", { surah: card.example.surah, ayah: card.example.ayah })} source={source} />
        </section>
      ) : null}
    </article>
  );
}

function PartCardView({ card, autoPlay }: { card: PartCard; autoPlay: boolean }) {
  const t = useTranslations("KosakataPath");
  const locale = useLocale();
  const mine = locale === "en" ? "en" : "id";
  return (
    <article data-path-card={card.key} className="space-y-4 sm:space-y-6">
      <div className="text-center">
        <p lang="ar" dir="rtl" className="arabic-inline ar-clear text-ar-xl text-ink">
          {card.ar}
        </p>
        <p className="-mt-2 text-lg text-ink-muted sm:mt-1">{card.translit}</p>
      </div>
      <section data-path-meaning="">
        <h2 className="font-display text-xl text-ink">{t("meanings")}</h2>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
          <span className="text-xl font-semibold text-forest">{card.meaning[mine]}</span>
          <span className="text-sm text-ink-soft">{t("tested")}</span>
        </p>
        <p className="mt-2 text-sm text-ink-soft">{t("count", { count: card.count })}</p>
      </section>
      <section>
        <h2 className="font-display text-xl text-ink">{t("part_example")}</h2>
        <div className="mt-2">
          <PartTiles word={card.word} />
        </div>
        <div className="mt-3">
          <Heard card={card} noteId={`voice-note-${card.key}`} autoPlay={autoPlay} />
        </div>
        <p className="mt-3 text-base text-ink">
          <MixedText text={t("part_note", { translit: card.translit, meaning: card.meaning[mine] })} />
        </p>
        <p className="mt-1 text-sm text-ink-soft">{card.pieces[mine]}</p>
        {card.concept ? (
          <p>
            <Link href={conceptHref(card.concept)} className="link-text inline-flex min-h-12 items-center text-base">
              {t("concept_link")}
            </Link>
          </p>
        ) : null}
      </section>
    </article>
  );
}

/**
 * One batch, a card at a time. Its ten recordings are fetched at idle, so a press plays at once (nothing
 * with Save-Data), and a card plays its word when it opens (owner 2027-01-01), once it is known which card that
 * is: the one the learner was at. A locked batch's address says so and offers the way in: nothing here is secret, the
 * list shows every word. The page opens at the card the learner was at, and the cards seen are marked, until
 * the batch's test has been taken (visitors' list of 2026-12-30, A36).
 */
export function BatchLearn({ level, batch, cards, order, testHref, source }: { level: number; batch: number; cards: Card[]; order: string[]; testHref: string; source: string }) {
  const t = useTranslations("KosakataPath");
  const { progress, save } = useKosakataProgress();
  const id = `${level}-${batch}`;
  /** The card chosen on this page; before that, the one remembered. */
  const [chosen, setChosen] = useState<number | null>(null);
  const i = chosen ?? cardAt(progress, id, cards.length);
  const seen = progress?.seen?.[id] ?? [];
  const open = !!progress && isOpen(progress, order, id);
  useEffect(() => {
    if (open && progress && progress.seen?.[id]?.at(-1) !== i) save(atCard(progress, id, i));
  }, [open, progress, id, i, save]);
  // A card opens with its meaning on the screen: from the top of the page where that fits above the bar, else (the
  // largest text size) from the card's own top (visitors' list of 2026-12-30, A40).
  const cardRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (chosen === null) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    const [card, bar] = [cardRef.current, document.querySelector("[data-next-bar]")];
    const meaning = card?.querySelector("[data-path-meaning]");
    if (!card || !meaning || !bar || meaning.getBoundingClientRect().bottom <= bar.getBoundingClientRect().top) return;
    window.scrollBy({ top: card.getBoundingClientRect().top - topEdge() - 12, behavior: "instant" });
  }, [chosen]);
  const up = { href: kosakataPathHref(), label: t("back") };
  const title = t("batch_eyebrow", { level, batch });
  if (progress && !open) {
    // Locked means a batch before it is not passed yet: that one is the way in, so it comes first.
    const next = nextBatch(progress, order);
    return (
      <div data-path-locked="">
        <PageHead up={up} meta={title} title={t("locked_title")}>
          <p className="mt-2 max-w-prose text-lg">{t("locked_body")}</p>
        </PageHead>
        <div className="kolom-h mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          {next ? (
            <Link href={kosakataBatchHref(parseBatchId(next).level, parseBatchId(next).batch)} data-path-continue={next} className="btn-primary">
              {t(goOnKey(progress, next), { ...parseBatchId(next), n: cardAt(progress, next) + 1 })}
            </Link>
          ) : null}
          <Link href={kosakataLevelTestHref(level)} className="link-text inline-flex min-h-12 items-center text-base">
            {t("level_test")}
          </Link>
        </div>
      </div>
    );
  }
  const card = cards[i];
  const last = i === cards.length - 1;
  return (
    <ClipPlayerProvider card prefetch={cards.map((c) => c.voice.clip.url)}>
      <NextBarPage
        head={<PageHead up={up} meta={t(level === 0 ? "part_of" : "word_of", { i: i + 1, n: cards.length })} title={title} />}
        bar={
          // Always side by side, as in the lesson's bar: two rows of them hid the word's meaning at the largest
          // text size (visitors' list of 2026-12-30, A40). Their arrows only where both halves have 9.5rem. On a
          // phone the right-hand button is where the thumb already is, card after card.
          <div className="@container">
            <div className={clsx("grid items-stretch gap-2 sm:flex sm:items-center sm:justify-between", i > 0 && "grid-cols-2")}>
              {i > 0 ? (
                <button type="button" className={clsx("btn-nav w-full sm:w-auto", MOVE)} onClick={() => setChosen(i - 1)}>
                  <ChevronLeft aria-hidden className={MOVE_ICON} />
                  {t("prev")}
                </button>
              ) : null}
              {last ? (
                <Link href={testHref} data-path-start-test="" className={clsx("btn-primary w-full sm:ms-auto sm:w-auto sm:px-6!", MOVE)}>
                  {t("start_test")}
                </Link>
              ) : (
                <button type="button" data-path-next="" className={clsx("btn-primary w-full sm:ms-auto sm:w-auto sm:px-6!", MOVE)} onClick={() => setChosen(i + 1)}>
                  {t("next")}
                  <ChevronRight aria-hidden className={MOVE_ICON} />
                </button>
              )}
            </div>
          </div>
        }
      >
        {/* All in one row, however narrow the screen; the one it is on is filled, a green check for each one seen. */}
        <ol aria-label={t("steps_label")} className="-mx-1.5 flex sm:mx-0 sm:gap-1">
          {cards.map((c, k) => (
            <li key={c.key} className="max-w-11 min-w-0 flex-1">
              <button
                type="button"
                aria-current={k === i ? "step" : undefined}
                aria-label={`${t(level === 0 ? "part_of" : "word_of", { i: k + 1, n: cards.length })}${seen.includes(k) && k !== i ? `, ${t("seen")}` : ""}`}
                onClick={() => setChosen(k)}
                className={clsx(
                  "relative flex h-11 w-full cursor-pointer items-center justify-center rounded-xl text-sm tabular-nums",
                  k === i ? "bg-forest font-semibold text-paper" : "text-ink-muted hover:text-ink",
                )}
              >
                {k + 1}
                {seen.includes(k) && k !== i ? <Check aria-hidden className="absolute bottom-0 size-3 text-good" strokeWidth={4} /> : null}
              </button>
            </li>
          ))}
        </ol>
        <div ref={cardRef} className="mt-3">
          {card.type === "word" ? <WordCardView key={card.key} card={card} source={source} autoPlay={open} /> : <PartCardView key={card.key} card={card} autoPlay={open} />}
        </div>
      </NextBarPage>
      {last ? null : (
        <p className="kolom-h mt-3">
          <Link href={testHref} className="link-text inline-flex min-h-12 items-center text-base">
            {t("skip_to_test")}
          </Link>
        </p>
      )}
    </ClipPlayerProvider>
  );
}
