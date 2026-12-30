"use client";

import { type FormEvent, type InputHTMLAttributes, useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { sendContactForm, sendContactMessage } from "@/app/[locale]/(sky)/contact/actions";
import { failureKey } from "@/lib/form-failure";
import { SkyLink } from "@/sky/SkyLink";

type Words = Parameters<ReturnType<typeof useTranslations<"Contact">>>[0];

/** What a field says when the browser finds it empty or wrong. */
const FAULT: Record<string, Words> = {
  name: "error_name_required",
  email: "error_invalid_email",
  message: "error_message_too_short",
};
const EMPTY: Record<string, Words> = {
  email: "error_email_required",
  message: "error_message_required",
};

/**
 * The letter: written on the sheet itself. Only when the server has it does it fold into a paper plane
 * and fly (script.js, asked through the event "surat-terkirim"); without that script the answer is there
 * at once. When sending fails, the letter stays as it is with everything written on it.
 */
export function Letter() {
  const t = useTranslations("Contact");
  // Without JavaScript the form is sent the plain way, and the page comes back with the answer.
  const [answer, plainAction] = useActionState(sendContactForm, null);
  const [state, setState] = useState<"writing" | "sending" | "flying" | "arrived">(
    answer?.ok ? "arrived" : "writing",
  );
  const [fault, setFault] = useState<{ field?: string; key: string } | null>(
    answer?.ok === false ? { key: answer.error } : null,
  );
  const sheet = useRef<HTMLFormElement>(null);
  const arrived = useRef<HTMLDivElement>(null);
  const message = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state === "arrived") arrived.current?.focus({ preventScroll: true });
  }, [state]);

  function setError(key: string) {
    setFault({ key });
    setState("writing");
  }

  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state !== "writing") return;
    const form = new FormData(e.currentTarget);
    setFault(null);
    setState("sending");
    try {
      const r = await sendContactMessage(form);
      if (!r.ok) return setError(r.error);
    } catch (err) {
      setError(failureKey(err));
      return;
    }
    const flight = new CustomEvent("surat-terkirim", {
      cancelable: true,
      detail: { sheet: sheet.current, arrived: () => setState("arrived") },
    });
    // Taken by the script when somebody wants to see it fly.
    setState(document.dispatchEvent(flight) ? "arrived" : "flying");
  }

  /** Our own sentence beside the field instead of the browser's bubble; the first wrong field has the cursor. */
  function wrong(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const field = e.target as HTMLInputElement;
    if (field !== sheet.current?.querySelector(":invalid")) return;
    const key = (field.validity.valueMissing && EMPTY[field.name]) || FAULT[field.name] || "error_generic";
    setFault({ field: field.name, key });
    field.focus({ preventScroll: true });
    field.closest("p")?.scrollIntoView({ block: "center" });
  }

  function again() {
    setState("writing");
    if (message.current) message.current.value = "";
    window.setTimeout(() => message.current?.focus({ preventScroll: true }));
  }

  const gone = state === "flying" || state === "arrived";
  const field = (name: string) => ({
    id: name,
    name,
    "aria-invalid": fault?.field === name || undefined,
    "aria-describedby": fault?.field === name ? "salah-surat" : undefined,
  });
  /** What is wrong with a field, said below it. */
  const wrongWith = (name: string) => (fault?.field === name ? t(fault.key as Words) : undefined);
  return (
    <>
      <form
        className={gone ? "surat pergi" : "surat"}
        id="surat"
        ref={sheet}
        action={plainAction}
        onSubmit={send}
        onInvalidCapture={wrong}
        onInput={() => fault?.field && setFault(null)}
        inert={gone}
      >
        <Stamp />
        {/* Nobody sees this field, programs fill it in. */}
        <input type="text" name="_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" className="jebak" />
        <Line
          label={t("field_name")}
          wrong={wrongWith("name")}
          {...field("name")}
          required
          maxLength={120}
          autoComplete="name"
        />
        <Line
          label={t("field_email")}
          wrong={wrongWith("email")}
          {...field("email")}
          type="email"
          inputMode="email"
          required
          autoComplete="email"
        />
        <Line label={t("field_subject")} note={t("field_optional")} {...field("subject")} maxLength={200} />
        <p className="isian panjang">
          <label htmlFor="message">
            {t("field_message")} <small>{t("field_message_hint")}</small>
          </label>
          <textarea
            {...field("message")}
            ref={message}
            required
            minLength={10}
            maxLength={5000}
            rows={5}
            placeholder={t("field_message_placeholder")}
          />
        </p>
        {wrongWith("message") && <Wrong>{wrongWith("message")!}</Wrong>}
        <p className="salah" id={fault?.field ? undefined : "salah-surat"} role="alert">
          {fault && !fault.field && t(fault.key as Words)}
        </p>
        <div className="kirim-k">
          <button className="tombol" type="submit" aria-disabled={state === "sending" || undefined}>
            {state === "sending" ? t("submit_loading") : t("submit")}
          </button>
          <p className="janji">
            {t.rich("footer_note", { privacy: (words) => <SkyLink href="/privacy">{words}</SkyLink> })}
          </p>
        </div>
      </form>
      {state === "arrived" && (
        <div className="sampai" tabIndex={-1} ref={arrived}>
          <h2 className="gelar">{t("sent_title")}</h2>
          <p>{t("sent_body")}</p>
          <button type="button" className="lagi" onClick={again}>
            {t("write_again")}
          </button>
        </div>
      )}
    </>
  );
}

function Line({
  label,
  note,
  wrong,
  ...input
}: { label: string; note?: string; wrong?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <>
      <p className="isian">
        <label htmlFor={input.id}>
          {label}
          {note && <small> {note}</small>}
        </label>
        <input {...input} />
      </p>
      {wrong && <Wrong>{wrong}</Wrong>}
    </>
  );
}

const Wrong = ({ children }: { children: string }) => (
  <p className="salah" id="salah-surat" role="alert">
    {children}
  </p>
);

/** The stamp on the letter: how long an answer takes. */
function Stamp() {
  const t = useTranslations("Contact");
  return (
    <svg className="cap" viewBox="0 0 150 150" role="img" aria-label={t("stamp")}>
      <defs>
        <path id="l-atas" d="M75 75m-55 0a55 55 0 0 1 110 0" />
        <path id="l-bawah" d="M75 75m-64 0a64 64 0 0 0 128 0" />
      </defs>
      <circle cx="75" cy="75" r="70" />
      <circle cx="75" cy="75" r="46" />
      <text className="k">
        <textPath href="#l-atas" startOffset="50%" textAnchor="middle">
          {t("stamp_top")}
        </textPath>
      </text>
      <text x="75" y="98" textAnchor="middle" className="n">
        7
      </text>
      <text className="k">
        <textPath href="#l-bawah" startOffset="50%" textAnchor="middle">
          {t("stamp_bottom")}
        </textPath>
      </text>
    </svg>
  );
}
