import type { KitabCorpus } from "@/lib/kitab-retrieval";
import { parseReference } from "@/lib/kitab-reference";
import type { SavedKind } from "@/lib/saved";
import { passageOf, type Passage } from "@/sky/pages/kitab/data";
import { SHELF } from "@/sky/pages/kitab/shelf";

/** What can be shown by itself: what is kept in the account, and the readings kept on this device. */
export const SHOWN = ["kitab", "post", "bacaan"] as const;
export type Shown = (typeof SHOWN)[number];

export type SavedItem = { id: string; when: string } & (
  | { kind: "kitab"; passage: Passage }
  | { kind: "post"; platform: string; author: string; text: string; url: string }
);

export type SavedProps = {
  /** null: not signed in, so only what is on this device can be shown. */
  items: SavedItem[] | null;
  /** The kind asked for in the address. */
  only: Shown | null;
  /** How many there are in the account, also when they are more than what is sent. */
  counts: Record<SavedKind, number>;
  /** One passage by itself, all of it (`?buka=`). */
  opened: boolean;
};

/** A row of the table of saved things. */
export type SavedRow = { id: string; kind: string; refId: string; payload: Record<string, unknown> | null; createdAt: Date };

/** The day in Jakarta: "2026-12-28". */
const day = (at: Date) => at.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");
/** Longer than this a passage shows its beginning first, as in the search. */
const LONG = 3200;
/** As much of a post as the page has always shown. */
const POST = 360;

export function itemOf(row: SavedRow, { locale, whole }: { locale: "id" | "en"; whole: boolean }): SavedItem | null {
  const p = row.payload ?? {};
  const base = { id: row.id, when: day(row.createdAt) };
  if (row.kind === "post") {
    const words = text(p.text).replace(/\s+/g, " ");
    return {
      ...base,
      kind: "post",
      platform: text(p.platform).toLowerCase(),
      author: text(p.author).replace(/^@/, ""),
      text: words.length > POST ? `${words.slice(0, POST).trimEnd()}…` : words,
      url: /^https?:\/\//.test(text(p.url)) ? text(p.url) : "",
    };
  }
  const corpus = SHELF.find((c) => c === p.corpus);
  if (row.kind !== "kitab" || !corpus) return null;
  const hit = { corpus, citation: text(p.citation), arabic: text(p.arabic), translation: text(p.translation), retrievalSource: "qdrant" as const };
  const passage = passageOf(hit, { locale, saved: true, whole: whole || hit.arabic.length + hit.translation.length < LONG });
  return { ...base, kind: "kitab", passage: { ...passage, address: addressOf(corpus, row.refId, hit.citation) } };
}

/** Where the passage stands in Pustaka Kitab: by its number, or by the number in the database it was saved
 *  under. "" when neither is known: then it can't be linked to. */
function addressOf(corpus: KitabCorpus, refId: string, citation: string): string {
  if (parseReference(citation)) return `/kitab?q=${encodeURIComponent(citation).replaceAll("%20", "+").replaceAll("%3A", ":")}`;
  return new RegExp(`^${corpus}-\\d+$`).test(refId) ? `/kitab?buka=${refId}` : "";
}
