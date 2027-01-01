import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { peekUnsubscribeToken } from "@/lib/notify-subscribers";
import { RoomMailView } from "@/sky/pages/room-mail/View";

import { confirmUnsubscribeAction } from "./actions";

/** The link at the end of every mail about a room. Whether a link is wrong or was used already, it says the same. */
type Props = PageProps<"/[locale]/m/[id]/unsubscribe">;

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Discussion" });
  return { title: t("mail_title"), robots: { index: false, follow: false } };
}

export default async function UnsubscribePage({ params, searchParams }: Props) {
  const { id, locale } = await params;
  const { token, confirmed, failed } = await searchParams;
  setRequestLocale(locale);
  const known = confirmed !== "1" && failed !== "1" && typeof token === "string" && (await peekUnsubscribeToken(id, token));
  return (
    <RoomMailView
      about="stop"
      state={confirmed === "1" ? "done" : known ? "ask" : "unknown"}
      room={id}
      token={known ? String(token) : undefined}
      action={confirmUnsubscribeAction}
    />
  );
}
