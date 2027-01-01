import { type MediaVideo } from "@/lib/media-videos";
import { SERIES, type Series } from "@/lib/video";

/** Words the search field can show as its example (the first one). Only those that find a video are shown. */
const EXAMPLES = ["Hajar Aswad", "Zamzam", "Madinah", "banjir", "Imam Bukhari", "ginjal", "hijrah"];

/** The order of the pictures on the line: what is new first, what the site is about last. */
export const ON_THE_LINE: readonly Series[] = ["kabar", ...SERIES.filter((s) => s !== "kabar")];

/** For comparing: small letters, without accents, apostrophes and hyphens ("Ka'bah" is also found as "kabah"). */
export const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’‘`-]/g, "");

/** What the search looks through: title, blurb, place and topics. */
export const searchText = ({ title, blurb, about, place, topics }: MediaVideo) =>
  plain([title, blurb, about, place?.name, ...(topics ?? [])].filter(Boolean).join(" "));

/** Every word that was typed has to be there. */
export const finds = (text: string, typed: string) =>
  plain(typed)
    .split(/\s+/)
    .every((word) => text.includes(word));

export function examples(videos: MediaVideo[]): string[] {
  const texts = videos.map(searchText);
  return EXAMPLES.filter((word) => texts.some((text) => finds(text, word)));
}

/**
 * The wall is a ring: after so many degrees the same cover comes round again. Never shorter than what one sees of it at
 * once (`half` = from the middle to where a cover is out of sight), so that after a choice of series with only a few
 * videos the wall can still be moved: what leaves on one side comes in on the other. 0 = nothing to move.
 */
export const ring = (columns: number, step: number, half: number) => (columns ? Math.max(columns * step, 2 * half) : 0);
