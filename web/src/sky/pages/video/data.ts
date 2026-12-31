import { parseReference } from "@/lib/kitab-reference";
import type { VideoCard } from "@/lib/video";
import places from "@/sky/places.json";

type Spot = [longitude: number, latitude: number];

/** The way across the Earth from another city to the place of the video: a line that is as long as `km`. */
export type Journey = {
  id: string;
  name: string;
  at: Spot;
  from: { name: string; at: Spot };
  km: number;
  /** The video tells of this very journey and names its length; otherwise it is the straight line from Jakarta. */
  told?: "about" | "more_than";
};

const JAKARTA = { name: "Jakarta", at: [106.83, -6.18] as Spot };
const EARTH_KM = 6371;

/** Journeys whose length the video itself says. Only what is said there: never worked out here. */
const TOLD: Record<string, { from: string; km: number; told: "about" | "more_than" }> = {
  // "Hajar Aswad Pernah Hilang Hampir 22 Tahun"
  W927M4I_sTE: { from: "makkah", km: 1000, told: "more_than" },
  // "Hijrah Pertama Bukan ke Madinah: Kenapa ke Habasyah?"
  ydmq1LWzM20: { from: "makkah", km: 800, told: "about" },
};

const place = (id: string) => {
  const found = places.find(([key]) => key === id) as [string, string, number, number] | undefined;
  return found && { name: found[1], at: [found[2], found[3]] as Spot };
};

/** The straight line over the Earth, in kilometres. */
export function distance([lon1, lat1]: Spot, [lon2, lat2]: Spot): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lon2 - lon1) * rad) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.sqrt(h));
}

/** Null for a video without a place, or with one the atlas has no coordinates of. */
export function journey(video: Pick<VideoCard, "youtubeId" | "place">): Journey | null {
  const to = video.place && place(video.place.id);
  if (!video.place || !to) return null;
  const { id, name } = video.place;
  const told = TOLD[video.youtubeId];
  const from = told && place(told.from);
  if (from) return { id, name, at: to.at, from, km: told.km, told: told.told };
  return { id, name, at: to.at, from: JAKARTA, km: Math.round(distance(JAKARTA.at, to.at) / 100) * 100 };
}

/** "HR. Muslim no. 49 & 2584" and "QS. Al-Baqarah: 127, 143, 144" inside a line of sources. */
const REFERENCE =
  /(HR\. (?:al-)?(?:Bukhari|Muslim) no\. |QS\. [^:;,.]+: )(\d+(?:[-–]\d+)?(?:(?:, | & | dan )\d+(?:[-–]\d+)?)*)/g;

/** The line of sources, with each passage our kitab library can open by its number as a link there. */
export function sourceParts(sources: string): { text: string; kitab?: string }[] {
  const parts: { text: string; kitab?: string }[] = [];
  const add = (text: string, kitab?: string) => {
    if (text) parts.push(kitab && parseReference(kitab) ? { text, kitab } : { text });
  };
  let at = 0;
  for (const m of sources.matchAll(REFERENCE)) {
    add(sources.slice(at, m.index));
    at = m.index + m[0].length;
    // each number of a list is a link of its own; of the hadith 3583-3585 the first is opened
    m[2].split(/(, | & | dan )/).forEach((n, i) => {
      if (i % 2) add(n);
      else add(i ? n : m[1] + n, m[1] + (m[1].startsWith("HR") ? n.split(/[-–]/)[0] : n));
    });
  }
  add(sources.slice(at));
  return parts;
}
