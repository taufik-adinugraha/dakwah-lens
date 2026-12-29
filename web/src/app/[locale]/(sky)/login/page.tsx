import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { auth } from "@/auth";
import { LoginView } from "@/sky/pages/login/View";

export async function generateMetadata({ params }: PageProps<"/[locale]/login">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Auth" });
  return { title: t("page_title_signin") };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/login">) {
  const { locale } = await params;
  const given = await searchParams;
  setRequestLocale(locale);
  const session = await auth();

  const asked = new URLSearchParams();
  for (const [name, value] of Object.entries(given)) if (typeof value === "string") asked.set(name, value);

  return (
    <LoginView
      asked={asked.toString()}
      googleEnabled={!!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET}
      signedIn={!!session?.user}
    />
  );
}
