import type { ComponentProps } from "react";

import { Link } from "@/i18n/navigation";

/**
 * A link to any part of the site by its path without a locale. The atlas and Belajar are apps of
 * their own behind the same address (deploy/Caddyfile), so /atlas/… and /belajar/<locale> are plain
 * <a> with a full page load; everything else is the locale-aware <Link>.
 */
export function SiteLink({ href, ...rest }: ComponentProps<"a"> & { href: string }) {
  return /^\/(atlas|belajar)\//.test(href) ? <a href={href} {...rest} /> : <Link href={href} {...rest} />;
}
