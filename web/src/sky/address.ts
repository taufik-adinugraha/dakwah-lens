/** Served beside this app under the same address (deploy/Caddyfile), or by it without a language. */
const WITHOUT_LANGUAGE = /^\/(atlas|belajar|api|share)(\/|$)/;

/**
 * The address of a link: a path of this site gets its language in front (`/contact` → `/id/contact`,
 * `/` → `/id`); the atlas, Belajar, other sites, `mailto:` and `#a-part-of-this-page` stay as they are.
 */
export function address(href: string, locale: string): string {
  if (!href.startsWith("/") || href.startsWith("//") || WITHOUT_LANGUAGE.test(href)) return href;
  return `/${locale}${href.replace(/^\/(?=$|[?#])/, "")}`;
}
