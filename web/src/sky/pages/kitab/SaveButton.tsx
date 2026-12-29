"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";

import { savePassage } from "@/app/[locale]/(sky)/saved/actions";
import { SkyLink } from "@/sky/SkyLink";

import { Sign } from "./Sign";

/**
 * Keeps a passage in the reader's account, or lets it go. Only its number is sent: the server takes the
 * text from the database itself. Works without scripts too, as a plain form.
 */
export function SaveButton({ passage, saved }: { passage: string; saved: boolean }) {
  const t = useTranslations("KitabSave");
  const [state, act, busy] = useActionState(savePassage, { saved });
  if (state.failed === "signed_out") {
    return (
      <SkyLink className="masuk" href="/login?reason=bookmark&callbackUrl=/kitab">
        {t("sign_in")}
      </SkyLink>
    );
  }
  return (
    <form action={act}>
      <input type="hidden" name="passage" value={passage} />
      <button type="submit" aria-pressed={state.saved} aria-disabled={busy || undefined}>
        <Sign name="ribbon" />
        <span>{state.saved ? t("saved") : t("save")}</span>
      </button>
      {state.failed && <span role="status">{t("failed")}</span>}
    </form>
  );
}
