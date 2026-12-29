import type { BriefingLink } from "@/lib/briefing-data";
import type { SavedKind } from "@/lib/saved";
import type { Film } from "@/sky/films";

export type ProgressProps = {
  /** null: not signed in. */
  name: string | null;
  /** Newest first. */
  videos: Film[];
  /** This week's briefings; empty when they couldn't be read. */
  week: BriefingLink[];
  /** What is kept in the account: how many, and the newest. null: not signed in. */
  saved: { total: number; newest: { id: string; kind: SavedKind; name: string; when: number }[] } | null;
  /** Sent here from a page that is not for this account (lib/superadmin.ts). */
  refused: boolean;
};
