import { ForestWash } from "@/components/ForestWash";
import { redirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckCircle2, MailX } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { verifyEmailAction } from "@/app/[locale]/(classic)/login/actions";

/**
 * Click-through from the verification email.
 *
 * Reads `?email=&token=` and consumes the token. On success → redirects
 * to `/login?verified=1`. On failure → renders a small error page with a
 * link to resend.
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
  const t = await getTranslations({ locale, namespace: "Auth" });

  const email = typeof sp.email === "string" ? sp.email : "";
  const token = typeof sp.token === "string" ? sp.token : "";

  if (!email || !token) {
    return <FailureCard message={t("verify_invalid_link")} email={email} t={t} />;
  }

  const result = await verifyEmailAction(email, token);
  if (result.ok) {
    redirect(`/login?verified=1&email=${encodeURIComponent(email)}`);
  }

  return <FailureCard message={t("verify_expired_or_used")} email={email} t={t} />;
}

function FailureCard({
  message,
  email,
  t,
}: {
  message: string;
  email: string;
  t: Awaited<ReturnType<typeof getTranslations<"Auth">>>;
}) {
  return (
    <section className="relative isolate mx-auto flex max-w-md flex-col items-center justify-center px-4 py-24 text-center">
      <ForestWash />
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-rose-100">
        <MailX className="h-6 w-6" />
      </span>
      <h1 className="mt-4 text-balance text-xl font-bold text-ink">
        {t("verify_failed_title")}
      </h1>
      <p className="mt-2 text-pretty text-sm text-ink-muted">{message}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <Link
          href={`/login?resend=1${email ? `&email=${encodeURIComponent(email)}` : ""}`}
          className="inline-flex h-9 items-center rounded-full bg-forest px-4 text-sm font-semibold text-paper hover:bg-forest-hover"
        >
          {t("verify_resend_cta")}
        </Link>
        <Link
          href="/login"
          className="inline-flex h-9 items-center rounded-full border border-hairline bg-white px-4 text-sm font-medium text-ink-muted hover:bg-paper-deep"
        >
          {t("verify_back_to_login")}
        </Link>
      </div>
      <CheckCircle2 className="hidden" />
    </section>
  );
}
