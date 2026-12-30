"use client";

import {
  type FormEvent,
  type InputHTMLAttributes,
  type MouseEvent,
  type ReactNode,
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { useTranslations } from "next-intl";

import {
  forgotPasswordAction,
  googleSignInAction,
  resendVerificationAction,
  signinAction,
  signupAction,
} from "@/app/[locale]/(sky)/login/actions";
import { sendPlainly } from "@/app/[locale]/(sky)/login/plain";
import { failureKey } from "@/lib/form-failure";
import { Quiet } from "@/sky/Quiet";
import { SkyLink } from "@/sky/SkyLink";

import { Envelope } from "./Envelope";
import { Gate, SavedEverywhere } from "./Gate";
import { GoogleMark } from "./GoogleMark";
import { goOnTo, loginAddress, type Mode, modeOf } from "./mode";
import { Padlock, PASSWORD_MIN } from "./Padlock";

type Words = Parameters<ReturnType<typeof useTranslations<"Auth">>>[0];
/** `field`: said beside that field. `google`: Google sent the reader back, said at the top. */
type Fault = { field?: string; google?: boolean; key: string };

/** Errors a new verification link gets someone out of. */
const RESEND_HELPS = ["error_email_unverified", "error_email_taken"];

/** What a field says when the browser finds it empty or wrong. */
const FAULT: Record<string, Words> = {
  name: "error_name_required",
  email: "error_invalid_email",
  password: "error_password_short",
};
const EMPTY: Record<string, Words> = {
  email: "error_email_required",
  password: "error_password_required",
};

/** What Google's side of a sign-in sends back in `?error=`: this one says that the address already has an
 *  account with a password. */
const NOT_LINKED = "OAuthAccountNotLinked";

/**
 * Signing in, a new account, a lost password, a new verification link: one address, four things to do.
 * The first two stand in the gate of light, the other two are a quiet page of their own. The change is
 * made here, so what was typed stays; the browser's way back works, and without JavaScript every link
 * is an address and every form is sent the plain way.
 */
export function Doors({ asked, googleEnabled }: { asked: string; googleEnabled: boolean }) {
  const [from, setFrom] = useState(asked);
  const ask = new URLSearchParams(from);
  const mode = modeOf(ask);

  const [answer, plainly] = useActionState(sendPlainly, null);
  const [email, setEmail] = useState(answer?.email ?? ask.get("email") ?? "");
  const [sent, setSent] = useState<Mode | null>(
    answer && !answer.error && answer.mode !== "reset" ? answer.mode : null,
  );
  const [fault, setFault] = useState<Fault | null>(answer?.error ? { key: answer.error } : googleFault(ask));
  const [isPending, startTransition] = useTransition();
  const scene = useRef<HTMLDivElement>(null);
  const done = sent === mode;

  // The browser's own way back and forth between them.
  useEffect(() => {
    const back = () => {
      setFrom(window.location.search.slice(1));
      setSent(null);
      setFault(null);
    };
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  // Another scene: from its top, with the cursor in the first empty field, or its title read out.
  const shown = `${mode}${done ? " done" : ""}`;
  const before = useRef(shown);
  useEffect(() => {
    if (before.current === shown) return;
    const inGate = [before.current, shown].every((s) => s === "signin" || s === "signup");
    before.current = shown;
    if (!inGate) window.scrollTo(0, 0);
    else {
      // The link stands at the lower end of the gate, and the other form begins at its upper end.
      const head = scene.current?.querySelector(".pintu > .gelar");
      const top = head?.getBoundingClientRect().top ?? 0;
      if (top < 0 || top > window.innerHeight / 2) head?.scrollIntoView();
    }
    const fields = scene.current?.querySelectorAll<HTMLInputElement>("input:not([type=hidden])") ?? [];
    const to = [...fields].find((f) => !f.value) ?? scene.current?.querySelector<HTMLElement>("#judul");
    to?.focus({ preventScroll: true });
  }, [shown]);

  function go(next: Mode, typed = email) {
    const to = loginAddress(next, ask);
    setEmail(typed);
    setSent(null);
    setFault(null);
    setFrom(to.split("?")[1] ?? "");
    window.history.pushState(
      null,
      "",
      window.location.pathname + (to.split("?")[1] ? `?${to.split("?")[1]}` : ""),
    );
  }

  function setError(key: string) {
    setFault({ key });
  }

  function send(what: Mode, form: FormData) {
    setFault(null);
    setSent(null);
    setEmail(String(form.get("email") ?? "").trim());
    startTransition(async () => {
      try {
        const actions = {
          signin: signinAction,
          signup: signupAction,
          forgot: forgotPasswordAction,
          resend: resendVerificationAction,
        };
        const result = await actions[what](form);
        if (result?.ok === false) setError(result.error);
        else if (result) setSent(what);
      } catch (err) {
        setError(failureKey(err));
      }
    });
  }

  /** A link to another scene: an address, taken here with what is in the email field. */
  const way = (next: Mode) => ({
    href: loginAddress(next, ask),
    onClick: (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      go(next, scene.current?.querySelector<HTMLInputElement>("#email")?.value.trim() || email);
    },
  });

  const shared = {
    mode,
    email,
    fault,
    isPending,
    callbackUrl: ask.get("callbackUrl"),
    plainly,
    way,
    send: (form: FormData) => send(mode, form),
    resend: (form: FormData) => {
      go("resend", String(form.get("email") ?? "").trim());
      send("resend", form);
    },
    setFault,
  };

  return (
    <div className="adegan" ref={scene}>
      {mode === "signin" || (mode === "signup" && !done) ? (
        <GateScene {...shared} ask={ask} googleEnabled={googleEnabled} />
      ) : mode === "signup" ? (
        <CheckEmail email={email} way={way} />
      ) : done ? (
        <Sent {...shared} again={() => setSent(null)} />
      ) : (
        <AskEmail {...shared} />
      )}
    </div>
  );
}

/** Google's side came back without a sign-in: say why. */
function googleFault(ask: URLSearchParams): Fault | null {
  const error = ask.get("error");
  return error
    ? { google: true, key: error === NOT_LINKED ? "error_google_not_linked" : "error_google_failed" }
    : null;
}

type Scene = {
  mode: Mode;
  email: string;
  fault: Fault | null;
  isPending: boolean;
  callbackUrl: string | null;
  plainly: (form: FormData) => void;
  way: (next: Mode) => { href: string; onClick: (e: MouseEvent) => void };
  send: (form: FormData) => void;
  resend: (form: FormData) => void;
  setFault: (fault: Fault | null) => void;
};

const bold = { b: (words: ReactNode) => <b className="rona">{words}</b> };

function GateScene({
  ask,
  googleEnabled,
  ...scene
}: Scene & { ask: URLSearchParams; googleEnabled: boolean }) {
  const t = useTranslations("Auth");
  const { mode, email, callbackUrl, way, fault } = scene;
  const signup = mode === "signup";
  const fields = signup ? 3 : 2;
  const [filled, setFilled] = useState(email ? 1 : 0);
  const verified = ask.get("verified") === "1" && !signup;

  /** The fuller the form, the brighter the gate. */
  function count(e: FormEvent<HTMLFormElement>) {
    const inputs = [...e.currentTarget.querySelectorAll<HTMLInputElement>(".isian input")];
    setFilled(inputs.filter((i) => i.value.trim()).length);
  }

  return (
    <>
      <section id="awal" className={fault?.google ? "ambang ditolak" : "ambang"} aria-labelledby="judul">
        <div className="kiri-m">
          {verified ? (
            <div className="sudah">
              <Envelope look="buka" />
              <h1 className="gelar" id="judul">
                {t.rich("verified_title", bold)}
              </h1>
              <p className="gratis" role="status">
                {t("verified_line")}
              </p>
            </div>
          ) : (
            <>
              <h1 className="gelar" id="judul">
                {t.rich("why_title", bold)}
              </h1>
              <div className="satu-guna">
                <SavedEverywhere />
                <p>{t("why_line")}</p>
              </div>
              <p className="gratis">{t("why_free")}</p>
            </>
          )}
        </div>
        <Gate full={Math.min(1, filled / fields)}>
          <div className="pintu">
            <h2 className="gelar">{t(signup ? "page_title_signup" : "page_title_signin")}</h2>
            {signup ? (
              <p className="pengantar">{t("intro_signup")}</p>
            ) : (
              ask.get("reason") === "bookmark" && <p className="pengantar">{t("redirect_reason_bookmark")}</p>
            )}
            {fault?.google && <Trouble {...scene} />}
            {googleEnabled && (
              <>
                <form action={googleSignInAction}>
                  <input type="hidden" name="callbackUrl" value={goOnTo(callbackUrl)} />
                  <button type="submit" className="google">
                    <GoogleMark />
                    <span>{t("google_button")}</span>
                  </button>
                </form>
                <p className="atau">{t("divider")}</p>
              </>
            )}
            <Form {...scene} onInput={count}>
              {(field, wrong) => (
                <>
                  {signup && (
                    <Line
                      label={t("field_name")}
                      wrong={wrong("name")}
                      {...field("name")}
                      required
                      maxLength={120}
                      autoComplete="name"
                    />
                  )}
                  <Line
                    label={t("field_email")}
                    wrong={wrong("email")}
                    {...field("email")}
                    {...EMAIL}
                    defaultValue={email}
                  />
                  <Line
                    label={t("field_password")}
                    wrong={wrong("password")}
                    note={signup && t("field_password_hint")}
                    {...field("password")}
                    type="password"
                    required
                    minLength={signup ? PASSWORD_MIN : 1}
                    maxLength={256}
                    autoComplete={signup ? "new-password" : "current-password"}
                  />
                  {!fault?.google && !fault?.field && <Trouble {...scene} />}
                  <Submit pending={scene.isPending}>{t(signup ? "submit_signup" : "submit_signin")}</Submit>
                </>
              )}
            </Form>
            {signup && (
              <p className="setuju">
                {t.rich("signup_terms_notice", {
                  terms: (words) => (
                    <SkyLink href="/terms" target="_blank">
                      {words}
                    </SkyLink>
                  ),
                  privacy: (words) => (
                    <SkyLink href="/privacy" target="_blank">
                      {words}
                    </SkyLink>
                  ),
                })}
              </p>
            )}
            <p className="ganti">
              {t(signup ? "footer_signup_prompt" : "footer_signin_prompt")}{" "}
              <SkyLink {...way(signup ? "signin" : "signup")}>
                {t(signup ? "footer_signup_link" : "footer_signin_link")}
              </SkyLink>
            </p>
            {!signup && (
              <p className="dua-lupa">
                <SkyLink {...way("forgot")}>{t("forgot_link")}</SkyLink>
                <SkyLink {...way("resend")}>{t("resend_link")}</SkyLink>
              </p>
            )}
          </div>
        </Gate>
      </section>
      <div className="jeda" aria-hidden="true" />
    </>
  );
}

const EMAIL = {
  type: "email",
  inputMode: "email",
  autoComplete: "email",
  required: true,
  maxLength: 254,
} as const;

/** A lost password, or a new verification link: only the address is asked. */
function AskEmail(scene: Scene) {
  const t = useTranslations("Auth");
  const forgot = scene.mode === "forgot";
  return (
    <Quiet>
      {forgot ? <Padlock look="mati" /> : <Envelope />}
      <h1 className="gelar" id="judul" tabIndex={-1}>
        {t.rich(forgot ? "forgot_title" : "resend_title", bold)}
      </h1>
      <Form {...scene}>
        {(field) => (
          <>
            <p className="isian-s">
              <label htmlFor="email">{t(forgot ? "forgot_field" : "resend_field")}</label>
              <input {...field("email")} {...EMAIL} defaultValue={scene.email} />
            </p>
            <Trouble {...scene} quiet />
            <Submit pending={scene.isPending}>{t("send_link")}</Submit>
          </>
        )}
      </Form>
      <SkyLink className="tenang" {...scene.way("signin")}>
        {t("verify_back_to_login")}
      </SkyLink>
    </Quiet>
  );
}

/** The link is on its way, if the address has an account: nobody is told whether it has. */
function Sent({ mode, email, way, again }: Scene & { again: () => void }) {
  const t = useTranslations("Auth");
  const forgot = mode === "forgot";
  return (
    <Quiet>
      {forgot ? <Padlock look="mati" /> : <Envelope look="terbang" />}
      <h1 className="gelar" id="judul" tabIndex={-1}>
        {t.rich("check_title", bold)}
      </h1>
      <p role="status">
        {t.rich(forgot ? "forgot_sent_line" : "resend_sent_line", {
          email,
          mail: address,
          in: (words) => <SkyLink {...way("signin")}>{words}</SkyLink>,
        })}
      </p>
      <button type="button" className="tenang" onClick={again}>
        {t(forgot ? "change_email" : "resend_again")}
      </button>
      <SkyLink className="tenang" {...way("signin")}>
        {t("verify_back_to_login")}
      </SkyLink>
    </Quiet>
  );
}

const address = (words: ReactNode) => <span className="alamat">{words}</span>;

/** The account is there and waits for its address to be confirmed. */
function CheckEmail({ email, way }: { email: string; way: Scene["way"] }) {
  const t = useTranslations("Auth");
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function resend() {
    if (resent || isPending) return;
    const form = new FormData();
    form.set("email", email);
    setError(null);
    startTransition(async () => {
      try {
        const result = await resendVerificationAction(form);
        if (result.ok) setResent(true);
        else setError(result.error);
      } catch (err) {
        setError(failureKey(err));
      }
    });
  }

  return (
    <Quiet>
      <Envelope look="terbang" />
      <h1 className="gelar" id="judul" tabIndex={-1}>
        {t.rich("check_title", bold)}
      </h1>
      <p>{t.rich("verify_sent_line", { email, mail: address })}</p>
      <p className="salah-s" role="status">
        {error ? t(error as Words) : resent && t("verify_resent")}
      </p>
      <button
        type="button"
        className="tombol"
        onClick={resend}
        aria-disabled={resent || isPending || undefined}
      >
        {t(isPending ? "verify_resending" : "resend_again")}
      </button>
      <SkyLink className="tenang" {...way("signin")}>
        {t("verify_back_to_login")}
      </SkyLink>
    </Quiet>
  );
}

/** The form itself: our own sentence instead of the browser's bubble, the first wrong field has the cursor. */
function Form({
  mode,
  callbackUrl,
  plainly,
  send,
  fault,
  setFault,
  onInput,
  children,
}: Scene & {
  onInput?: (e: FormEvent<HTMLFormElement>) => void;
  /** `wrong`: what is said beside a field. */
  children: (
    field: (name: string) => InputHTMLAttributes<HTMLInputElement>,
    wrong: (name: string) => string | undefined,
  ) => ReactNode;
}) {
  const t = useTranslations("Auth");
  function wrong(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const field = e.target as HTMLInputElement;
    if (field !== e.currentTarget.querySelector(":invalid")) return;
    const key = (field.validity.valueMissing && EMPTY[field.name]) || FAULT[field.name] || "error_generic";
    setFault({ field: field.name, key });
    field.focus({ preventScroll: true });
    field.closest("p")?.scrollIntoView({ block: "center" });
  }
  return (
    <form
      action={plainly}
      onSubmit={(e) => {
        e.preventDefault();
        send(new FormData(e.currentTarget));
      }}
      onInvalidCapture={wrong}
      onInput={(e) => {
        if (fault?.field) setFault(null);
        onInput?.(e);
      }}
    >
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="callbackUrl" value={goOnTo(callbackUrl)} />
      {children(
        (name) => ({
          id: name,
          name,
          "aria-invalid": fault?.field === name || undefined,
          "aria-describedby": fault?.field === name ? "salah" : undefined,
        }),
        (name) => (fault?.field === name ? t(fault.key as Words) : undefined),
      )}
    </form>
  );
}

function Line({
  label,
  note,
  wrong,
  ...input
}: { label: string; note?: string | false; wrong?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <>
      <p className="isian">
        <label htmlFor={input.id}>
          {label}
          {note && <small> {note}</small>}
        </label>
        <input {...input} />
      </p>
      {wrong && (
        <p className="salah" id="salah" role="alert">
          {wrong}
        </p>
      )}
    </>
  );
}

/** What went wrong, and the one thing that helps when the account still waits for its mail. */
function Trouble({ fault, resend, quiet }: Scene & { quiet?: boolean }) {
  const t = useTranslations("Auth");
  return (
    <p className={quiet ? "salah-s" : "salah"} id="salah" role="alert">
      {fault && t(fault.key as Words)}
      {fault && RESEND_HELPS.includes(fault.key) && (
        <>
          {" "}
          <button
            type="button"
            onClick={(e) => e.currentTarget.form && resend(new FormData(e.currentTarget.form))}
          >
            {t("verify_resend_cta")}
          </button>
        </>
      )}
    </p>
  );
}

function Submit({ pending, children }: { pending: boolean; children: string }) {
  const t = useTranslations("Auth");
  return (
    <button className="tombol" type="submit" disabled={pending}>
      {pending ? t("submit_loading") : children}
    </button>
  );
}
