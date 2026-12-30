import { getTranslations } from "next-intl/server";

import { Link } from "@/i18n/navigation";
import { kosakataHref, kosakataPathHref } from "@/lib/routes";

/**
 * The learning path and the list, as two ways into the same words. The path comes first because it is
 * where the section opens (operator 2026-11-03: "set belajar bertahap as first/default tab";
 * src/proxy.ts sends /kosakata there). The list's tab names its first page, since /kosakata itself is
 * the path. The one it is on is a piece of white glass (operator 2026-11-03: "people easily overlook them"):
 * chip-link in globals.css, its look set by aria-current.
 */
export async function KosakataTabs({ current }: { current: "all" | "path" }) {
  const t = await getTranslations("KosakataPath");
  return (
    <nav aria-label={t("tabs_label")} data-kosakata-tabs="" className="-ml-3.5 my-3 flex flex-wrap gap-1">
      <Link href={kosakataPathHref()} aria-current={current === "path" ? "page" : undefined} className="chip-link min-h-14! min-w-32 justify-center">
        {t("tab_path")}
      </Link>
      <Link href={`${kosakataHref()}?hal=1`} aria-current={current === "all" ? "page" : undefined} className="chip-link min-h-14! min-w-32 justify-center">
        {t("tab_all")}
      </Link>
    </nav>
  );
}
