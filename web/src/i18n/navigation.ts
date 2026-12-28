import { createElement, type ComponentProps } from "react";
import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

const navigation = createNavigation(routing);

export const { redirect, usePathname, useRouter, getPathname } = navigation;

/**
 * The link of the whole site. It loads a page when it is tapped, never before.
 *
 * Next's own link fetches every page it can see on the screen, and here each of those is drawn anew
 * on the server: one visit cost 14 to 25 extra pages, more than the page itself (28 Dec 2026). So
 * `prefetch` is off unless a caller asks for it, and nobody may use `next/link` or
 * `router.prefetch` beside this one (navigation.test.tsx).
 */
export function Link({ prefetch, ...rest }: ComponentProps<typeof navigation.Link>) {
  return createElement(navigation.Link, { ...rest, prefetch: prefetch ?? false });
}
