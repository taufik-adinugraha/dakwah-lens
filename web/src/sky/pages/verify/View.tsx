import type { ReactNode } from "react";
import { useTranslations } from "next-intl";

import { Quiet } from "@/sky/Quiet";
import { SkyLink } from "@/sky/SkyLink";

import { Envelope } from "../login/Envelope";

import { VerifyScript } from "./VerifyScript";

/**
 * `/auth/verify`, only when the link of the verification mail didn't work (one that did leads straight
 * on to `/login?verified=1`). `broken`: the address or the token is missing from the link.
 */
export function VerifyView({ email, broken = false }: { email: string; broken?: boolean }) {
  const t = useTranslations("Auth");
  const login = (words: ReactNode) => <SkyLink href="/login">{words}</SkyLink>;
  return (
    <>
      <Quiet>
        <Envelope look="pudar" />
        <h1 className="gelar" id="judul">
          {t.rich(broken ? "broken_title" : "expired_title", {
            b: (words) => <b className="rona">{words}</b>,
          })}
        </h1>
        {!broken && <p>{t.rich("expired_line", { in: login })}</p>}
        <SkyLink
          className="tombol"
          href={`/login?resend=1${email ? `&email=${encodeURIComponent(email)}` : ""}`}
        >
          {t("send_new_link")}
        </SkyLink>
        <SkyLink className="tenang" href="/login">
          {t("verify_back_to_login")}
        </SkyLink>
      </Quiet>
      <VerifyScript />
    </>
  );
}
