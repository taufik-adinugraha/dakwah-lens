import { createHash } from "node:crypto";

import recordings from "@/data/doa-suara.json";

/**
 * The du'a that can be heard: an AI voice (ElevenLabs, a native Arabic speaker's) that reads the Arabic as it stands on
 * the page. The files lie in the media store of Belajar, like the site's other recordings, and their names change with
 * their sound, so a browser may keep them for good.
 *
 * Words of the Qur'an are never read by an AI voice: a du'a that is made of them has no recording
 * (`doa-voice.test.ts`).
 */
export const DOA_MEDIA = "/belajar/media/narration/doa/";

const RECORDINGS: Record<string, { file: string; seconds: number; text: string } | undefined> = recordings;

export const fingerprint = (arabic: string) => createHash("sha256").update(arabic).digest("hex").slice(0, 12);

/** The recording of a du'a, by its anchor; none if its text isn't the one that was read. */
export function doaVoice(anchor: string, arabic: string): string | undefined {
  const r = RECORDINGS[anchor];
  return r && r.text === fingerprint(arabic) ? DOA_MEDIA + r.file : undefined;
}
