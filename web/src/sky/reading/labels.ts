import type { ReadingKind } from "./arrange";
import { isElement, type Inline } from "./markdown";

/**
 * The script of a video and the plan of action carry English labels ("**HOOK (5 detik):** …", "- Budget: …").
 * An Indonesian page shows them in Indonesian (owner, 30 Dec 2026); the text itself keeps its own words, and
 * `arrange` knows both.
 */
const SHOWN: Record<string, string> = {
  hook: "Pembuka",
  body: "Isi",
  cta: "Ajakan",
  trigger: "Latar",
  budget: "Biaya",
};
const LABEL = /^(\s*)(hook|body|cta|trigger|budget)(?=\s*(?:\([^()]*\)\s*)?(?:[.:]|$))/i;

export const hasLabels = (kind: ReadingKind, locale: string) =>
  locale === "id" && (kind === "content" || kind === "action");

/** "HOOK (5 detik): …" as "Pembuka (5 detik): …". */
export const shownLabel = (text: string): string =>
  text.replace(LABEL, (_, space: string, word: string) => space + SHOWN[word.toLowerCase()]);

/** The same for a paragraph: only its very first word can be a label. */
export function shownLabels(nodes: Inline[]): Inline[] {
  const [first, ...rest] = nodes;
  if (first?.type === "text") return [{ ...first, value: shownLabel(first.value) }, ...rest];
  return isElement(first, "strong") ? [{ ...first, children: shownLabels(first.children) }, ...rest] : nodes;
}

/** The note about AI that a briefing carries under its evidences, in the one sentence every page says it with. What it adds
    (whose the responsibility is) stays word for word. */
export const shownNote = (text: string): string =>
  text.replace(/(?:Catatan: )?(?:Briefing|Konten) ini AI-assisted, bukan fatwa otoritatif\./i, "Dibantu AI, bukan fatwa.");
