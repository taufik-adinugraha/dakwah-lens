import type { ReactNode } from "react";
import { NextIntlClientProvider, type Messages } from "next-intl";
import { getMessages } from "next-intl/server";

/** What the client components of the frame, the error page and the way back say. */
const FRAME = ["App", "Nav", "Deploy", "Errors", "Sky"] as const;

function pick(messages: Messages, names: readonly string[]): Messages {
  return Object.fromEntries(Object.entries(messages).filter(([name]) => names.includes(name)));
}

/** All texts of the site are 150 kB, and what a client component may need is sent along with every
 *  page: so the sky pages send only what the frame needs. */
export async function frameMessages(): Promise<Messages> {
  return pick(await getMessages(), FRAME);
}

/**
 * Around a client component of a page that uses texts itself (`useTranslations` in a "use client"
 * file): <WithMessages names={["Discussion"]}>…</WithMessages>. Server components need nothing.
 */
export async function WithMessages({ names, children }: { names: readonly string[]; children: ReactNode }) {
  const messages = pick(await getMessages(), [...FRAME, ...names]);
  return <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>;
}
