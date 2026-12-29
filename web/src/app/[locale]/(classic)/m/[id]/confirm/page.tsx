import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { peekUnsubscribeToken } from "@/lib/notify-subscribers";
import { confirmSubscriptionAction } from "./actions";

/**
 * Reached from the mail that lib/room-subscription.ts sends to an address typed under a comment.
 * Opening it only shows a button; pressing the button confirms the address.
 */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Props = {
  params: Promise<{ id: string; locale: string }>;
  searchParams: Promise<{ token?: string; confirmed?: string; failed?: string }>;
};

export default async function ConfirmSubscriptionPage({ params, searchParams }: Props) {
  const { id, locale } = await params;
  const { token, confirmed, failed } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("Discussion");

  const state =
    confirmed === "1"
      ? "done"
      : failed !== "1" && typeof token === "string" && (await peekUnsubscribeToken(id, token))
        ? "ask"
        : "unknown";

  return (
    <section className="mx-auto max-w-xl px-5 py-20 font-body text-ink sm:py-28">
      <h1 className="text-balance font-display text-3xl font-semibold leading-tight">{t(`confirm_${state}_title`)}</h1>
      <p className="mt-4 text-pretty leading-relaxed text-ink-muted">{t(`confirm_${state}_body`)}</p>
      {state === "ask" && (
        <form action={confirmSubscriptionAction} className="mt-8">
          <input type="hidden" name="slug" value={id} />
          <input type="hidden" name="token" value={token} />
          <button type="submit" className="min-h-11 bg-forest px-6 font-semibold text-paper hover:bg-forest-hover">
            {t("confirm_ask_button")}
          </button>
        </form>
      )}
      <p className="mt-8">
        <Link href={`/m/${id}`} className="text-forest underline underline-offset-4">
          {t("confirm_open_room")}
        </Link>
      </p>
    </section>
  );
}
