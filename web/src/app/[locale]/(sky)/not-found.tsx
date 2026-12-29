import { useTranslations } from "next-intl";

import { SkyLink } from "@/sky/SkyLink";
import { SkyScript } from "@/sky/SkyScript";

/** A page in the new look that isn't there (a briefing or a room that is gone). An address without any
 *  page still ends in `(classic)/[...slug]`. */
export default function NotFound() {
  const t = useTranslations("Errors");
  return (
    <>
      <section id="awal" aria-labelledby="judul">
        <h1 className="gelar" id="judul">
          {t("notfound_title")}
        </h1>
        <p className="kecil-k">{t("notfound_body")}</p>
        <p>
          <SkyLink className="tombol" href="/briefings">
            {t("notfound_cta_insights")}
          </SkyLink>
        </p>
      </section>
      <div className="jeda" aria-hidden="true" />
      <SkyScript />
    </>
  );
}
