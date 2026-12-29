"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";
import { SkyScript } from "@/sky/SkyScript";

/** A page in the new look that failed while it was being made or drawn: say so, try again, or go on. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("Errors");

  // The code under the text is the one in the server's log.
  useEffect(() => {
    console.error("Page error boundary:", error);
  }, [error]);

  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t("error_title")}
        </h1>
        <p className="kecil-k">{t("error_body")}</p>
        {error.digest && (
          <p className="kecil-k">
            {t("error_digest_label")}: {error.digest}
          </p>
        )}
        <p>
          <button type="button" className="tombol" onClick={reset}>
            {t("error_cta_retry")}
          </button>
        </p>
        <p>
          <SkyLink href="/briefings">{t("error_cta_insights")}</SkyLink>
        </p>
      </section>
      <div className="jeda" aria-hidden="true" />
      <SkyScript />
    </>
  );
}
