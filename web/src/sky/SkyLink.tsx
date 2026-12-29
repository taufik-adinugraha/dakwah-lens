import type { ComponentProps } from "react";
import { useLocale } from "next-intl";

import { address } from "./address";

/**
 * Every link of the sky pages: a plain <a> that loads the whole page. The engine starts and stops with
 * a page, and the browser itself makes the change soft (`@view-transition` in styles/dasar.css).
 * Nothing is fetched before it is tapped. Write the path without a language: `href="/contact"`.
 */
export function SkyLink({ href, ...rest }: ComponentProps<"a"> & { href: string }) {
  const locale = useLocale();
  return <a href={address(href, locale)} {...rest} />;
}
