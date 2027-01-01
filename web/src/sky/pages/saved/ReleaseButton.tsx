"use client";

import { useActionState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";

import { releaseSaved, type Released } from "@/app/[locale]/(sky)/saved/actions";

import { Sign } from "../kitab/Sign";

/**
 * Lets a saved item go, and the next press puts it back. What the server answers is told to the page's script
 * (`simpanan`), which moves the ribbon. Works without scripts too, as a plain form: the item is then gone from the list.
 */
export function ReleaseButton({ id, name }: { id: string; name: string }) {
  const t = useTranslations("SavedBook");
  const first: Released = { saved: true };
  const [state, act] = useActionState(releaseSaved, first);
  const form = useRef<HTMLFormElement>(null);
  const known = useRef(state);
  useEffect(() => {
    if (known.current === state) return;
    known.current = state;
    form.current?.dispatchEvent(new CustomEvent("simpanan", { bubbles: true, detail: state }));
  }, [state]);
  return (
    <form action={act} ref={form}>
      <input type="hidden" name="id" value={id} />
      {!state.saved && state.undo && <input type="hidden" name="undo" value={state.undo} />}
      <button type="submit" aria-label={t(state.saved ? "release_name" : "put_back_name", { name })}>
        <Sign name="release" />
        <span>{t(state.saved ? "release" : "put_back")}</span>
      </button>
      {state.failed && <span role="status">{t(state.failed === "signed_out" ? "signed_out_now" : "failed")}</span>}
    </form>
  );
}
