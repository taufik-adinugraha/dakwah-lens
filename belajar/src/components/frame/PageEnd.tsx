import { useLocale, useTranslations } from "next-intl";

import { FooterDisclaimer } from "@/components/FooterDisclaimer";
import { Link } from "@/i18n/navigation";
import { mainSiteHref } from "@/lib/mainSite";
import { conceptIndexHref, creditsHref } from "@/lib/routes";

/**
 * The end of every page, above the site's foot, as on Belajar's front page: the mandatory label (AGENTS.md:
 * always visible, never folded away; Ilmu Waris has its own, FooterDisclaimer), and the doors that stood in
 * the old header's menu and foot. The bridge to the main site is counted (lib/mainSite.ts).
 */
export function PageEnd() {
  const t = useTranslations("Footer");
  const app = useTranslations("App");
  const front = useTranslations("Front");
  const track = useTranslations("Track");
  const locale = useLocale();
  return (
    <section className="ujung" aria-label={front("more")} data-page-end="">
      <p className="jaga">
        <FooterDisclaimer module={t("disclaimer")} waris={track("footer_disclaimer")} />
      </p>
      <p className="pintu" data-print-hide="">
        <Link className="taut" href={conceptIndexHref()}>
          {app("nav_concepts")}
        </Link>
        <Link className="taut" href={creditsHref()}>
          {t("credits")}
        </Link>
        <a className="taut" href={mainSiteHref(locale, "home", "footer")} data-main-site="footer">
          {front("bridge")}
        </a>
      </p>
    </section>
  );
}
