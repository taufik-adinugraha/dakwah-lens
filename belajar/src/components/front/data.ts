/**
 * What the front page shows, taken from the content files: nothing here is written by hand, least of all
 * the Arabic. Pure: the page (app/(front)/[locale]/page.tsx) hands in the files, so the test runs this on
 * the real ones.
 */
import type { KosakataIndex, KosakataPath } from "@/content/kosakata-schema";
import type { Concept, SurahContent } from "@/content/schema";
import { availableExercises, exerciseProgressId, type QuizAyahLike } from "@/lib/autoplay/exercises";
import type { AyahPayload } from "@/lib/ayah";
import { withoutFootnoteMarks } from "@/lib/footnotes";
import { rowVoice } from "@/lib/kosakata-core";
import { batchId, firstSense } from "@/lib/kosakata-path-core";
import { ayahHref } from "@/lib/routes";

/** The words that can be heard here, and the words in the jar. */
const TEN = 10;
const JAR_WORDS = 70;

export type FrontSource = {
  surah: SurahContent;
  quizOf: (ayah: number) => QuizAyahLike | null | undefined;
  index: KosakataIndex;
  path: KosakataPath;
  verse: Pick<AyahPayload, "ar" | "translation">;
  concepts: readonly Concept[];
  locale: string;
};

/** How a word is written when only its place in the sentence changes: without the shadda, sukun and madda
 *  that joining it to the word before or after puts there, and without the small signs of recitation. */
const alone = (word: string) => word.replace(/[\u0651\u0652\u0653\u06E2\u06E5\u06E6\u06ED]/g, "");

/** A concept's title in two parts: "Huruf jar (kata depan) dan isim majrur" → its name, and what it is. */
export function titleParts(title: string): { name: string; note: string } {
  const plain = title.replace(/\[\[([^\]|]*)(?:\|[^\]]*)?\]\]/g, "$1");
  const m = /\s*\(([^)]*)\)/.exec(plain);
  if (m) return { name: (plain.slice(0, m.index) + plain.slice(m.index + m[0].length)).trim().replace(/:$/, ""), note: m[1] };
  const at = plain.indexOf(": ");
  return at < 0 ? { name: plain, note: "" } : { name: plain.slice(0, at), note: plain.slice(at + 2) };
}

export function frontData({ surah, quizOf, index, path, verse, concepts, locale }: FrontSource) {
  const { rows } = index;
  const batchOf = new Map<number, string>();
  for (const l of path.levels) {
    if (l.n === 0) continue; // Level 0 is prefixes and suffixes, not words
    l.batches.forEach((b, i) => b.forEach((rank) => batchOf.set(rank as number, batchId(l.n, i + 1))));
  }
  const meaning = (rank: number) => {
    const row = rows[rank - 1];
    return firstSense(locale === "en" ? row.en : row.id).replace(/\s*\([^)]*\)/g, "").trim();
  };

  const words = rows.slice(0, TEN).map((r) => {
    const { clip } = rowVoice(r.v);
    return { rank: r.rank, ar: r.ar, meaning: meaning(r.rank), count: r.count, batch: batchOf.get(r.rank) ?? null, voice: [clip.url, clip.start, clip.end] as const };
  });

  /* which word of the list each word of the verse is: the most frequent one that is written so */
  const rankOf = new Map<string, number>();
  for (const r of rows) for (const form of [r.ar, ...r.f.split(" ")]) if (!rankOf.has(alone(form))) rankOf.set(alone(form), r.rank);
  const verseWords = verse.ar.split(" ").map((ar) => {
    const rank = rankOf.get(alone(ar)) ?? null;
    return { ar, rank, batch: rank === null ? null : (batchOf.get(rank) ?? null), meaning: rank !== null && rank <= TEN ? meaning(rank) : null };
  });

  /* the graph: how much of the Qur'an the first n words are */
  const last = path.levels.at(-1)?.to ?? 2000;
  const milestones = path.levels.flatMap((l) => (l.to ? [l.to] : []));
  const steps = new Set([...milestones, ...range(1, 60, 1), ...range(60, 299, 8), ...range(300, last, 25)]);
  const curve = [...steps].sort((a, b) => a - b).map((n) => [n, Math.round(rows[n - 1].cum) / 100] as const);
  const levels = path.levels
    .filter((l) => l.n > 0)
    .map((l) => ({ n: l.n, words: l.to ?? 0, percent: (l.cum ?? 0) / 100, tokens: l.batches.map((b) => b.reduce<number>((sum, r) => sum + rows[(r as number) - 1].count, 0)) }));

  const rootOf = (w: SurahContent["ayat"][number]["words"][number]) => (w.root ?? []).join("");
  const opening = surah.ayat[0].words;
  /* the root two words of the first ayah share, and those two words: the tree stands on it */
  const shared = opening.find((w, i) => rootOf(w) && opening.some((x, k) => k > i && rootOf(x) === rootOf(w)));

  return {
    surah: { slug: surah.slug, name: surah.name_id },
    ayat: surah.ayat.map((a) => ({
      n: a.ayah,
      ar: a.ar,
      text: withoutFootnoteMarks(a.translation.text),
      href: ayahHref(surah.slug, a.ayah),
      lesson: `${surah.slug}/${a.ayah}`,
      exercises: availableExercises(quizOf(a.ayah)).map((k) => exerciseProgressId(`${surah.slug}/${a.ayah}`, k)),
    })),
    opening: opening.map((w) => w.ar),
    root: { letters: shared?.root ?? [], words: shared ? opening.filter((w) => rootOf(w) === rootOf(shared)).map((w) => w.ar) : [] },
    words,
    jarWords: rows.slice(0, JAR_WORDS).map((r) => r.ar),
    totalWords: rows.length,
    totalTokens: index.total_tokens,
    verse: { words: verseWords, text: withoutFootnoteMarks(verse.translation.text) },
    curve,
    levels,
    batches: path.levels.map((l) => ({ n: l.n, batches: l.batches.length })),
    concepts: concepts.map((c) => ({ id: c.id, kind: c.kind, ...titleParts(c.title) })),
  };
}

export type FrontData = ReturnType<typeof frontData>;

function range(from: number, to: number, step: number): number[] {
  return Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);
}
