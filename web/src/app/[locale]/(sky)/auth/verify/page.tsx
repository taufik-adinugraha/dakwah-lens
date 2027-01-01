import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { verifyEmailAction } from "@/app/[locale]/(sky)/login/actions";
import { verifiedAddress } from "@/sky/pages/login/mode";
import { VerifyView } from "@/sky/pages/verify/View";

/**
 * Click-through from the verification email.
 *
 * Reads `?email=&token=` and consumes the token. On success → redirects
 * to `/login?verified=1`, with the page the account was made for. On failure → renders a small page that
 * leads to a new link.
 *
 * Why a real page instead of an API route: this is the most-visible link
 * we send to users, and a stray click should land somewhere reassuring,
 * not on a 500 or a raw JSON blob.
 */
export default async function VerifyEmailPage({
  params,
  searchParams,
}: PageProps<"/[locale]/auth/verify">) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const email = typeof sp.email === "string" ? sp.email : "";
  const token = typeof sp.token === "string" ? sp.token : "";

  if (!email || !token) {
    return <VerifyView email={email} broken />;
  }

  const result = await verifyEmailAction(email, token);
  if (result.ok) {
    redirect(verifiedAddress(email, typeof sp.callbackUrl === "string" ? sp.callbackUrl : null));
  }

  // Expired, or used before: `/login?resend=1` sends a new one.
  return <VerifyView email={email} />;
}
