"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

import { signOutAction } from "@/app/auth-actions";

import { SkyLink } from "../SkyLink";

export type Visitor = { email: string; name?: string | null; role: string };

/** Only for someone who is signed in: their name in the header, and behind it what belongs to them. */
export function Account({ visitor: { email, name, role } }: { visitor: Visitor }) {
  const t = useTranslations("Nav");
  const tSky = useTranslations("Sky");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      box.current?.querySelector("button")?.focus();
    };
    // Whoever scrolls has left it: the page runs on, the board does not come along.
    const from = window.scrollY;
    const away = () => {
      if (Math.abs(window.scrollY - from) > 60) setOpen(false);
    };
    window.addEventListener("scroll", away, { passive: true });
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("scroll", away);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const short = name ?? email.split("@")[0];
  const admin = role === "admin" || role === "superadmin";
  return (
    <div className="akun" ref={box}>
      <button type="button" aria-expanded={open} aria-controls="akun" onClick={() => setOpen((o) => !o)}>
        <span className="sr">{tSky("account")} </span>
        <span className="akun-nama">{short}</span>
      </button>
      <div className="akun-papan" id="akun" hidden={!open}>
        <p>
          {short}
          <small>{role === "user" ? email : `${email} · ${role}`}</small>
        </p>
        <SkyLink href="/dashboard">{t("dashboard")}</SkyLink>
        <SkyLink href="/saved">{t("saved")}</SkyLink>
        {admin && <SkyLink href="/admin/users">{tSky("admin")}</SkyLink>}
        {admin && <SkyLink href="/admin/rooms">{tSky("admin_rooms")}</SkyLink>}
        {role === "superadmin" && <SkyLink href="/admin/system">{tSky("admin_system")}</SkyLink>}
        <form action={signOutAction}>
          <button type="submit">{t("sign_out")}</button>
        </form>
      </div>
    </div>
  );
}
