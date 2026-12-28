"use server";

import { redirect } from "next/navigation";

import { isRoomSlug } from "@/lib/discussion-room";
import { confirmRoomSubscription } from "@/lib/room-subscription";

/** The button on the confirmation page. The page itself changes nothing, because mail programs open
 *  links before a person does. */
export async function confirmSubscriptionAction(formData: FormData): Promise<void> {
  const slug = String(formData.get("slug") ?? "");
  const token = String(formData.get("token") ?? "");
  const { ok } = isRoomSlug(slug) ? await confirmRoomSubscription(slug, token) : { ok: false };
  redirect(`/m/${encodeURIComponent(slug)}/confirm?${ok ? "confirmed=1" : "failed=1"}`);
}
