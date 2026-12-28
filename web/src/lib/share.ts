import type { Metadata } from "next";

/** The size WhatsApp, Telegram, Facebook and X ask for. */
export const SHARE_PICTURE = { width: 1200, height: 630 } as const;

/** The picture under a link to `path` (without the locale): drawn by app/share, from
 *  lib/share-picture. The address ends in a file name, so the proxy leaves it alone. */
export const sharePicture = (locale: string, path: string) => `/share/${locale}${path || "/home"}.png`;

/**
 * What an app shows under a shared link: title, line and picture.
 *
 * Every page that sets `openGraph` takes it from here. Next replaces the
 * layout's whole object with the page's, picture included, which is how the
 * links to the kitab, the flyers and every khutbah came to have none.
 *
 * `picture` names another page's picture where this one has none of its own.
 * Without a title or a description the page's own are used.
 */
export function shared(opts: {
  locale: string;
  picture: string;
  title?: string;
  description?: string;
  /** Set for an article: the day it was published. */
  publishedTime?: Date;
}): NonNullable<Metadata["openGraph"]> {
  const { locale, picture, title, description, publishedTime } = opts;
  return {
    title,
    description,
    siteName: "Dakwah-Lens",
    locale: locale === "en" ? "en_US" : "id_ID",
    images: [{ url: sharePicture(locale, picture), ...SHARE_PICTURE, alt: title ?? "Dakwah-Lens" }],
    ...(publishedTime
      ? { type: "article", publishedTime: publishedTime.toISOString() }
      : { type: "website" }),
  };
}
