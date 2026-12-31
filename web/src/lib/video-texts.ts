import type { MediaVideo } from "@/lib/media-videos";

import TEXTS from "./video-texts.json";

/**
 * What is said in a video, to read under it, with its sources (owner 2026-12-31).
 *
 * video-texts.json has it for every posted video, under its YouTube id: the narration as it was recorded, one paragraph per
 * chapter, each verse and hadith in Arabic with its translation and its source (markdown for reading/arrange.ts), and the
 * sources as the description or the pinned comment names them. It is made by a program from the files of the video, never
 * typed. A video that was uploaded since then has what its page on YouTube says of it.
 *
 * Read on the server, by the page of one video only: the lists don't carry it.
 */
export type SourceLine = string | { text: string; url: string };
export type VideoText = { text: string; sources: { name: string; lines: SourceLine[] }[] };

export const videoTexts = TEXTS as Record<string, VideoText>;

export function videoText({ youtubeId, description }: Pick<MediaVideo, "youtubeId" | "description">): VideoText | null {
  return videoTexts[youtubeId] ?? (description ? fromDescription(description) : null);
}

/** "Dalil: …", "Sumber berita (21-23 Des 2026):" */
const HEAD = /^((?:Dalil|Sumber|Rujukan|Data|Peta|Model)\b[^:.]{0,70}):\s*(.*)$/;
/** Lines that are for the page on YouTube: the address of this site, the marks for its search, how it was made. */
const ONLY_THERE = /^(?:#|🌐|Teks Arab |Disusun dengan |Tautan lengkap )|https?:\/\/(?:www\.)?dakwah-lens\.id/;

export function fromDescription(description: string): VideoText | null {
  const lines = description.split("\n").map((l) => l.trim());
  const from = lines.findIndex((l) => HEAD.test(l));
  const story = from < 0 ? lines : lines.slice(0, from);
  const sources: VideoText["sources"] = [];
  for (const line of from < 0 ? [] : lines.slice(from)) {
    if (!line || ONLY_THERE.test(line)) continue;
    const head = HEAD.exec(line);
    if (head) sources.push({ name: head[1], lines: head[2] ? [withUrl(head[2])] : [] });
    else sources[sources.length - 1].lines.push(withUrl(line.replace(/^[•-]\s*/, "")));
  }
  const text = story
    .filter((l) => !ONLY_THERE.test(l))
    .map((l) => l.replace(/^•\s*/, "- "))
    .join("\n")
    .trim();
  return text ? { text, sources: sources.filter((s) => s.lines.length > 0) } : null;
}

function withUrl(line: string): SourceLine {
  const url = /:?\s*(https:\/\/\S+)$/.exec(line);
  return url ? { text: line.slice(0, url.index).trim() || url[1], url: url[1] } : line;
}
