"use client";

import { type ComponentProps, useEffect } from "react";

import { backToPlace, thenLoadAgain } from "@/lib/load-again";

/**
 * The `<form>` of a server action that changes a list in /admin: once the server has it, the page is loaded again.
 *
 * `revalidatePath` in the action should be enough to show the new list. In Next 16.2 it sometimes isn't: the entry is
 * saved and the answer arrives, but the page never shows it (vercel/next.js#98303, found by the design walk of
 * 31 December 2026 in 5 of 10 tries). Whoever then presses again enters the same gift twice, or switches back what they
 * had just switched. Next 16.3 is said to have it repaired; then this can go.
 */
export function SentForm({
  action,
  ...rest
}: Omit<ComponentProps<"form">, "action"> & { action: (data: FormData) => Promise<unknown> }) {
  useEffect(backToPlace, []);
  return <form {...rest} action={thenLoadAgain(action)} />;
}
