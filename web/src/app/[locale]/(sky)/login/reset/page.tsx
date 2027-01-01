import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ResetView } from "@/sky/pages/reset/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/login/reset">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth" });
  return { title: t("reset_page_title") };
}

export default async function ResetPasswordPage({
  params,
  searchParams,
}: PageProps<"/[locale]/login/reset">) {
  const { locale } = await params;
  const { email, token } = await searchParams;
  setRequestLocale(locale);
  return (
    <ResetView
      email={typeof email === "string" ? email : ""}
      token={typeof token === "string" ? token : ""}
    />
  );
}
