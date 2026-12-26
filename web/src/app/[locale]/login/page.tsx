import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, Bookmark, TrendingUp } from "lucide-react";

import { Link } from "@/i18n/navigation";
import { ForestWash } from "@/components/ForestWash";
import { LoginForm } from "@/components/LoginForm";

const WHY = [
  { key: "save", Icon: Bookmark },
  { key: "progress", Icon: TrendingUp },
] as const;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth" });
  return { title: t("page_title_signin") };
}

export default async function LoginPage({
  params,
  searchParams,
}: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("Auth");
  const initialMode = sp.mode === "signup" ? "signup" : "signin";

  return (
    <section className="relative isolate flex flex-1 items-center overflow-hidden bg-paper py-8 font-body text-ink sm:py-12">
      <ForestWash />
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
        <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-muted hover:text-ink">
          <ArrowLeft aria-hidden className="h-3.5 w-3.5" />
          {t("back_home")}
        </Link>

        <div className="mt-3 grid items-center gap-x-16 gap-y-7 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_26rem]">
          {/* What an account is for (owner 2026-12-26: "how we explain what this login used for?").
              It claims only what an account does today: saved items follow the account; learning
              progress stays in the browser (lib/progress.ts), and the page says so. */}
          <div>
            <h1 className="text-balance font-display text-[clamp(1.875rem,4.5vw,3rem)] font-semibold leading-[1.1] tracking-[-0.018em]">
              {t("why_title")}
            </h1>
            <p className="mt-3 max-w-[34em] text-pretty text-ink-muted sm:text-[17px] sm:leading-relaxed">{t("why_open")}</p>
            <ul className="mt-5 max-w-[34em] space-y-4">
              {WHY.map(({ key, Icon }) => (
                <li key={key} className="flex gap-3.5">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest text-paper">
                    <Icon aria-hidden className="h-5 w-5" />
                  </span>
                  <span>
                    <strong className="block font-semibold">{t(`why_${key}_title`)}</strong>
                    <span className="block text-pretty text-[15px] leading-normal text-ink-muted">{t(`why_${key}_body`)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-hairline bg-white p-6 shadow-sm sm:p-8">
            <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-paper-deep" />}>
              <LoginForm
                initialMode={initialMode}
                googleEnabled={!!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET}
              />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}
