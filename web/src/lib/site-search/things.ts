import type { VideoCard } from "@/lib/video";

import type { Entry } from "./engine";

/** The kinds in which the results stand, in this order when two are found equally well. */
export const GROUPS = ["bahan", "doa", "video", "atlas", "belajar", "kitab", "halaman"] as const;
export type Group = (typeof GROUPS)[number];

/** What a single result is. Its name for the reader: `Search.what.<kind>` in the messages. */
export type Kind =
  // bahan
  | "khutbah" | "kultum" | "kajian" | "kisah" | "content" | "home" | "genz" | "action" | "fiqh" | "tafsir" | "flyer" | "briefing"
  // doa
  | "doa_topic" | "doa"
  | "video"
  // atlas
  | "place" | "story" | "event" | "journey" | "building"
  // belajar
  | "course" | "surah" | "ayah" | "concept" | "word"
  // kitab
  | "book" | "quran" | "hadith"
  | "page" | "theme";

/** Something that can be found, as the page shows it. */
export type Thing = {
  group: Group;
  kind: Kind;
  /** Without a language, as <SkyLink> takes it; /atlas/ and /belajar/ are apps of their own. */
  href: string;
  /** Where it comes from: its theme and day, its kitab, its place and year. */
  detail?: string;
  /** The object that stands for it: the theme of a text, the topic of a du'a, the cover of a video. */
  object?: string;
  cover?: Pick<VideoCard, "youtubeId" | "shape">;
  /** An Arabic word or a verse, whole. */
  arabic?: string;
  /** The text to quote from when the words were found in it, if that isn't `text`. */
  quote?: string;
  /** Of an article about fiqh or tafsir: the first question it answers. */
  question?: string;
  /** Its own name is a text: the meaning of a du'a. The title is then the part of it with the words. */
  named?: false;
};
export type SiteEntry = Entry<Thing>;
