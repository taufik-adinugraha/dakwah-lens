import "server-only";

import { randomBytes } from "node:crypto";

import { and, eq } from "drizzle-orm";

import { db, schema } from "@/db";
import { appUrl, escapeHtml, renderEmail, sendEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

/**
 * "Kabari saya kalau admin balas": an address typed under a comment first gets one mail with a
 * button, and only after that press does it get the room's mails (lib/notify-subscribers.ts).
 * Anybody can type anybody's address, so until then this mail is all it gets, and it holds nothing
 * the commenter wrote.
 */

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/** The button works for a week, and an address nobody confirmed is deleted after it. */
export const CONFIRM_DAYS = 7;
/** One room asks the same address at most once an hour, all rooms together three times a day. */
const ASK_AGAIN_MS = HOUR_MS;
const ASKS_PER_DAY = 3;

export async function subscribeToRoom(opts: {
  briefingSlug: string;
  email: string;
  commentId: string | null;
  posterQuestion: string | null;
}): Promise<void> {
  const { mahasiswaSubscribers: subs } = schema;
  const emailNormalized = opts.email.trim().toLowerCase();

  const [row] = await db
    .insert(subs)
    .values({
      briefingSlug: opts.briefingSlug,
      commentId: opts.commentId,
      email: opts.email.trim(),
      emailNormalized,
      unsubscribeToken: randomBytes(24).toString("base64url"),
    })
    // An unsubscribe stays: only the button in the mail takes it back.
    .onConflictDoUpdate({
      target: [subs.briefingSlug, subs.emailNormalized],
      set: { commentId: opts.commentId },
    })
    .returning({
      id: subs.id,
      token: subs.unsubscribeToken,
      confirmedAt: subs.confirmedAt,
      confirmSentAt: subs.confirmSentAt,
      unsubscribedAt: subs.unsubscribedAt,
    });
  if (!row || (row.confirmedAt && !row.unsubscribedAt)) return;
  if (row.confirmSentAt && Date.now() - row.confirmSentAt.getTime() < ASK_AGAIN_MS) return;
  if (!checkRateLimit(`room-confirm:${emailNormalized}`, ASKS_PER_DAY, DAY_MS).ok) return;

  const roomUrl = appUrl(`/m/${opts.briefingSlug}`);
  const confirmUrl = appUrl(`/m/${opts.briefingSlug}/confirm?token=${encodeURIComponent(row.token)}`);
  const about = opts.posterQuestion ? `"${opts.posterQuestion}"` : roomUrl;
  const { ok } = await sendEmail({
    to: opts.email.trim(),
    subject: "Konfirmasi email kamu · Diskusi Dakwah-Lens",
    text:
      `Assalamu'alaikum,\n\n` +
      `Alamat email ini diisi di ruang diskusi Dakwah-Lens supaya dikabari kalau admin membalas.\n` +
      `Diskusi: ${about}\n\n` +
      `Kalau itu kamu, buka link ini lalu tekan tombolnya:\n${confirmUrl}\n\n` +
      `Kalau bukan kamu, abaikan saja email ini. Kami tidak akan mengirim kabar apa pun, dan alamat ini kami hapus setelah ${CONFIRM_DAYS} hari.\n`,
    html: renderEmail({
      greeting: "Assalamu'alaikum,",
      heading: "Mau dikabari kalau admin membalas?",
      paragraphs: [
        "Alamat email ini diisi di ruang diskusi Dakwah-Lens supaya dikabari kalau admin membalas.",
        `Diskusi: <em>${escapeHtml(about)}</em>`,
        "Kalau itu kamu, tekan tombol di bawah.",
      ],
      cta: { label: "Ya, kabari saya", url: confirmUrl },
      footnote: `Kalau bukan kamu, abaikan saja email ini. Kami tidak akan mengirim kabar apa pun, dan alamat ini kami hapus setelah ${CONFIRM_DAYS} hari.`,
      footerTagline: "Dakwah-Lens · diskusi mahasiswa",
    }),
  });
  // Not marked when the mail could not be sent, so the next comment tries again.
  if (ok) await db.update(subs).set({ confirmSentAt: new Date() }).where(eq(subs.id, row.id));
}

/** The button of the confirmation mail. False for an unknown link and for one older than a week. */
export async function confirmRoomSubscription(
  briefingSlug: string,
  token: string,
): Promise<{ ok: boolean }> {
  if (!token || token.length < 8 || token.length > 128) return { ok: false };
  const { mahasiswaSubscribers: subs } = schema;
  const [row] = await db
    .select({
      id: subs.id,
      confirmedAt: subs.confirmedAt,
      confirmSentAt: subs.confirmSentAt,
      unsubscribedAt: subs.unsubscribedAt,
    })
    .from(subs)
    .where(and(eq(subs.briefingSlug, briefingSlug), eq(subs.unsubscribeToken, token)))
    .limit(1);
  if (!row) return { ok: false };
  if (row.confirmedAt && !row.unsubscribedAt) return { ok: true };
  if (!row.confirmSentAt || Date.now() - row.confirmSentAt.getTime() > CONFIRM_DAYS * DAY_MS) {
    return { ok: false };
  }
  await db
    .update(subs)
    .set({ confirmedAt: new Date(), unsubscribedAt: null })
    .where(eq(subs.id, row.id));
  return { ok: true };
}
