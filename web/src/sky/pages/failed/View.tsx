"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import { Quiet } from "@/sky/Quiet";
import { SkyLink } from "@/sky/SkyLink";
import { skyScript } from "@/sky/SkyScript";

import { start } from "../login/quiet";

const FailedScript = skyScript(start);

/** A page that failed while it was being made or drawn: the lantern is out. Trying again lights it. `code` is the one
 *  in the server's log. */
export function FailedView({ code }: { code?: string }) {
  const t = useTranslations("Errors");
  const [lit, setLit] = useState(false);

  // The page is asked for anew: drawing it again from what has arrived would only fail again.
  const again = () => {
    setLit(true);
    window.setTimeout(() => window.location.reload(), 500);
  };
  const us = (words: ReactNode) => <SkyLink href="/contact">{words}</SkyLink>;
  return (
    <>
      <Quiet>
        <div className={lit ? "lentera-s nyala" : "lentera-s"} aria-hidden="true">
          <i />
          <img src="/langit/lentera-padam.webp" width={258} height={420} alt="" />
          <img src="/langit/lentera-kuning.webp" width={258} height={420} alt="" />
        </div>
        <h1 className="gelar" id="judul">
          {t.rich("failed_title", { b: (words) => <b className="rona">{words}</b> })}
        </h1>
        <p>
          {code
            ? t.rich("failed_line", { us, code: () => <span className="kode">{code}</span> })
            : t.rich("failed_line_plain", { us })}
        </p>
        <button type="button" className="tombol" onClick={again} disabled={lit}>
          {t("error_cta_retry")}
        </button>
      </Quiet>
      <FailedScript />
    </>
  );
}
