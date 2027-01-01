/**
 * A quarter of a second of silence (8-bit mono PCM at 8 kHz in a WAV header), as an object URL
 * made once per document: what unlock() plays inside the "Mulai" tap. Not a recording — at that
 * moment the lesson has asked for no example yet, and nothing may reach the reciters' host for one
 * the learner may never come to (warm.ts) — and not a request at all (the module's CSP lets media
 * come from blob:, as the narration's copies do).
 */
let silence: string | null = null;
export function silentUrl(): string | null {
  if (silence) return silence;
  try {
    const samples = 2000;
    const bytes = new Uint8Array(44 + samples);
    const view = new DataView(bytes.buffer);
    const ascii = (at: number, s: string) => {
      for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i);
    };
    ascii(0, "RIFF");
    view.setUint32(4, 36 + samples, true);
    ascii(8, "WAVEfmt ");
    view.setUint32(16, 16, true); // the format block's length
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, 8000, true); // samples a second
    view.setUint32(28, 8000, true); // bytes a second
    view.setUint16(32, 1, true); // bytes a sample frame
    view.setUint16(34, 8, true); // bits a sample
    ascii(36, "data");
    view.setUint32(40, samples, true);
    bytes.fill(128, 44); // 8-bit PCM silence
    silence = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
  } catch {
    silence = null;
  }
  return silence;
}
