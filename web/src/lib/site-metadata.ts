import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import { SITE_URL } from "@/lib/seo";
import { shared } from "@/lib/share";

/** What every page says about itself unless it says something of its own. The same for both root
 *  layouts: `(sky)` and `(classic)`. */
export async function siteMetadata(locale: string): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: "App" });
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t("name"), template: `%s · ${t("name")}` },
    description: t("description"),
    // For the pages without an `openGraph` of their own: their title and description, this picture.
    openGraph: shared({ locale, picture: "" }),
    // favicon.ico + apple-icon.png are auto-emitted from src/app/ (Next
    // file convention). The PWA manifest (android-chrome icons) lives in
    // public/favicon_io/ and is referenced here.
    manifest: "/favicon_io/site.webmanifest",
  };
}
