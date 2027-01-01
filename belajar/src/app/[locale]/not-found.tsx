import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { hubHref } from "@/lib/routes";
import { Kite } from "@/sky/pages/lost/Kite";

/**
 * The module's own 404, inside the locale layout, with the kite of the website's lost page.
 * `data-not-found` marks it for the CI checks
 * (scripts/ci/surahs-smoke.mjs, screenshots.mjs): Next sends this boundary's page in the RSC
 * payload rather than the server HTML, so a smoke check on the HTML cannot read its title as
 * visible text (and the title is in the next-intl messages payload of every page anyway), but
 * it can find this attribute, which no message carries (CI 2026-10-11).
 */
export default async function NotFound() {
  const t = await getTranslations("NotFound");
  return (
    <div data-not-found="" className="kolom-h pt-[calc(var(--atas)+3vh)] pb-8 text-center [--kolom:36rem] [text-shadow:var(--teduh)] [&>svg]:mx-auto [&>svg]:h-56 [&>svg]:w-auto [&>svg]:max-w-full sm:[&>svg]:h-72 low:[&>svg]:h-40">
      <Kite />
      <h1 className="mt-6 font-display text-3xl font-medium">{t("title")}</h1>
      <p className="mt-3 text-lg">{t("body")}</p>
      <Link href={hubHref()} prefetch={false} className="btn-primary mt-8 w-full sm:w-auto">
        {t("cta")}
      </Link>
    </div>
  );
}
