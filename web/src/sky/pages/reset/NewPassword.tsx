"use client";

import {
  type FormEvent,
  type ReactNode,
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";

import { resetPasswordAction } from "@/app/[locale]/(sky)/login/actions";
import { sendPlainly } from "@/app/[locale]/(sky)/login/plain";
import { failureKey } from "@/lib/form-failure";
import { Quiet } from "@/sky/Quiet";
import { SkyLink } from "@/sky/SkyLink";

import { Padlock, PASSWORD_MIN } from "../login/Padlock";

type Words = Parameters<ReturnType<typeof useTranslations<"Auth">>>[0];

const bold = { b: (words: ReactNode) => <b className="rona">{words}</b> };

/** From the link in the reset mail: choose a new password. Each character lights a lamp on the padlock, with
 *  ten it opens. A link without its address or its token, or one that expired, leads to a new one. */
export function NewPassword({ email, token }: { email: string; token: string }) {
  const t = useTranslations("Auth");
  const [answer, plainly] = useActionState(sendPlainly, null);
  const [error, setError] = useState<string | null>(answer?.error ?? null);
  const [done, setDone] = useState(!!answer && !answer.error);
  const [length, setLength] = useState(0);
  const [isPending, startTransition] = useTransition();
  const title = useRef<HTMLHeadingElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const lock = useRef<HTMLDivElement>(null);
  const useless = !email || !token || error === "error_reset_invalid";

  useEffect(() => {
    if (done || error === "error_reset_invalid") title.current?.focus({ preventScroll: true });
  }, [done, error]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      try {
        const result = await resetPasswordAction(form);
        if (result.ok) setDone(true);
        else setError(result.error);
      } catch (err) {
        setError(failureKey(err));
      }
    });
  }

  /** Too short: the lock shakes its head and says how much is missing. */
  function wrong(e: FormEvent) {
    e.preventDefault();
    setError("short");
    field.current?.focus();
    lock.current?.firstElementChild?.animate?.(
      [0, -9, 9, -9, 9, 0].map((x) => ({ translate: `${x}px 0` })),
      { duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420 },
    );
  }

  if (useless && !done)
    return (
      <Quiet>
        <Padlock look="mati" />
        <h1 className="gelar" id="judul" tabIndex={-1} ref={title}>
          {t.rich("reset_invalid_title", bold)}
        </h1>
        <p>{t("reset_invalid_line")}</p>
        <SkyLink
          className="tombol"
          href={`/login?mode=forgot${email ? `&email=${encodeURIComponent(email)}` : ""}`}
        >
          {t("ask_new_link")}
        </SkyLink>
        <SkyLink className="tenang" href="/login">
          {t("verify_back_to_login")}
        </SkyLink>
      </Quiet>
    );

  if (done)
    return (
      <Quiet>
        <Padlock look="buka" />
        <h1 className="gelar" id="judul" tabIndex={-1} ref={title}>
          {t.rich("reset_done_title", bold)}
        </h1>
        <SkyLink className="tombol" href={`/login?email=${encodeURIComponent(email)}`}>
          {t("submit_signin")}
        </SkyLink>
      </Quiet>
    );

  const short = error === "short";
  return (
    <Quiet>
      <div className="wadah-gembok" ref={lock}>
        <Padlock look={length >= PASSWORD_MIN ? "buka" : ""} lit={length} />
      </div>
      <h1 className="gelar" id="judul">
        {t.rich("reset_title", bold)}
      </h1>
      <p className="untuk">
        {t.rich("reset_for", { email, mail: (words) => <span className="alamat">{words}</span> })}
      </p>
      <form action={plainly} onSubmit={onSubmit} onInvalidCapture={wrong}>
        <input type="hidden" name="mode" value="reset" />
        <input type="hidden" name="email" value={email} />
        <input type="hidden" name="token" value={token} />
        <p className="isian-s">
          <label htmlFor="password">{t("reset_field_password")}</label>
          <input
            id="password"
            name="password"
            type="password"
            ref={field}
            required
            minLength={PASSWORD_MIN}
            maxLength={256}
            autoComplete="new-password"
            aria-invalid={short || undefined}
            aria-describedby="petunjuk salah"
            onChange={(e) => {
              setLength([...e.target.value].length);
              if (short) setError(null);
            }}
          />
        </p>
        <p className="salah-s">
          {!error && length < PASSWORD_MIN && <span id="petunjuk">{t("reset_hint")}</span>}
          <span id="salah" role="alert">
            {short
              ? t(length ? "reset_missing" : "error_password_short", { n: PASSWORD_MIN - length })
              : error && t(error as Words)}
          </span>
        </p>
        <button className="tombol" type="submit" disabled={isPending}>
          {t(isPending ? "submit_loading" : "reset_submit")}
        </button>
      </form>
    </Quiet>
  );
}
