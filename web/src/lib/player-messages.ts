/**
 * What YouTube's player tells the page around it. With enablejsapi=1 the player answers a
 * "listening" message with its state and time, over postMessage; YouTube's own script does nothing
 * more, so it is not loaded and the CSP stays as it is. Nothing here is needed to watch: without an
 * answer the video plays, and only the record stays empty.
 */
export const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";

/** YouTube's numbers for the player's state. */
export const ENDED = 0;
export const PLAYING = 1;
export const PAUSED = 2;

/** The message that makes the player start telling. */
export const LISTENING = JSON.stringify({ event: "listening", id: 1, channel: "widget" });

/** Takes YouTube's captions off the picture. Our videos carry their words in the picture itself, and
 *  many visitors have captions on for all of YouTube, so every line stood there twice. It only works
 *  while the video plays; the player's own CC button brings them back. */
export const CAPTIONS_OFF = JSON.stringify({
  event: "command",
  func: "unloadModule",
  args: ["captions"],
  id: 1,
  channel: "widget",
});

/** The player of one video; `start` in seconds, `origin` is this site's, which gets the messages. */
export function playerUrl(youtubeId: string, start: number, origin: string): string {
  const q = new URLSearchParams({ autoplay: "1", rel: "0", playsinline: "1", enablejsapi: "1", origin });
  if (start > 0) q.set("start", String(start));
  return `${PLAYER_ORIGIN}/embed/${youtubeId}?${q}`;
}

export type PlayerNews = { second?: number; length?: number; state?: number };

const number = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined);

/** The news in a message from our own player; null for a message from anywhere else. */
export function playerNews(
  e: Pick<MessageEvent, "origin" | "source" | "data">,
  frame: MessageEventSource | null | undefined,
): PlayerNews | null {
  if (e.origin !== PLAYER_ORIGIN || !frame || e.source !== frame || typeof e.data !== "string") return null;
  let message: { event?: unknown; info?: unknown } | null;
  try {
    message = JSON.parse(e.data);
  } catch {
    return null;
  }
  const info = message?.info;
  if (message?.event === "onStateChange") return { state: number(info) };
  if (typeof info !== "object" || info === null) return {};
  const { currentTime, duration, playerState } = info as Record<string, unknown>;
  return { second: number(currentTime), length: number(duration), state: number(playerState) };
}
